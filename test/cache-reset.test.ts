/**
 * The undocumented switch for the development cards: a quick button that
 * clears the energy cache (REQ QB-16). Its YAML value, and what clearing
 * does to the page and the browser. Invented figures (N-9).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeConfig } from "../src/config";
import {
  CACHE_TIMES,
  cacheClearing,
  clearCache,
  enqueue,
  prepare,
  resetCacheForTests,
  testing,
} from "../src/energy-cache";
import { cacheSetup } from "../src/energy-view";
import type { HomeAssistant, RawConfig } from "../src/types";
import { fakeIndexedDb } from "./fake-idb";

const BASE: RawConfig = {
  type: "custom:enerlens-card",
  entities: { solar: "sensor.pv", grid: "sensor.grid", house: "sensor.house" },
};

describe("debug.cache_reset in the YAML (QB-16)", () => {
  afterEach(() => vi.restoreAllMocks());
  const read = (debug: unknown) =>
    normalizeConfig({ ...BASE, debug } as RawConfig).debug.cacheReset;

  it("is off without the block", () => {
    expect(normalizeConfig(BASE).debug.cacheReset).toBe(false);
  });

  it.each([true, "on", "On", "ON", " on ", "true", "True", "yes", "YES"])(
    "reads %j as on",
    (value) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      expect(read({ cache_reset: value })).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it.each([false, "off", "Off", "no", "false", null, "", undefined])("reads %j as off", (value) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(read({ cache_reset: value })).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([1, 0, "maybe", ["on"], { on: true }])(
    "reads %j as off with a warning, never an error card",
    (value) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      expect(read({ cache_reset: value })).toBe(false);
      expect(warn).toHaveBeenCalled();
      expect(String(warn.mock.calls[0][0])).toContain("debug.cache_reset");
    },
  );

  it("warns about a debug that is no block, and about a typo inside it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(read(true)).toBe(false);
    expect(String(warn.mock.calls[0][0])).toContain("debug");
    warn.mockClear();
    expect(read({ cache_rest: "on" })).toBe(false);
    expect(String(warn.mock.calls[0][0])).toContain("debug.cache_rest");
  });

  it("is no unknown key", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    normalizeConfig({ ...BASE, debug: { cache_reset: "on" } } as RawConfig);
    expect(warn).not.toHaveBeenCalled();
  });
});

const H = 3_600_000;
const DAY = 24 * H;
const NOW = Date.parse("2026-03-10T10:37:00Z");

const CONFIG = normalizeConfig({
  ...BASE,
  view: { energy_periods: ["power", "year"] },
} as RawConfig);

/** A recorder with a steady hour for every sensor since 2025. */
function hass(asked: Record<string, unknown>[], hold?: () => Promise<void>): HomeAssistant {
  return {
    states: {},
    locale: { language: "de", number_format: "language", time_zone: "server" },
    language: "de",
    config: { time_zone: "UTC" },
    callWS: async (msg: Record<string, unknown>) => {
      asked.push(msg);
      if (hold) await hold();
      if (msg.type !== "recorder/statistics_during_period") return {} as never;
      const step = msg.period === "hour" ? H : msg.period === "day" ? DAY : null;
      if (step === null) return {} as never;
      const start = Math.max(
        Date.parse(String(msg.start_time)),
        Date.parse("2025-01-01T00:00:00Z"),
      );
      const end = msg.end_time
        ? Math.min(Date.parse(String(msg.end_time)), NOW - H)
        : Math.floor(NOW / H) * H - H;
      const out: Record<string, { start: number; mean: number }[]> = {};
      for (const id of msg.statistic_ids as string[]) {
        out[id] = [];
        for (let t = Math.ceil(start / step) * step; t + step <= end; t += step) {
          out[id].push({ start: t, mean: 500 });
        }
      }
      return out as never;
    },
  } as unknown as HomeAssistant;
}

