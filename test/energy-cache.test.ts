/**
 * Year and 365 days through the day cache (REQ EM-18 - EM-21), against a fake
 * recorder with invented figures (N-9).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeConfig } from "../src/config";
import { type StatRow, integrateEnergy, periodStart } from "../src/energy";
import { entityKey, prepare, refreshOne, resetCacheForTests, testing } from "../src/energy-cache";
import { cacheSetup, fetchEnergy } from "../src/energy-view";
import type { HomeAssistant, RawConfig } from "../src/types";

const H = 3_600_000;
const DAY = 24 * H;
const M5 = 300_000;
const iso = (s: string) => Date.parse(s);

const CONFIG = normalizeConfig({
  type: "custom:enerlens-card",
  entities: {
    solar: "sensor.pv",
    grid: { import: "sensor.imp", export: "sensor.exp" },
    house: "sensor.house",
  },
  consumers: [{ entity: "sensor.heat" }, { entity: "sensor.car" }],
  view: { energy_periods: ["power", "year", "365d"] },
} as RawConfig);

/** Means per hour: sun by day, a steady house, a grid that balances. */
function mean(id: string, t: number): number {
  const hour = new Date(t).getUTCHours();
  const sun = hour >= 7 && hour < 17 ? 1000 + ((t / H) % 7) * 10 : 0;
  const house = 600;
  switch (id) {
    case "sensor.pv":
      return sun;
    case "sensor.house":
      return house;
    case "sensor.imp":
      return Math.max(house - sun, 0);
    case "sensor.exp":
      return Math.max(sun - house, 0);
    case "sensor.heat":
      return 200;
    case "sensor.car":
      return 50;
    case "sensor.net":
      return house - sun;
    case "sensor.roof":
      return sun * 0.8;
    case "sensor.balcony":
      return sun * 0.2;
    default:
      return 0;
  }
}

interface Recorder {
  hass: HomeAssistant;
  asked: Record<string, unknown>[];
  /** The most requests that were open at the same time. */
  maxOpen: () => number;
}

