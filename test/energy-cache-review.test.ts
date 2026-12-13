/**
 * The day cache after the review of 12.12.2026 (REQ EM-16, EM-19 - EM-21):
 * silent sensors, the background fill that must not spin, the refresh that
 * must reach every day, statistics starts that move or are unknown, the
 * browser's store cut and cleaned by key ranges. Invented figures (N-9).
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import { integrateEnergy, periodStart } from "../src/energy";
import {
  CACHE_TIMES,
  entityKey,
  fetchLong,
  prepare,
  refreshOne,
  register,
  resetCacheForTests,
  testing,
} from "../src/energy-cache";
import { cacheDays } from "../src/energy-days";
import { cacheSetup, fetchEnergy } from "../src/energy-view";
import type { RawConfig } from "../src/types";
import { CONFIG, DAY, H, iso, mean, recorder } from "./cache-fixture";
import { makeIdb } from "./idb-ranges";

const ALL = ["sensor.pv", "sensor.imp", "sensor.exp", "sensor.house", "sensor.heat", "sensor.car"];

function dropIdb(): void {
  const g = globalThis as Record<string, unknown>;
  g.indexedDB = undefined;
  g.IDBKeyRange = undefined;
}

describe("the day cache after the review of 12.12.2026", { timeout: 240_000 }, () => {
  beforeEach(() => resetCacheForTests());
  afterEach(() => {
    dropIdb();
    resetCacheForTests();
  });

  it("never shows 0 kWh for the year when every sensor of the card is silent for days (EM-19)", async () => {
    const now = iso("2026-11-10T10:37:00Z");
    const silent = now - 5 * DAY;
    // The cache filled six days ago, before the sensors went silent.
    const warm = recorder(now - 6 * DAY);
    await fetchEnergy(warm.hass, CONFIG, "year", now - 6 * DAY, 10_000, { pauseMs: 0 });
    const off = Object.fromEntries(ALL.map((id) => [id, [silent, now + DAY] as [number, number]]));
    const r = recorder(now, {}, "UTC", false, off);
    const setup = cacheSetup(r.hass, CONFIG, false);
    const got = await fetchLong(setup, "year", now, 1, 0);
    const from = periodStart("year", now, "UTC", 1);
    let want = 0;
    for (let t = from; t < Math.ceil(silent / H) * H; t += H) want += mean("sensor.house", t);
    expect(got.main.house?.wh ?? 0).toBeGreaterThan(0);
    expect(Math.abs((got.main.house?.wh ?? 0) - want)).toBeLessThan(1e-3);
    // Never one open-ended hourly request from the start of the year.
    const open = r.asked.filter(
      (m) =>
        m.period === "hour" && !m.end_time && Date.parse(String(m.start_time)) < now - 30 * DAY,
    );
    expect(open).toEqual([]);
  });

  it("checks a full cache quickly: one date format per zone, days remembered (EM-20)", async () => {
    const now = iso("2026-11-10T10:37:00Z");
    let t0 = performance.now();
    for (let i = 0; i < 10; i++) cacheDays(now - 365 * DAY, now + i * 60_000, "Europe/Berlin");
    expect((performance.now() - t0) / 10).toBeLessThan(25);
    const r = recorder(now, {}, "Europe/Berlin");
    const setup = cacheSetup(r.hass, CONFIG, false);
    while (await prepare(setup, now, 0, false, undefined, false, 1));
    const asked = r.asked.length;
    t0 = performance.now();
    for (let i = 0; i < 10; i++) await prepare(setup, now + i, 0, false, undefined, false, 1);
    expect((performance.now() - t0) / 10).toBeLessThan(60);
    expect(r.asked.length).toBe(asked);
  });

  it("lets the background fill move on past a month it cannot store, and end (EM-20)", async () => {
    // Only PV is older than the card; it writes no rows at night, and Home
    // Assistant wrote nothing for the last five hours.
    const now = iso("2026-11-10T10:37:00Z");
    const start = iso("2026-08-10T09:00:00Z");
    const r = recorder(now, {
      "sensor.imp": start,
      "sensor.exp": start,
      "sensor.house": start,
      "sensor.heat": start,
      "sensor.car": start,
    });
    const orig = r.hass.callWS;
    (r.hass as unknown as { callWS: unknown }).callWS = async (msg: Record<string, unknown>) => {
      const out = (await orig(msg as never)) as Record<string, { start: number; mean: number }[]>;
      if (msg.period === "hour" || msg.period === "5minute") {
        for (const id of Object.keys(out)) {
          out[id] = out[id].filter(
            (x) => !(id === "sensor.pv" && x.mean === 0) && !(x.start >= now - 5 * H),
          );
        }
      }
      return out as never;
    };
    const setup = cacheSetup(r.hass, CONFIG, false);
    let turns = 0;
    while (await prepare(setup, now, 0, false, undefined, false, 1)) {
      if (++turns >= 40) break;
    }
    // At most two turns a month: one that stores, one that stores nothing.
    expect(turns).toBeLessThan(30);
    // The months after the one it could not store are there.
    const pv = testing.memory.get(entityKey("UTC", "sensor.pv", false, 10));
    expect(pv?.has("2026-03-15")).toBe(true);
    // And it does not come back to that month at once.
    const before = r.asked.length;
    await prepare(setup, now + 60_000, 0, false, undefined, false, 1);
    expect(r.asked.length - before).toBe(0);
  });

  describe("the refresh reaches every day (EM-21)", () => {
    const now = iso("2026-03-10T10:37:00Z");
    // The car's statistics stopped on 1 February: its days from then on are
    // filled for good.
    const off = { "sensor.car": [iso("2026-02-01T00:00:00Z"), now + 30 * DAY] as [number, number] };

    async function full() {
      const r = recorder(now, {}, "UTC", false, off);
      const setup = cacheSetup(r.hass, CONFIG, false);
      while (await prepare(setup, now, 0, false, undefined, false, 1));
      return setup;
    }

    function setChecked(at: (day: string) => number) {
      for (const days of testing.memory.values()) {
        for (const [day, e] of days) e.checked = at(day);
      }
    }

    it("gives every second tick to the day checked longest ago", async () => {
      await full();
      setChecked((day) => (day === "2026-01-05" ? now - 10 * DAY : now - 2 * DAY));
      const t1 = now + CACHE_TIMES.tickMs + 1;
      const r1 = recorder(t1, {}, "UTC", false, off);
      const first = await refreshOne(cacheSetup(r1.hass, CONFIG, false), t1);
      expect(first).not.toBe("2026-01-05");
      const t2 = t1 + CACHE_TIMES.tickMs + 1;
      const r2 = recorder(t2, {}, "UTC", false, off);
      expect(await refreshOne(cacheSetup(r2.hass, CONFIG, false), t2)).toBe("2026-01-05");
    });

    it("checks a filled day that did not change less and less often", async () => {
      const setup = await full();
      const carKey = entityKey("UTC", "sensor.car", false);
      // A refresh that finds the day unchanged counts it.
      setChecked((day) => (day === "2026-02-10" ? now - 3 * DAY : now));
      const t1 = now + CACHE_TIMES.tickMs + 1;
      const r1 = recorder(t1, {}, "UTC", false, off);
      expect(await refreshOne(cacheSetup(r1.hass, CONFIG, false), t1)).toBe("2026-02-10");
      expect(testing.memory.get(carKey)?.get("2026-02-10")?.stable).toBe(1);
      expect(testing.memory.get(setup.balance)?.get("2026-02-10")?.filled).toBe(false);
      // Unchanged once: next due after two days, not one. A filled day
      // checked a day and a half ago goes first, though this one is older.
      const t2 = t1 + CACHE_TIMES.tickMs + 1;
      setChecked((day) =>
        day === "2026-02-10" ? t2 - 1.9 * DAY : day === "2026-02-20" ? t2 - 1.5 * DAY : t2,
      );
      // Tick counting: this is the second tick, the one for the oldest day -
      // a third one goes by the rules.
      const r2 = recorder(t2, {}, "UTC", false, off);
      await refreshOne(cacheSetup(r2.hass, CONFIG, false), t2);
      const t3 = t2 + CACHE_TIMES.tickMs + 1;
      setChecked((day) =>
        day === "2026-02-10" ? t3 - 1.9 * DAY : day === "2026-02-20" ? t3 - 1.5 * DAY : t3,
      );
      const r3 = recorder(t3, {}, "UTC", false, off);
      expect(await refreshOne(cacheSetup(r3.hass, CONFIG, false), t3)).toBe("2026-02-20");
    });
  });

  it("takes a main sensor that began within the hour from its own rows (EM-9)", async () => {
    const now = iso("2026-11-10T10:37:00Z");
    const firstRow = iso("2026-11-10T10:00:00Z");
    for (const at of [now, now + 3 * H]) {
      const r = recorder(at, { "sensor.imp": firstRow });
      const orig = r.hass.callWS;
      // Home Assistant makes a daily row of the running day from its hours.
      (r.hass as unknown as { callWS: unknown }).callWS = async (msg: Record<string, unknown>) => {
        const out = (await orig(msg as never)) as Record<string, { start: number; mean: number }[]>;
        if (msg.period === "day" && out["sensor.imp"] && at >= firstRow + 2 * H) {
          const d = Math.floor(firstRow / DAY) * DAY;
          const s = Date.parse(String(msg.start_time));
          const e = msg.end_time ? Date.parse(String(msg.end_time)) : Number.POSITIVE_INFINITY;
          if (d >= s && d < e) out["sensor.imp"] = [{ start: d, mean: 1 }];
        }
        return out as never;
      };
      const setup = cacheSetup(r.hass, CONFIG, false);
      const got = await fetchLong(setup, "year", at, 1, 0);
      const asked = periodStart("year", at, "UTC", 1);
      const hourly = setup.rows(await setup.ask("hour", asked - 3 * DAY));
      const fiveMin = setup.rows(await setup.ask("5minute", Math.floor(at / H) * H - DAY));
      const one = integrateEnergy({
        ...setup.base,
        hourly,
        fiveMin,
        from: asked,
        to: at,
        neighbourTo: at,
        consumers: setup.consumers,
      });
      expect(got.from).toBe(one.from);
      expect(got.lateStart).toBe(true);
      expect(Math.abs((got.main.house?.wh ?? 0) - (one.main.house?.wh ?? 0))).toBeLessThan(1e-3);
    }
  });

  it("sees a statistics start that moved within the same day, from the browser's store too (EM-19)", async () => {
    makeIdb();
    const now = iso("2026-11-10T10:37:00Z");
    const a = iso("2026-08-10T14:00:00Z");
    const b = iso("2026-08-10T02:00:00Z");
    await fetchEnergy(recorder(now, { "sensor.house": a }).hass, CONFIG, "year", now, 10_000, {
      pauseMs: 0,
    });
    // A new page the next day; the house was backfilled by twelve hours.
    resetCacheForTests();
    const next = now + DAY;
    const v = await fetchEnergy(
      recorder(next, { "sensor.house": b }).hass,
      CONFIG,
      "year",
      next,
      10_000,
      {
        pauseMs: 0,
      },
    );
    expect(v.from).toBe(b);
  });

  it("cuts the browser's days of a moved start even when the preview took them from memory first (EM-14, EM-19)", async () => {
    makeIdb();
    const now = iso("2026-11-10T10:37:00Z");
    const s1 = iso("2026-06-01T09:00:00Z");
    const s2 = iso("2026-03-01T09:00:00Z");
    const house = iso("2026-08-10T09:00:00Z");
    const r = recorder(now, { "sensor.imp": s1, "sensor.house": house });
    const setup = cacheSetup(r.hass, CONFIG, false);
    while (await prepare(setup, now, 0, false, undefined, false, 1));
    await fetchLong(setup, "year", now, 1, 0);
    // The next day the import sensor is backfilled; the preview sees it first.
    const next = now + DAY;
    const moved = { "sensor.imp": s2, "sensor.house": house };
    const r2 = recorder(next, moved);
    await fetchEnergy(r2.hass, CONFIG, "year", next, 10_000, { pauseMs: 0, preview: true });
    await fetchEnergy(r2.hass, CONFIG, "year", next, 10_000, { pauseMs: 0 });
    // A new page: the window's values before the card's start.
    resetCacheForTests();
    const r3 = recorder(next + 60_000, moved);
    const got = await fetchLong(
      cacheSetup(r3.hass, CONFIG, false),
      "year",
      next + 60_000,
      1,
      0,
      undefined,
      true,
    );
    let want = 0;
    for (let t = s2; t < house; t += H) want += mean("sensor.imp", t);
    expect(Math.abs((got.early?.series["sensor.imp"]?.wh ?? 0) - want)).toBeLessThan(1e-3);
  });

  it("cleans up by key ranges, never reading every key of the browser's store (EM-19)", async () => {
    const idb = makeIdb();
    const now = iso("2026-03-10T10:37:00Z");
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const store = idb.dbs["enerlens-energy"].stores;
    const balance = cacheSetup(r.hass, CONFIG, false).balance;
    // A day older than 400 days of a key in use, and a key unused for 70 days.
    store.days.rows.set(`${balance}\u00002024-12-01`, { kind: "balance" });
    const unused = JSON.stringify(["entity", "old", "UTC", "sensor.gone", false]);
    store.meta.rows.set(unused, { key: unused, lastUsed: now - 70 * DAY, since: {} });
    store.days.rows.set(`${unused}\u00002026-01-05`, { kind: "entity" });
    resetCacheForTests();
    const before = idb.stats.getAllKeys;
    await fetchEnergy(recorder(now).hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    await new Promise((res) => setTimeout(res, 20));
    expect(store.days.rows.has(`${balance}\u00002024-12-01`)).toBe(false);
    expect(store.days.rows.has(`${unused}\u00002026-01-05`)).toBe(false);
    expect(store.meta.rows.has(unused)).toBe(false);
    // Each read of keys is one key's range - none over the whole store.
    expect(idb.stats.getAllKeys - before).toBeLessThanOrEqual(testing.memory.size);
  });

  it("opens the browser's store again once after the browser closed it (EM-19)", async () => {
    const idb = makeIdb();
    const now = iso("2026-03-10T10:37:00Z");
    await fetchEnergy(recorder(now).hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const opened = idb.stats.opened;
    idb.closeAll();
    const later = now + 2 * DAY;
    await fetchEnergy(recorder(later).hass, CONFIG, "year", later, 10_000, { pauseMs: 0 });
    expect(idb.stats.opened).toBe(opened + 1);
    // Written again: the day before yesterday is in the browser.
    const balance = cacheSetup(recorder(later).hass, CONFIG, false).balance;
    expect(idb.dbs["enerlens-energy"].stores.days.rows.has(`${balance}\u00002026-03-10`)).toBe(
      true,
    );
  });

  describe("after the second look of 12.12.2026", () => {
    const cfg = (extra: Record<string, unknown>, consumers: { entity: string }[]) =>
      normalizeConfig({
        type: "custom:enerlens-card",
        entities: {
          solar: "sensor.pv",
          grid: { import: "sensor.imp", export: "sensor.exp" },
          house: "sensor.house",
        },
        consumers,
        view: { energy_periods: ["power", "year", "365d"] },
        ...extra,
      } as RawConfig);
    const A = cfg({}, [{ entity: "sensor.heat" }, { entity: "sensor.car" }]);
    const B = cfg({ flow: { battery_task: "supply_house" } }, [{ entity: "sensor.car" }]);

    it("lets two cards agree on a start that moved between their checks (EM-19)", async () => {
      const idb = makeIdb();
      const t0 = iso("2026-11-10T08:07:00Z");
      const june = iso("2026-06-01T09:00:00Z");
      const march = iso("2026-03-01T09:00:00Z");
      const check = async (c: typeof A, t: number, car: number) => {
        const r = recorder(t, { "sensor.car": car });
        const s = cacheSetup(r.hass, c, false);
        let more = true;
        for (let turns = 0; more && turns < 16; turns++) {
          more = await prepare(s, t, 0, false, undefined, false, 1);
        }
        if (!more) await refreshOne(s, t);
        return r.asked.length;
      };
      // Morning: card A, the car begins in June.
      let t = t0;
      for (let i = 0; i < 3; i++, t += 15_000) await check(A, t, june);
      // Noon: the car is backfilled to March; card B looks after that.
      t = t0 + 4 * H;
      for (let i = 0; i < 3; i++, t += 15_000) await check(B, t, march);
      // A minute for both to look again, then twenty minutes of checks.
      for (let i = 0; i < 4; i++, t += 15_000) {
        await check(A, t, march);
        await check(B, t, march);
      }
      await new Promise((res) => setTimeout(res, 30));
      const deletes = idb.stats.deletes;
      let requests = 0;
      for (let i = 0; i < 80; i++, t += 15_000) {
        requests += await check(A, t, march);
        requests += await check(B, t, march);
      }
      await new Promise((res) => setTimeout(res, 30));
      expect(idb.stats.deletes - deletes).toBe(0);
      // The refresh: a day every five minutes, nothing more.
      expect(requests).toBeLessThanOrEqual(10);
    });

    it("gives each of two cards its regular ticks for the last 7 days (EM-21)", async () => {
      const start = iso("2026-06-10T10:37:00Z");
      let r = recorder(start);
      for (const c of [A, B]) {
        const s = cacheSetup(r.hass, c, false);
        while (await prepare(s, start, 0, false, undefined, false, 1));
      }
      for (const days of testing.memory.values())
        for (const e of days.values()) e.checked = start - 2 * DAY;
      const balanceB = cacheSetup(r.hass, B, false).balance;
      let recentB = 0;
      let t = start;
      for (let i = 0; i < 10; i++) {
        t += CACHE_TIMES.tickMs + 1;
        r = recorder(t);
        await refreshOne(cacheSetup(r.hass, A, false), t);
        const day = await refreshOne(cacheSetup(r.hass, B, false), t);
        void day;
        for (const [name, e] of testing.memory.get(balanceB) ?? []) {
          if (e.checked === t && (t - Date.parse(`${name}T00:00:00Z`)) / DAY < 9.5) recentB++;
        }
      }
      expect(recentB).toBeGreaterThan(0);
    });

    it("looks for a main sensor without statistics less and less often, and only for it (EM-9)", async () => {
      const C = normalizeConfig({
        type: "custom:enerlens-card",
        entities: {
          solar: "sensor.pv",
          grid: { import: "sensor.imp", export: "sensor.exp" },
          house: "sensor.nostat",
        },
        consumers: [{ entity: "sensor.car" }],
        view: { energy_periods: ["power", "year", "365d"] },
      } as RawConfig);
      const start = iso("2026-06-10T10:37:00Z");
      let t = start;
      const daily: string[][] = [];
      for (let i = 0; i < 240; i++, t += 15_000) {
        const r = recorder(t);
        const orig = r.hass.callWS;
        // Home Assistant keeps no statistics of it.
        (r.hass as unknown as { callWS: unknown }).callWS = async (m: Record<string, unknown>) => {
          const out = (await orig(m as never)) as Record<string, unknown[]>;
          if (out["sensor.nostat"]) out["sensor.nostat"] = [];
          return out as never;
        };
        const s = cacheSetup(r.hass, C, false);
        let turns = 0;
        while (await prepare(s, t, 0, false, undefined, false, 1)) if (++turns >= 16) break;
        if (i > 0) {
          for (const m of r.asked) if (m.period === "day") daily.push(m.statistic_ids as string[]);
        }
      }
      // An hour: after 5, 15, 35 and 75 minutes at most - four looks, two
      // daily requests each, and only for the sensor without a start.
      expect(daily.length).toBeLessThanOrEqual(8);
      for (const ids of daily) expect(ids).toEqual(["sensor.nostat"]);
    });
  });

  describe("after the third look of 13.12.2026", () => {
    const far = iso("2030-01-01T00:00:00Z");
    const none = Object.fromEntries(ALL.map((id) => [id, far]));

    it("asks next to nothing in the background for a card without any statistics (EM-20)", async () => {
      const start = iso("2026-11-10T10:37:00Z");
      let requests = 0;
      for (let i = 0; i < 240; i++) {
        const t = start + i * 15_000;
        const r = recorder(t, none);
        const s = cacheSetup(r.hass, CONFIG, false);
        let more = true;
        for (let turns = 0; more && turns < 16; turns++) {
          more = await prepare(s, t, 0, false, undefined, false, 1);
        }
        if (!more) await refreshOne(s, t);
        requests += r.asked.length;
      }
      expect(requests).toBeLessThanOrEqual(10);
    });

    it("never fills month by month on the year's display without any statistics (EM-16)", async () => {
      const start = iso("2026-11-10T10:37:00Z");
      let months = 0;
      for (let k = 0; k < 12; k++) {
        const now = start + k * 300_000;
        const r = recorder(now, none);
        await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
        months += r.asked.filter((m) => m.period === "hour" && m.end_time).length;
      }
      // One request for the day's older hours, none per month.
      expect(months).toBeLessThanOrEqual(1);
    });

    it("keeps the old pieces of a warm year for the day: no old hours asked again (EM-20)", async () => {
      const now = iso("2026-03-10T10:37:00Z");
      const first = { "sensor.house": iso("2026-02-14T09:00:00Z") };
      for (const period of ["365d", "year"] as const) {
        await fetchEnergy(recorder(now, first, "Europe/Berlin").hass, CONFIG, period, now, 10_000, {
          pauseMs: 0,
          early: true,
        });
        const later = now + 300_000;
        const r = recorder(later, first, "Europe/Berlin");
        await fetchEnergy(r.hass, CONFIG, period, later, 10_000, {});
        const old = r.asked.filter(
          (m) =>
            m.period === "hour" && m.end_time && Date.parse(String(m.start_time)) < later - 3 * DAY,
        );
        expect(old.map((m) => `${m.start_time}..${m.end_time}`)).toEqual([]);
      }
    });

    it("gives a tick that one card cannot use to the next card (EM-21)", async () => {
      const t0 = iso("2026-03-10T10:37:00Z");
      const plain = recorder(t0);
      // Card B is filled; card A never got its days (a balance of its own).
      const B = cacheSetup(plain.hass, CONFIG, false);
      while (await prepare(B, t0, 0, false, undefined, false, 1));
      const other = normalizeConfig({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.pv", grid: "sensor.net", house: "sensor.house" },
        view: { energy_periods: ["power", "year"] },
      } as RawConfig);
      const A = cacheSetup(plain.hass, other, false);
      let t = t0 + CACHE_TIMES.tickMs + 1;
      expect(await refreshOne(A, t)).toBeUndefined();
      expect(await refreshOne(B, t)).toBeDefined();
      for (let i = 0; i < 4; i++) {
        t += CACHE_TIMES.tickMs + 1;
        const r = recorder(t);
        const a = await refreshOne(cacheSetup(r.hass, other, false), t);
        const b = await refreshOne(cacheSetup(r.hass, CONFIG, false), t);
        expect(a ?? b).toBeDefined();
      }
    });

    it("fills the consumers of every card of the page with one request a month (EM-20)", async () => {
      const now = iso("2026-03-10T10:37:00Z");
      const r = recorder(now);
      const raw = {
        type: "custom:enerlens-card",
        entities: {
          solar: "sensor.pv",
          grid: { import: "sensor.imp", export: "sensor.exp" },
          house: "sensor.house",
        },
        view: { energy_periods: ["power", "year", "365d"] },
      };
      const heat = normalizeConfig({ ...raw, consumers: [{ entity: "sensor.heat" }] } as RawConfig);
      const car = normalizeConfig({ ...raw, consumers: [{ entity: "sensor.car" }] } as RawConfig);
      const A = cacheSetup(r.hass, heat, false);
      const B = cacheSetup(r.hass, car, false);
      register(B, now);
      while (await prepare(A, now, 0, false, undefined, false, 1));
      const before = r.asked.length;
      while (await prepare(B, now, 0, false, undefined, false, 1));
      const months = r.asked.slice(before).filter((m) => m.period === "hour" && m.end_time);
      expect(months.length).toBe(0);
    });

    it("forgets days older than the horizon, and checks of days gone (EM-19)", async () => {
      const now = iso("2026-03-10T10:37:00Z");
      const r = recorder(now);
      const s = cacheSetup(r.hass, CONFIG, false);
      while (await prepare(s, now, 0, false, undefined, false, 1));
      testing.memory.get(s.balance)?.set("2024-01-01", {
        kind: "entity",
        value: null,
        checked: now,
        filled: false,
      });
      testing.attempted.set(`${s.balance}|2024-01-02`, now);
      const t = now + CACHE_TIMES.tickMs + 1;
      const r2 = recorder(t);
      const s2 = cacheSetup(r2.hass, CONFIG, false);
      await prepare(s2, t, 0, false, undefined, false, 1);
      await refreshOne(s2, t);
      expect(testing.memory.get(s.balance)?.has("2024-01-01")).toBe(false);
      expect(testing.attempted.has(`${s.balance}|2024-01-02`)).toBe(false);
    });
  });

  describe("after the re-check of 13.12.2026", () => {
    it("asks for a whole year of consumer hours at most once an hour without main statistics (EM-20)", async () => {
      const far = iso("2030-01-01T00:00:00Z");
      const mainsNone = {
        "sensor.pv": far,
        "sensor.imp": far,
        "sensor.exp": far,
        "sensor.house": far,
      };
      const start = iso("2026-11-10T10:37:00Z");
      let year = 0;
      for (let k = 0; k < 12; k++) {
        const now = start + k * 300_000;
        const r = recorder(now, mainsNone);
        const v = await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
        expect((v.meanW("sensor.heat") ?? 0) * v.hours).toBeGreaterThan(0);
        year += r.asked.filter(
          (m) => m.period === "hour" && Date.parse(String(m.start_time)) < now - 30 * DAY,
        ).length;
      }
      expect(year).toBeLessThanOrEqual(1);
    });

    it("never stores a foreign consumer under signs of its own (EM-19)", async () => {
      makeIdb();
      const now = iso("2026-03-10T10:37:00Z");
      const base = {
        type: "custom:enerlens-card",
        entities: { solar: "sensor.pv", house: "sensor.house" },
        view: { energy_periods: ["power", "year"] },
      };
      const turned = normalizeConfig({
        ...base,
        entities: { ...base.entities, grid: { entity: "sensor.net", invert: true } },
      } as RawConfig);
      const other = normalizeConfig({
        ...base,
        entities: { ...base.entities, grid: { import: "sensor.imp", export: "sensor.exp" } },
        consumers: [{ entity: "sensor.net" }],
      } as RawConfig);
      const r = recorder(now);
      register(cacheSetup(r.hass, other, false), now);
      const A = cacheSetup(r.hass, turned, false);
      while (await prepare(A, now, 0, false, undefined, false, 1));
      // Every key with days has a meta - none left behind under A's signs.
      for (const key of testing.memory.keys()) {
        if ((testing.memory.get(key)?.size ?? 0) === 0) continue;
        expect(testing.metas.has(key), key).toBe(true);
      }
    });
  });
});