describe("clearing the energy cache (QB-16)", { timeout: 60_000 }, () => {
  beforeEach(() => resetCacheForTests());
  afterEach(() => {
    vi.restoreAllMocks();
    (globalThis as { indexedDB?: unknown }).indexedDB = undefined;
  });

  it("forgets every day the page holds, the queue stays", async () => {
    const asked: Record<string, unknown>[] = [];
    const setup = cacheSetup(hass(asked), CONFIG, false);
    await prepare(setup, NOW, 0);
    expect(testing.memory.size).toBeGreaterThan(0);
    expect(testing.metas.size).toBeGreaterThan(0);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(testing.memory.size).toBe(0);
    expect(testing.metas.size).toBe(0);
    // Filled anew from scratch: the recorder is asked again.
    const before = asked.length;
    await prepare(setup, NOW, 0);
    expect(asked.length).toBeGreaterThan(before);
    expect(testing.memory.size).toBeGreaterThan(0);
  });

  it("waits for the job that runs, and never runs in the middle of one", async () => {
    const order: string[] = [];
    let release: () => void = () => undefined;
    const job = enqueue(async () => {
      order.push("job start");
      await new Promise<void>((r) => {
        release = r;
      });
      order.push("job end");
    });
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const cleared = clearCache().then(() => order.push("cleared"));
    await new Promise((r) => setTimeout(r, 10));
    expect(cacheClearing()).toBe(true);
    expect(order).toEqual(["job start"]);
    release();
    await Promise.all([job, cleared]);
    expect(order).toEqual(["job start", "job end", "cleared"]);
    expect(cacheClearing()).toBe(false);
  });

  it("clears once for two taps at a time", async () => {
    const idb = fakeIndexedDb({ days: {}, meta: {} });
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await Promise.all([clearCache(), clearCache()]);
    expect(info).toHaveBeenCalledTimes(1);
    expect(idb.opened).toBe(1);
  });

  it("empties both stores of the browser's database, and says so", async () => {
    const idb = fakeIndexedDb({ days: { a: 1, b: 2 }, meta: { a: { key: "a" } } });
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(idb.stores.days.size).toBe(0);
    expect(idb.stores.meta.size).toBe(0);
    expect(idb.deleted).toBe(false);
    expect(String(info.mock.calls[0][0])).toContain("energy cache cleared");
  });

  it("gives up on a database that does not answer after three seconds", async () => {
    vi.useFakeTimers();
    try {
      (globalThis as { indexedDB?: unknown }).indexedDB = {
        open: () => ({}) as IDBOpenDBRequest,
      };
      vi.spyOn(console, "info").mockImplementation(() => undefined);
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const done = clearCache();
      await vi.advanceTimersByTimeAsync(3_100);
      await done;
      expect(cacheClearing()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("clears the page only where there is no database at all, and says so", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(clearCache()).resolves.toBeUndefined();
    expect(info).not.toHaveBeenCalled();
    expect(String(warn.mock.calls[0][0])).toContain("page only");
  });

  it("creates no database where there is none, also from a released build", async () => {
    const idb = fakeIndexedDb(undefined);
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(idb.created).toBe(false);
    expect(String(info.mock.calls[0][0])).toContain("energy cache cleared");
  });

  it("opens the database anew to clear it, even after an earlier open failed", async () => {
    // The page found no database at first (none yet, or Safari slow) ...
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const setup = cacheSetup(hass([]), CONFIG, false);
    await prepare(setup, NOW, 0);
    // ... later there is one, written by another tab.
    const idb = fakeIndexedDb({ days: { a: 1 }, meta: { a: { key: "a" } } });
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(idb.opened).toBeGreaterThan(0);
    expect(idb.stores.days.size).toBe(0);
  });

  it("never hangs the queue on a database that stops answering: memory only from then on", async () => {
    const was = CACHE_TIMES.openMs;
    CACHE_TIMES.openMs = 50;
    (globalThis as { IDBKeyRange?: unknown }).IDBKeyRange = { bound: () => ({}) };
    try {
      const idb = fakeIndexedDb({ days: {}, meta: {} }, true);
      (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
      const asked: Record<string, unknown>[] = [];
      const setup = cacheSetup(hass(asked), CONFIG, false);
      // Reading and writing time out; the fill goes on in memory.
      await enqueue(() => prepare(setup, NOW, 0));
      expect(testing.memory.size).toBeGreaterThan(0);
      expect(warn.mock.calls.some((c) => String(c[0]).includes("memory only"))).toBe(true);
      const opened = idb.opened;
      // The button unlocks, and the queue runs on.
      await clearCache();
      expect(cacheClearing()).toBe(false);
      expect(info).not.toHaveBeenCalled();
      expect(await enqueue(async () => "next")).toBe("next");
      // Memory only: the page's own reads and writes do not open it again.
      const more = idb.opened;
      await enqueue(() => prepare(setup, NOW + 3_600_000, 0, true));
      expect(idb.opened).toBe(more);
      expect(more).toBeGreaterThanOrEqual(opened);
    } finally {
      CACHE_TIMES.openMs = was;
      (globalThis as { IDBKeyRange?: unknown }).IDBKeyRange = undefined;
    }
  });
});