/** A deterministic hole: about one hour in 25 of a sensor has no row. */
function hole(id: string, t: number): boolean {
  let h = 2166136261;
  for (const c of `${id}${t}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 25 === 0;
}

function recorder(
  now: number,
  firstRow: Record<string, number> = {},
  tz = "UTC",
  gaps = false,
  /** Per sensor: a span without any row (snow, a defect). */
  off: Record<string, [number, number]> = {},
): Recorder {
  const asked: Record<string, unknown>[] = [];
  let open = 0;
  let most = 0;
  const written = Math.floor(now / M5) * M5 - M5;
  const hass = {
    states: {},
    locale: { language: "de", number_format: "language", time_zone: "server" },
    language: "de",
    config: { time_zone: tz },
    callWS: async (msg: Record<string, unknown>) => {
      asked.push(msg);
      open++;
      most = Math.max(most, open);
      await new Promise((r) => setTimeout(r, 0));
      open--;
      if (msg.type !== "recorder/statistics_during_period") return {} as never;
      const step =
        msg.period === "hour"
          ? H
          : msg.period === "day"
            ? DAY
            : msg.period === "month"
              ? 31 * DAY
              : M5;
      const start = Date.parse(String(msg.start_time));
      const end = msg.end_time ? Date.parse(String(msg.end_time)) : Number.POSITIVE_INFINITY;
      const out: Record<string, StatRow[]> = {};
      for (const id of msg.statistic_ids as string[]) {
        out[id] = [];
        if (msg.period === "month") {
          // Rows start on the first of a month (UTC here), as HA's do.
          const first = Math.max(firstRow[id] ?? 0, start);
          const d = new Date(first);
          const month = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
          if (first < written && month < end) out[id].push({ start: month, mean: 1 });
          continue;
        }
        for (
          let t = Math.ceil(start / step) * step;
          t < end && t + step <= written + M5;
          t += step
        ) {
          if (t < (firstRow[id] ?? 0)) continue;
          const quiet = off[id];
          if (quiet && t >= quiet[0] && t < quiet[1]) continue;
          if (msg.period === "hour" && t + H > Math.floor(written / H) * H) continue;
          // HA keeps five-minute rows about ten days.
          if (msg.period === "5minute" && t < now - 10 * DAY) continue;
          if (gaps && msg.period === "hour" && hole(id, t)) continue;
          out[id].push({ start: t, mean: mean(id, t) });
        }
      }
      return out as never;
    },
  } as unknown as HomeAssistant;
  return { hass, asked, maxOpen: () => most };
}

/** Energy of a sensor from `from` to the end of the written statistics, hour by hour. */
function expected(id: string, from: number, now: number): number {
  const lastHour = Math.floor((Math.floor(now / M5) * M5 - M5) / H) * H;
  let wh = 0;
  for (let t = from; t < lastHour; t += H) wh += mean(id, t);
  for (let t = lastHour; t + M5 <= Math.floor(now / M5) * M5; t += M5) wh += mean(id, t) / 12;
  return wh;
}

describe("year and 365 days from the day cache (EM-18)", { timeout: 120_000 }, () => {
  beforeEach(() => resetCacheForTests());
  const now = iso("2026-03-10T10:37:00Z");

  it("fills in the background one month per call, so a tap waits for one month at most (EM-20)", async () => {
    const r = recorder(now);
    const setup = cacheSetup(r.hass, CONFIG, false);
    const hourly = () => r.asked.filter((m) => m.period === "hour").length;
    const before = hourly();
    expect(await prepare(setup, now, 0, false, undefined, false, 1)).toBe(true);
    // One monthly request, nothing more.
    expect(hourly() - before).toBe(1);
    let calls = 1;
    while (await prepare(setup, now, 0, false, undefined, false, 1)) calls++;
    expect(calls).toBeGreaterThan(5);
    // Everything there: the year needs no monthly request any more.
    const filled = hourly();
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000);
    // Only the live tail, no monthly request.
    expect(hourly() - filled).toBeLessThanOrEqual(1);
  });

  it("does not pause between the requests while someone waits for the year (EM-20)", async () => {
    // The 365 days of this card reach back thirteen months: with the
    // background pause of 1 s between them this takes twelve seconds at least.
    const r = recorder(now);
    const t0 = Date.now();
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000);
    expect(Date.now() - t0).toBeLessThan(8_000);
  });

  it("adds the year up to exactly what the hours give", async () => {
    const r = recorder(now);
    const view = await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const from = iso("2026-01-01T00:00:00Z");
    expect(view.from).toBe(from);
    expect(view.lateStart).toBe(false);
    for (const id of ["sensor.pv", "sensor.house", "sensor.imp", "sensor.heat"]) {
      const wh = (view.meanW(id) ?? Number.NaN) * view.hours;
      expect(Math.abs(wh - expected(id, from, now))).toBeLessThan(1e-3);
    }
    // Month bars: January, February, March (DF-3).
    expect(view.detail?.step).toBe("month");
    expect(
      view.detail?.bars.solar?.map((b) => new Date(b.start).toISOString().slice(0, 7)),
    ).toEqual(["2026-01", "2026-02", "2026-03"]);
  });

  it("365 days start on the hour a year back", async () => {
    const r = recorder(now);
    const view = await fetchEnergy(r.hass, CONFIG, "365d", now, 10_000, { pauseMs: 0 });
    const from = periodStart("365d", now, "UTC", 1);
    expect(view.from).toBe(from);
    const wh = (view.meanW("sensor.house") ?? 0) * view.hours;
    expect(Math.abs(wh - expected("sensor.house", from, now))).toBeLessThan(1e-3);
  });

  it("asks Home Assistant one request at a time, and month by month", async () => {
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "365d", now, 10_000, { pauseMs: 0 });
    expect(r.maxOpen()).toBe(1);
    const hours = r.asked.filter((m) => m.period === "hour");
    for (const m of hours) {
      if (!m.end_time) continue;
      const span = Date.parse(String(m.end_time)) - Date.parse(String(m.start_time));
      expect(span).toBeLessThanOrEqual(35 * DAY);
    }
  });

  it("takes the days from the cache the next time: only the live end is asked again", async () => {
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const before = r.asked.length;
    const later = now + 5 * 60_000;
    const again = recorder(later);
    const view = await fetchEnergy(again.hass, CONFIG, "year", later, 10_000, { pauseMs: 0 });
    // The live end (hours, five minutes); no month of hours.
    const hourAsks = again.asked.filter((m) => m.period === "hour");
    expect(hourAsks.length).toBeLessThanOrEqual(2);
    expect(before).toBeGreaterThan(again.asked.length);
    const wh = (view.meanW("sensor.pv") ?? 0) * view.hours;
    expect(Math.abs(wh - expected("sensor.pv", iso("2026-01-01T00:00:00Z"), later))).toBeLessThan(
      1e-3,
    );
  });

  it("a new consumer fetches only its own days; the balance stays", async () => {
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const more = normalizeConfig({
      ...(CONFIG as unknown as RawConfig),
      type: "custom:enerlens-card",
      entities: {
        solar: "sensor.pv",
        grid: { import: "sensor.imp", export: "sensor.exp" },
        house: "sensor.house",
      },
      consumers: [{ entity: "sensor.heat" }, { entity: "sensor.car" }, { entity: "sensor.oven" }],
      view: { energy_periods: ["power", "year"] },
    } as RawConfig);
    const again = recorder(now);
    await fetchEnergy(again.hass, more, "year", now, 10_000, { pauseMs: 0 });
    const filling = again.asked.filter(
      (m) => m.period === "hour" && m.end_time && (m.statistic_ids as string[]).length > 0,
    );
    for (const m of filling) {
      const ids = m.statistic_ids as string[];
      // Monthly fills ask only for the new consumer.
      if (Date.parse(String(m.end_time)) < now - 3 * DAY) expect(ids).toEqual(["sensor.oven"]);
    }
  });

  it("counts the year from a main sensor that began in it, never extrapolated (EM-9)", async () => {
    const late = iso("2026-02-03T09:00:00Z");
    const r = recorder(now, { "sensor.imp": late });
    const view = await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    expect(view.lateStart).toBe(true);
    expect(view.from).toBe(late);
    const wh = (view.meanW("sensor.house") ?? 0) * view.hours;
    expect(Math.abs(wh - expected("sensor.house", late, now))).toBeLessThan(1e-3);
  });

  it("keeps the editor preview to the page's memory and fills nothing else", async () => {
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0, preview: true });
    expect(testing.memory.size).toBeGreaterThan(0);
  });

  it("computes one day again per tick, all sensors in one request (EM-21)", async () => {
    const r = recorder(now);
    await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const setup = cacheSetup(r.hass, CONFIG, false);
    const tick = recorder(now + 6 * 60_000);
    const s2 = { ...cacheSetup(tick.hass, CONFIG, false) };
    void setup;
    const day = await refreshOne(s2, now + 6 * 60_000);
    expect(day).toBeDefined();
    const hours = tick.asked.filter((m) => m.period === "hour");
    expect(hours).toHaveLength(1);
    expect((hours[0].statistic_ids as string[]).sort()).toEqual([
      "sensor.car",
      "sensor.exp",
      "sensor.heat",
      "sensor.house",
      "sensor.imp",
      "sensor.pv",
    ]);
    // Not again within the same five minutes.
    expect(await refreshOne(s2, now + 7 * 60_000)).toBeUndefined();
  });
});

describe("the day cache after its review (EM-18, EM-19)", { timeout: 180_000 }, () => {
  beforeEach(() => resetCacheForTests());
  const now = iso("2026-03-10T10:37:00Z");

  it("keeps its days over midnight: the next day asks for the new day only", async () => {
    await fetchEnergy(recorder(now).hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
    const next = now + DAY;
    const r = recorder(next);
    await fetchEnergy(r.hass, CONFIG, "year", next, 10_000, { pauseMs: 0 });
    // The live end and one day to fill - no month of hours again.
    expect(r.asked.filter((m) => m.period === "hour").length).toBeLessThanOrEqual(3);
  });

  it("lets a PV source added during the year shorten nothing (PV-2)", async () => {
    const sum = normalizeConfig({
      type: "custom:enerlens-card",
      entities: {
        solar: [{ entity: "sensor.roof" }, { entity: "sensor.balcony" }],
        grid: { import: "sensor.imp", export: "sensor.exp" },
        house: "sensor.house",
      },
      view: { energy_periods: ["power", "year"] },
    } as RawConfig);
    const r = recorder(now, { "sensor.balcony": iso("2026-02-10T09:00:00Z") });
    const view = await fetchEnergy(r.hass, sum, "year", now, 10_000, { pauseMs: 0 });
    expect(view.lateStart).toBe(false);
    expect(view.from).toBe(iso("2026-01-01T00:00:00Z"));
  });

  it("takes a sensor that began shortly after the cache's start for a late one", async () => {
    const late = iso("2025-03-20T09:00:00Z");
    const r = recorder(now, { "sensor.imp": late });
    const view = await fetchEnergy(r.hass, CONFIG, "365d", now, 10_000, { pauseMs: 0 });
    expect(view.lateStart).toBe(true);
    expect(view.from).toBe(late);
  });

  it("knows when a signed grid sensor began", async () => {
    const signed = normalizeConfig({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.pv", grid: "sensor.net", house: "sensor.house" },
      view: { energy_periods: ["power", "year"] },
    } as RawConfig);
    const late = iso("2026-02-10T09:00:00Z");
    const r = recorder(now, { "sensor.net": late });
    const view = await fetchEnergy(r.hass, signed, "year", now, 10_000, { pauseMs: 0 });
    expect(view.lateStart).toBe(true);
    expect(view.from).toBe(late);
    // Never asks for the halves of a signed sensor by their inner names.
    for (const m of r.asked) {
      for (const id of (m.statistic_ids as string[] | undefined) ?? [])
        expect(id).not.toContain("#");
    }
  });

  for (const tz of ["Europe/Berlin", "Asia/Kolkata"]) {
    it(`equals one piece on rows with holes, through the real fetch (${tz})`, async () => {
      const r = recorder(now, {}, tz, true);
      const view = await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, { pauseMs: 0 });
      const setup = cacheSetup(r.hass, CONFIG, false);
      const since: Record<string, number> = {};
      for (const m of testing.metas.values()) Object.assign(since, m.since);
      const hourly = setup.rows(await setup.ask("hour", view.from - 3 * DAY));
      const fiveMin = setup.rows(await setup.ask("5minute", Math.floor(now / H) * H - DAY));
      const one = integrateEnergy({
        ...setup.base,
        hourly,
        fiveMin,
        since,
        from: view.from,
        to: now,
        neighbourTo: now,
        consumers: setup.consumers,
      });
      for (const [role, id] of Object.entries(setup.base.roles)) {
        const want = one.main[role as keyof typeof one.main];
        const got = (view.meanW(id as string) ?? Number.NaN) * view.hours;
        expect(Math.abs(got - (want?.wh ?? Number.NaN)), `${role}`).toBeLessThan(1e-3);
        expect(
          Math.abs(
            (view.marks.roles[role]?.tier ?? 0) -
              (want ? (want.filledShare > 0.1 ? 2 : want.filledShare > 0.02 ? 1 : 0) : 0),
          ),
        ).toBe(0);
      }
      for (const c of setup.consumers) {
        const got = (view.meanW(c) ?? Number.NaN) * view.hours;
        expect(Math.abs(got - (one.consumers[c]?.wh ?? Number.NaN)), c).toBeLessThan(1e-3);
      }
    });
  }
});

describe("the day cache after its second review (EM-19, EM-21)", { timeout: 180_000 }, () => {
  beforeEach(() => resetCacheForTests());
  const now = iso("2026-03-10T10:37:00Z");
  const cfg = (consumers: string[]) =>
    normalizeConfig({
      type: "custom:enerlens-card",
      entities: {
        solar: "sensor.pv",
        grid: { import: "sensor.imp", export: "sensor.exp" },
        house: "sensor.house",
      },
      consumers: consumers.map((entity) => ({ entity })),
      view: { energy_periods: ["power", "year"] },
    } as RawConfig);

  it("refreshes a day for every card of the page without spoiling the others' consumers", async () => {
    const a = cfg(["sensor.heat"]);
    const b = cfg(["sensor.car"]);
    const r = recorder(now);
    await fetchEnergy(r.hass, a, "year", now, 10_000, { pauseMs: 0 });
    await fetchEnergy(r.hass, b, "year", now, 10_000, { pauseMs: 0 });
    const tick = recorder(now + 6 * 60_000);
    const sa = cacheSetup(tick.hass, a, false);
    const sb = cacheSetup(tick.hass, b, false);
    await refreshOne(sb, now + 6 * 60_000 - 1);
    // Next tick: card A's turn, with B's consumer along.
    const day = await refreshOne(sa, now + 12 * 60_000);
    expect(day).toBeDefined();
    const car = testing.memory.get(entityKey("UTC", "sensor.car", false));
    const entry = car?.get(day as string) as { value: { wh: number } | null } | undefined;
    expect(entry?.value?.wh).toBeGreaterThan(0);
  });

  it("does not ask again and again for the months before a new consumer began", async () => {
    const r = recorder(now, { "sensor.oven": iso("2026-02-20T00:00:00Z") });
    // The balance is there first; the new consumer comes later.
    await fetchEnergy(r.hass, cfg(["sensor.heat"]), "year", now, 10_000, { pauseMs: 0 });
    const more = cfg(["sensor.heat", "sensor.oven"]);
    await fetchEnergy(r.hass, more, "year", now, 10_000, { pauseMs: 0 });
    const later = now + 6 * 60_000;
    const again = recorder(later, { "sensor.oven": iso("2026-02-20T00:00:00Z") });
    await fetchEnergy(again.hass, more, "year", later, 10_000, { pauseMs: 0 });
    expect(again.asked.filter((m) => m.period === "hour").length).toBeLessThanOrEqual(2);
  });
});

describe(
  "every sensor's own days, the window before the card's start (EM-19, DF-3)",
  {
    timeout: 180_000,
  },
  () => {
    beforeEach(() => resetCacheForTests());
    const now = iso("2026-03-10T10:37:00Z");
    const late = iso("2026-02-03T09:00:00Z");

    it("a month with a late house: PV and grid before the card's start, on their own", async () => {
      const r = recorder(now, { "sensor.house": late });
      const view = await fetchEnergy(r.hass, CONFIG, "month", iso("2026-02-20T10:37:00Z"), 10_000);
      const early = view.detail?.early;
      expect(view.from).toBe(late);
      expect(early?.to).toBe(late);
      expect(early?.from).toBe(iso("2026-02-01T00:00:00Z"));
      for (const [role, id] of [
        ["solar", "sensor.pv"],
        ["import", "sensor.imp"],
        ["export", "sensor.exp"],
      ] as const) {
        let wh = 0;
        for (let t = iso("2026-02-01T00:00:00Z"); t < late; t += H) wh += mean(id, t);
        expect(Math.abs((early?.roles[role]?.wh ?? Number.NaN) - wh), role).toBeLessThan(1e-3);
      }
      // The house begins with the card: nothing before it.
      expect(early?.roles.house).toBeUndefined();
    });

    it("a year with a late house: the sensors' own values before it, month by month", async () => {
      const r = recorder(now, { "sensor.house": late });
      // The window's request: with the days before the card's start (DF-3).
      const view = await fetchEnergy(r.hass, CONFIG, "year", now, 10_000, {
        pauseMs: 0,
        early: true,
      });
      const early = view.detail?.early;
      expect(view.from).toBe(late);
      let wh = 0;
      for (let t = iso("2026-01-01T00:00:00Z"); t < late; t += H) wh += mean("sensor.pv", t);
      expect(Math.abs((early?.roles.solar?.wh ?? Number.NaN) - wh)).toBeLessThan(1e-3);
      expect(
        early?.roles.solar?.bars.map((b) => new Date(b.start).toISOString().slice(0, 7)),
      ).toEqual(["2026-01", "2026-02"]);
      // Its days are in the cache, asked for without the house.
      const pvKey = [...testing.memory.keys()].find(
        (k) => k.startsWith('["entity"') && k.includes('"sensor.pv"'),
      );
      expect(pvKey).toBeDefined();
      expect(testing.memory.get(pvKey as string)?.has("2026-01-15")).toBe(true);
      const before = r.asked.filter(
        (m) =>
          m.period === "hour" && m.end_time && Date.parse(String(m.start_time)) < late - 3 * DAY,
      );
      expect(before.length).toBeGreaterThan(0);
      for (const m of before) expect(m.statistic_ids).not.toContain("sensor.house");
    });

    for (const tz of ["Europe/Berlin", "Asia/Kolkata"]) {
      it(`365 days before a late house equal one piece of the sensors alone (${tz})`, async () => {
        const r = recorder(now, { "sensor.house": late }, tz, true);
        const view = await fetchEnergy(r.hass, CONFIG, "365d", now, 10_000, {
          pauseMs: 0,
          early: true,
        });
        const early = view.detail?.early;
        const asked = periodStart("365d", now, tz, 1);
        expect(early?.from).toBe(asked);
        const setup = cacheSetup(r.hass, CONFIG, false);
        const since: Record<string, number> = {};
        for (const m of testing.metas.values()) Object.assign(since, m.since);
        const hourly = setup.rows(await setup.ask("hour", asked - 3 * DAY));
        const fiveMin = setup.rows(await setup.ask("5minute", Math.floor(now / H) * H - DAY));
        const one = integrateEnergy({
          ...setup.base,
          roles: {},
          solarSources: undefined,
          houseExcluded: undefined,
          hourly,
          fiveMin,
          since,
          from: asked,
          to: view.from,
          neighbourTo: now,
          consumers: ["sensor.pv", "sensor.imp", "sensor.exp"],
          darkConsumers: ["sensor.pv"],
        });
        for (const [role, id] of [
          ["solar", "sensor.pv"],
          ["import", "sensor.imp"],
          ["export", "sensor.exp"],
        ] as const) {
          const got = early?.roles[role];
          const want = one.consumers[id];
          expect(Math.abs((got?.wh ?? Number.NaN) - (want?.wh ?? Number.NaN)), role).toBeLessThan(
            1e-3,
          );
          expect(Math.abs((got?.filledMs ?? -1) - (want?.filledMs ?? -2)), role).toBeLessThan(1);
        }
      });
    }

    it("a year card and a 365-day card keep each other's days (shared sensors)", async () => {
      const heat = iso("2025-12-20T00:00:00Z");
      const make = (long: string) =>
        normalizeConfig({
          type: "custom:enerlens-card",
          entities: {
            solar: "sensor.pv",
            grid: { import: "sensor.imp", export: "sensor.exp" },
            house: "sensor.house",
          },
          consumers: [{ entity: "sensor.heat" }],
          view: { energy_periods: ["power", long] },
        } as RawConfig);
      const r = recorder(now, { "sensor.heat": heat });
      await fetchEnergy(r.hass, make("year"), "year", now, 10_000, { pauseMs: 0 });
      // The 365-day card only adds the days before the year; the year's stay.
      const second = recorder(now, { "sensor.heat": heat });
      await fetchEnergy(second.hass, make("365d"), "365d", now, 10_000, { pauseMs: 0 });
      const refilled = second.asked.filter(
        (m) =>
          m.period === "hour" &&
          m.end_time &&
          Date.parse(String(m.start_time)) >= iso("2026-01-01T00:00:00Z") &&
          Date.parse(String(m.end_time)) < now - 3 * DAY &&
          (m.statistic_ids as string[]).includes("sensor.heat"),
      );
      expect(refilled).toEqual([]);
      const again = recorder(now, { "sensor.heat": heat });
      await fetchEnergy(again.hass, make("year"), "year", now, 10_000, { pauseMs: 0 });
      expect(again.asked.filter((m) => m.period === "hour").length).toBeLessThanOrEqual(2);
    });
  },
);

describe(
  "the sensors' own days after their code review (EM-16, EM-19, DF-3)",
  { timeout: 180_000 },
  () => {
    beforeEach(() => resetCacheForTests());
    afterEach(() => {
      (globalThis as { indexedDB?: unknown }).indexedDB = undefined;
    });
    const now = iso("2026-03-10T10:37:00Z");
    const late = iso("2026-02-15T09:00:00Z");
    const pvFrom = iso("2026-01-20T09:00:00Z");
    const base = {
      type: "custom:enerlens-card",
      entities: {
        solar: "sensor.pv",
        grid: { import: "sensor.imp", export: "sensor.exp" },
        house: "sensor.house",
      },
      consumers: [{ entity: "sensor.heat" }],
      view: { energy_periods: ["power", "year"] },
    };
    const cfg = normalizeConfig(base as RawConfig);
    /** Hour requests for one day and its neighbours: one per day, not per month. */
    const perDay = (asked: Record<string, unknown>[]) =>
      asked.filter((m) => {
        if (m.period !== "hour" || !m.end_time) return false;
        const span = Date.parse(String(m.end_time)) - Date.parse(String(m.start_time));
        return span > 3 * DAY && span <= 5 * DAY && Date.parse(String(m.end_time)) < late;
      });

    it("never asks day by day for the days before a sensor's own start", async () => {
      const starts = { "sensor.house": late, "sensor.pv": pvFrom };
      const r = recorder(now, starts);
      const view = await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0, early: true });
      expect(view.detail?.early?.roles.solar).toBeDefined();
      expect(perDay(r.asked)).toEqual([]);
      // Again: everything before the card's start from the cache.
      const again = recorder(now + 60_000, starts);
      await fetchEnergy(again.hass, cfg, "year", now + 60_000, 10_000, { pauseMs: 0, early: true });
      expect(perDay(again.asked)).toEqual([]);
    });

    it("names the earliest sensor's own start in the window too (EM-9, DF-3)", async () => {
      // Every sensor of the window later than the year's start, PV the earliest.
      const grid = iso("2026-01-25T09:00:00Z");
      const r = recorder(now, {
        "sensor.house": late,
        "sensor.pv": pvFrom,
        "sensor.imp": grid,
        "sensor.exp": grid,
      });
      const plain = normalizeConfig({ ...base, consumers: [] } as RawConfig);
      const view = await fetchEnergy(r.hass, plain, "year", now, 10_000, {
        pauseMs: 0,
        early: true,
      });
      expect(view.detail?.early?.roles.solar?.since).toBe(pvFrom);
      expect(view.detail?.early?.roles.import?.since).toBe(grid);
    });

    it("shows the card's year without waiting for the days before its start", async () => {
      const r = recorder(now, { "sensor.house": late });
      const view = await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0 });
      expect(view.from).toBe(late);
      const before = r.asked.filter(
        (m) => m.period === "hour" && m.end_time && Date.parse(String(m.end_time)) < late - 2 * DAY,
      );
      expect(before).toEqual([]);
      expect(view.detail?.earlyPending).toBe(true);
      // The window asks for them: then they are there.
      const window = await fetchEnergy(r.hass, cfg, "year", now, 10_000, {
        pauseMs: 0,
        early: true,
      });
      expect(window.detail?.early?.roles.solar).toBeDefined();
      expect(window.detail?.earlyPending).toBeUndefined();
    });

    it("fills the days before the card's start in the background, consumers too", async () => {
      const r = recorder(now, { "sensor.house": late });
      const setup = cacheSetup(r.hass, cfg, false);
      await prepare(setup, now, 0);
      const heat = testing.memory.get(entityKey("UTC", "sensor.heat", false));
      expect(heat?.has("2026-01-15")).toBe(true);
      const pvKey = [...testing.memory.keys()].find(
        (k) => k.startsWith('["entity"') && k.includes('"sensor.pv"'),
      );
      expect(testing.memory.get(pvKey as string)?.has("2026-01-15")).toBe(true);
    });

    it("stores a sensor's silent days before the card's start (the page's data end)", async () => {
      const off = {
        "sensor.pv": [iso("2026-01-10T00:00:00Z"), iso("2026-02-20T00:00:00Z")],
      } as Record<string, [number, number]>;
      // PV alone before the card's start: no other sensor's rows in its request.
      const r = recorder(
        now,
        { "sensor.house": late, "sensor.imp": late, "sensor.exp": late, "sensor.heat": late },
        "UTC",
        false,
        off,
      );
      const setup = cacheSetup(r.hass, cfg, false);
      await prepare(setup, now, 0);
      const pvKey = [...testing.memory.keys()].find(
        (k) => k.startsWith('["entity"') && k.includes('"sensor.pv"'),
      );
      expect(testing.memory.get(pvKey as string)?.has("2026-01-15")).toBe(true);
    });

    it("finds a single-source PV list's values before the card's start", async () => {
      const one = normalizeConfig({
        ...base,
        entities: { ...base.entities, solar: [{ entity: "sensor.roof" }] },
      } as RawConfig);
      const r = recorder(now, { "sensor.house": late });
      const view = await fetchEnergy(r.hass, one, "month", iso("2026-02-20T10:37:00Z"), 10_000);
      expect(view.detail?.early?.roles.solar).toBeDefined();
    });

    it("shows a consumer from its own start before the card's (DF-3)", async () => {
      const r = recorder(now, { "sensor.house": late });
      const view = await fetchEnergy(r.hass, cfg, "month", iso("2026-02-20T10:37:00Z"), 10_000);
      const heat = view.detail?.early?.sources["sensor.heat"];
      let wh = 0;
      for (let t = iso("2026-02-01T00:00:00Z"); t < late; t += H) wh += mean("sensor.heat", t);
      expect(Math.abs((heat?.wh ?? Number.NaN) - wh)).toBeLessThan(1e-3);
    });

    it("refreshes a card's day with its own signs, not another card's", async () => {
      const make = (grid: unknown) =>
        normalizeConfig({
          ...base,
          consumers: [],
          entities: { ...base.entities, grid },
        } as RawConfig);
      const turnedCfg = make({ entity: "sensor.net", invert: true });
      const plain = make("sensor.net");
      const r = recorder(now);
      await fetchEnergy(r.hass, turnedCfg, "year", now, 10_000, { pauseMs: 0 });
      await fetchEnergy(r.hass, plain, "year", now, 10_000, { pauseMs: 0 });
      const tick = recorder(now + 6 * 60_000);
      const sTurned = cacheSetup(tick.hass, turnedCfg, false);
      const sPlain = cacheSetup(tick.hass, plain, false);
      const before = new Map(testing.memory.get(sPlain.balance));
      // Both register; the plain card takes the second turn.
      await refreshOne(sTurned, now + 6 * 60_000);
      const day = await refreshOne(sPlain, now + 12 * 60_000);
      expect(day).toBeDefined();
      type B = { main: { import?: { wh: number }; export?: { wh: number } } };
      const was = before.get(day as string) as B | undefined;
      const is = testing.memory.get(sPlain.balance)?.get(day as string) as B | undefined;
      expect(was?.main.import?.wh).toBeGreaterThan(0);
      expect(is?.main.import?.wh).toBeCloseTo(was?.main.import?.wh ?? Number.NaN, 6);
      expect(is?.main.export?.wh).toBeCloseTo(was?.main.export?.wh ?? Number.NaN, 6);
    });

    it("does not pick a day again right after it gave nothing to store (EM-21)", async () => {
      // Every sensor silent for a few days: those days cannot be stored.
      const quiet: [number, number] = [iso("2026-02-01T00:00:00Z"), iso("2026-02-05T00:00:00Z")];
      const off = Object.fromEntries(
        ["sensor.pv", "sensor.imp", "sensor.exp", "sensor.house", "sensor.heat"].map((id) => [
          id,
          quiet,
        ]),
      );
      const r = recorder(now, {}, "UTC", false, off);
      await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0 });
      const picks: string[] = [];
      for (let i = 1; i <= 3; i++) {
        const at = now + i * 6 * 60_000;
        const tick = recorder(at, {}, "UTC", false, off);
        const day = await refreshOne(cacheSetup(tick.hass, cfg, false), at);
        expect(day).toBeDefined();
        picks.push(day as string);
      }
      // Other days meanwhile, never the same one twice in a row.
      expect(new Set(picks).size).toBe(3);
    });

    it("never opens the browser's database in the editor preview (EM-14)", async () => {
      const open = vi.fn(() => {
        throw new Error("no");
      });
      (globalThis as { indexedDB?: unknown }).indexedDB = { open };
      const r = recorder(now);
      await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0, preview: true });
      expect(open).not.toHaveBeenCalled();
    });

    it("stores the days around an outage of Home Assistant, asking month by month", async () => {
      const at = iso("2026-12-10T10:37:00Z");
      const outage: [number, number] = [iso("2026-11-28T00:00:00Z"), iso("2026-12-03T00:00:00Z")];
      const off = Object.fromEntries(
        ["sensor.pv", "sensor.imp", "sensor.exp", "sensor.house", "sensor.heat"].map((id) => [
          id,
          outage,
        ]),
      );
      const r = recorder(at, {}, "UTC", false, off);
      await fetchEnergy(r.hass, cfg, "year", at, 10_000, { pauseMs: 0 });
      const setup = cacheSetup(r.hass, cfg, false);
      const held = testing.memory.get(setup.balance);
      for (const day of ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"]) {
        expect(held?.has(day), day).toBe(true);
      }
      // Again: nothing asked day by day.
      const again = recorder(at + 60_000, {}, "UTC", false, off);
      await fetchEnergy(again.hass, cfg, "year", at + 60_000, 10_000, { pauseMs: 0 });
      const daily = again.asked.filter((m) => {
        if (m.period !== "hour" || !m.end_time) return false;
        const span = Date.parse(String(m.end_time)) - Date.parse(String(m.start_time));
        return span > 3 * DAY && span <= 5 * DAY;
      });
      expect(daily).toEqual([]);
    });

    it("refreshes the last 7 days first, however many days hold filled time (EM-21)", async () => {
      const r = recorder(now, {}, "UTC", true);
      await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0 });
      // A day later every day is due again; most of them have filled hours.
      const at = now + 25 * H;
      const tick = recorder(at, {}, "UTC", true);
      const day = await refreshOne(cacheSetup(tick.hass, cfg, false), at);
      const recent = Array.from({ length: 9 }, (_, i) =>
        new Date(at - (i + 1) * DAY).toISOString().slice(0, 10),
      );
      expect(recent).toContain(day);
    });

    it("keeps the editor preview's statistics starts apart from the real card's (EM-14)", async () => {
      const early = iso("2026-01-20T09:00:00Z");
      const r = recorder(now, { "sensor.house": late });
      await fetchEnergy(r.hass, cfg, "year", now, 10_000, { pauseMs: 0 });
      const setup = cacheSetup(r.hass, cfg, false);
      expect(testing.metas.get(setup.balance)?.since["sensor.house"]).toBe(late);
      // The statistics were imported meanwhile; the next day the preview sees it first.
      const next = now + DAY;
      const moved = recorder(next, { "sensor.house": early });
      await fetchEnergy(moved.hass, cfg, "year", next, 10_000, { pauseMs: 0, preview: true });
      expect(testing.metas.get(setup.balance)?.since["sensor.house"]).toBe(late);
      // The real card then sees the move itself.
      const view = await fetchEnergy(moved.hass, cfg, "year", next, 10_000, { pauseMs: 0 });
      expect(view.from).toBe(early);
      expect(testing.metas.get(setup.balance)?.since["sensor.house"]).toBe(early);
    });
  },
);
