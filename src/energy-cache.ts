/**
 * The day cache behind Year and 365 days (REQ EM-18 to EM-22).
 *
 * Finished days - never raw rows - live in a page-wide memory and, below it,
 * in the browser's IndexedDB. The balance of a card (main roles, PV sources,
 * flows) is one entry per day; every consumer is one of its own, shared by
 * all cards that list it (EM-19). One queue per page runs every request to
 * Home Assistant one after another: the first fill month by month, then one
 * day per five-minute tick (EM-20, EM-21).
 */
import { BUILD_ID, CARD_NAME, CARD_VERSION } from "./const";
import { type StatRow, bucketStart, periodStart } from "./energy";
import type { Early, EnergyPeriod, EnergyResult, EnergyRole } from "./energy";
import {
  type CacheDay,
  EarlySum,
  type Part,
  type SpanQuery,
  type Tally,
  balanceDay,
  cacheDays,
  combine,
  dayName,
  entityDays,
  livePart,
  sensorPass,
} from "./energy-days";
import type { Flows } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FIVE_MIN = 300_000;

/** Fixed times (EM-20). */
export const CACHE_TIMES = {
  /** After the card first shows, before the background fill starts. */
  startMs: 10_000,
  /** Between two requests of a fill. */
  pauseMs: 1_000,
  /**
   * Opening IndexedDB, and each of its transactions: a browser that hangs
   * there gets memory only (EM-19, QB-16).
   */
  openMs: 3_000,
  /** After a failure; doubled each time, at most `retryMaxMs`. */
  retryMs: 30_000,
  retryMaxMs: 10 * 60_000,
  /** One step of the refresh (EM-21). */
  tickMs: 5 * 60_000,
  /** A day with filled time, or one of the last 7, is checked again after this. */
  recheckMs: DAY,
};

/** Cleaning up (EM-19). */
const KEEP_DAYS = 400;
const UNUSED_MS = 60 * DAY;

/** The long periods (EM-18). */
export function isLong(period: EnergyPeriod): boolean {
  return period === "year" || period === "365d";
}

// ---------------------------------------------------------------------------
// Entries
// ---------------------------------------------------------------------------

/** A cached day of a balance key. */
export interface BalanceEntry {
  kind: "balance";
  from: number;
  to: number;
  main: Partial<Record<EnergyRole, Tally | null>>;
  sources?: Record<string, Tally | null>;
  flows: Flows;
  /** When it was computed or last checked (EM-21). */
  checked: number;
  /** Any filled time in it: checked daily (EM-21). */
  filled: boolean;
  /** Checks in a row that found it unchanged: a filled day waits longer (EM-21). */
  stable?: number;
}

/** A cached day of one consumer; null value: no statistics that day. */
export interface EntityEntry {
  kind: "entity";
  value: Tally | null;
  checked: number;
  filled: boolean;
  stable?: number;
}

export type Entry = BalanceEntry | EntityEntry;

/** What a key knows beyond its days: when each sensor's statistics begin. */
export interface Meta {
  key: string;
  lastUsed: number;
  /** Per entity: the first hour of its statistics; absent = none found. */
  since: Record<string, number>;
}

/** The version a key is bound to: every release - and every dev build - starts afresh (EM-19). */
export const CACHE_VERSION = `${CARD_NAME} ${CARD_VERSION} ${BUILD_ID}`;

/** Keys as plain strings: `crypto.subtle` is missing over plain http. */
export function balanceKey(spec: {
  tz: string;
  roles: Partial<Record<EnergyRole, string>>;
  inverted: string[];
  signed: string[];
  sources: string[];
  excluded: string[];
  batteryTask: string;
  minW: number;
}): string {
  return JSON.stringify([
    "balance",
    CACHE_VERSION,
    spec.tz,
    Object.entries(spec.roles).sort(),
    [...spec.inverted].sort(),
    [...spec.signed].sort(),
    [...spec.sources].sort(),
    [...spec.excluded].sort(),
    spec.batteryTask,
    spec.minW,
  ]);
}

/**
 * One sensor's days, shared by every card that has it (EM-19): a consumer, or
 * a main sensor (a signed one per half). A PV sensor reads its gaps with the
 * dark rule: its threshold is part of the key.
 */
export function entityKey(tz: string, entity: string, inverted: boolean, minW?: number): string {
  const key: unknown[] = ["entity", CACHE_VERSION, tz, entity, inverted];
  if (minW !== undefined) key.push(minW);
  return JSON.stringify(key);
}

// ---------------------------------------------------------------------------
// Storage: memory of the page, IndexedDB below
// ---------------------------------------------------------------------------

const DB_NAME = "enerlens-energy";

/** Per key: day name -> entry. */
const memory = new Map<string, Map<string, Entry>>();
const metas = new Map<string, Meta>();
/** The editor preview's own: it never decides what the real cards forget (EM-14). */
const previewMetas = new Map<string, Meta>();
/** Keys whose IndexedDB days are in memory already. */
const loaded = new Set<string>();
/** Days the editor preview put in memory only: stored by the next real card (EM-14). */
const unsaved = new Map<string, Set<string>>();

let dbPromise: Promise<IDBDatabase | undefined> | undefined;
let cleaned = false;
/** The browser closed the connection once already. */
let closedOnce = false;

function useDb(): boolean {
  // An uncommitted dev build changes without a new version: memory only.
  return !BUILD_ID.endsWith("+");
}

function openDb(): Promise<IDBDatabase | undefined> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase | undefined>((resolve) => {
    let done = false;
    const finish = (db?: IDBDatabase) => {
      if (done) return;
      done = true;
      resolve(db);
    };
    // Safari is known to hang here: memory only after a while (EM-19).
    const timer = setTimeout(() => finish(undefined), CACHE_TIMES.openMs);
    try {
      const factory = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!factory || !useDb()) {
        clearTimeout(timer);
        finish(undefined);
        return;
      }
      const request = factory.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("days")) db.createObjectStore("days");
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        // Too late - memory only was decided meanwhile: let it go.
        if (done) {
          db.close();
          return;
        }
        // Another tab upgrades: let it, and open anew next time.
        db.onversionchange = () => {
          db.close();
          dbPromise = undefined;
        };
        // Closed by the browser (iOS in the background): opened anew once,
        // memory only the second time (EM-19).
        db.onclose = () => {
          dbPromise = closedOnce ? Promise.resolve(undefined) : undefined;
          closedOnce = true;
        };
        finish(db);
      };
      request.onerror = () => {
        clearTimeout(timer);
        finish(undefined);
      };
      request.onblocked = () => {
        clearTimeout(timer);
        finish(undefined);
      };
    } catch {
      // Blocked cookies make even touching indexedDB throw (Firefox).
      clearTimeout(timer);
      finish(undefined);
    }
  });
  return dbPromise;
}

/**
 * IndexedDB stopped answering: memory only for the rest of the page, the
 * connection closed - nothing waits for it again (EM-19).
 */
function giveUpDb(): void {
  const was = dbPromise;
  dbPromise = Promise.resolve(undefined);
  void was?.then((db) => {
    try {
      db?.close();
    } catch {
      // Closed already.
    }
  });
  console.warn("EnerLens: the browser's energy cache does not answer - memory only from now on");
}

/**
 * A transaction's work, given up after `openMs` - the queue never hangs on
 * it; with `giveUp`, memory only for the rest of the page.
 */
function inTime<T>(work: Promise<T>, giveUp = true): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (giveUp) giveUpDb();
      reject(new Error("EnerLens: IndexedDB timeout"));
    }, CACHE_TIMES.openMs);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Resolves when a transaction is through, rejects when it fails. */
function finished(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const dayId = (key: string, day: string) => `${key}\u0000${day}`;

/**
 * Where a statistics start moved between two metas (import, deleted
 * statistics): the earlier of the two, or undefined. Before the horizon every
 * start is as good as "older" (EM-19).
 */
function movedFrom(
  a: Record<string, number>,
  b: Record<string, number>,
  ids: string[],
  horizon: number,
): number | undefined {
  let from = Number.POSITIVE_INFINITY;
  const clamp = (t: number | undefined) => (t === undefined ? t : Math.max(t, horizon));
  for (const id of ids) {
    const x = clamp(a[id]);
    const y = clamp(b[id]);
    if (x !== y) {
      from = Math.min(from, x ?? Number.POSITIVE_INFINITY, y ?? Number.POSITIVE_INFINITY);
    }
  }
  return from === Number.POSITIVE_INFINITY ? undefined : from;
}

/**
 * Loads a key's days and meta from IndexedDB into memory, once per page. The
 * editor preview keeps to memory: it never opens - or creates - the
 * browser's database (EM-14).
 */
async function load(
  key: string,
  persist = true,
  horizon = 0,
  tz = "UTC",
): Promise<Map<string, Entry>> {
  let days = memory.get(key);
  if (!days) {
    days = new Map();
    memory.set(key, days);
  }
  if (!persist || loaded.has(key)) return days;
  loaded.add(key);
  const db = await openDb();
  if (!db) return days;
  try {
    const tx = db.transaction(["days", "meta"], "readonly");
    const range = IDBKeyRange.bound(dayId(key, ""), dayId(key, "￿"));
    const store = tx.objectStore("days");
    const [values, keys, meta] = await inTime(
      Promise.all([
        idbRequest(store.getAll(range)),
        idbRequest(store.getAllKeys(range)),
        idbRequest(tx.objectStore("meta").get(key)),
      ]),
    );
    // The page knows this key already (another card computed it): what the
    // browser holds from before a moved start does not come in, and goes.
    const known = metas.get(key);
    let cut: string | undefined;
    if (meta && known) {
      const stored = (meta as Meta).since;
      const ids = [...new Set([...Object.keys(stored), ...Object.keys(known.since)])];
      const from = movedFrom(stored, known.since, ids, horizon);
      if (from !== undefined) cut = dayName(Math.max(from, 0) - DAY, tz);
    }
    const gone: string[] = [];
    keys.forEach((k, i) => {
      const day = String(k).slice(key.length + 1);
      if (cut !== undefined && day >= cut) gone.push(day);
      else if (!days.has(day)) days.set(day, values[i] as Entry);
    });
    if (meta && !known) metas.set(key, meta as Meta);
    if (cut !== undefined && gone.length > 0) await forgetFrom(key, cut);
  } catch (error) {
    console.warn("EnerLens: day cache not readable, memory only", error);
  }
  return days;
}

/** Writes entries and meta; the editor preview never writes to the browser (EM-14). */
async function save(key: string, entries: [string, Entry][], persist: boolean): Promise<void> {
  const days = memory.get(key) ?? new Map<string, Entry>();
  memory.set(key, days);
  for (const [day, entry] of entries) days.set(day, entry);
  if (!persist) {
    const own = unsaved.get(key) ?? new Set<string>();
    for (const [day] of entries) own.add(day);
    unsaved.set(key, own);
    return;
  }
  // What the preview left in memory goes along now.
  const pending = unsaved.get(key);
  unsaved.delete(key);
  const all = new Map(entries);
  for (const day of pending ?? []) {
    const entry = days.get(day);
    if (entry && !all.has(day)) all.set(day, entry);
  }
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(["days", "meta"], "readwrite");
    const store = tx.objectStore("days");
    for (const [day, entry] of all) store.put(entry, dayId(key, day));
    const meta = metas.get(key);
    if (meta) tx.objectStore("meta").put(meta);
    await inTime(finished(tx));
  } catch (error) {
    // Full, or gone: memory only from here (EM-19).
    console.warn("EnerLens: day cache not writable, memory only", error);
  }
}

/** Writes the metas of several keys in one transaction (EM-19: last used). */
async function saveMetas(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(["meta"], "readwrite");
    for (const key of keys) {
      const meta = metas.get(key);
      if (meta) tx.objectStore("meta").put(meta);
    }
    await inTime(finished(tx));
  } catch (error) {
    console.warn("EnerLens: day cache not writable, memory only", error);
  }
}

/**
 * Deletes a key's days in IndexedDB from `cut` on - by key range, whatever
 * the page's memory holds: the editor preview may have taken days from
 * memory that are still in the browser (EM-14, EM-19).
 */
async function forgetFrom(key: string, cut: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(["days"], "readwrite");
    tx.objectStore("days").delete(IDBKeyRange.bound(dayId(key, cut), dayId(key, "\uffff")));
    await inTime(finished(tx));
  } catch (error) {
    console.warn("EnerLens: day cache not writable, memory only", error);
  }
}

/**
 * Once per page: days older than 400 days, and keys not used for 60 days
 * (also those of old versions) go (EM-19).
 */
async function cleanUp(now: number): Promise<void> {
  if (cleaned) return;
  cleaned = true;
  const db = await openDb();
  if (!db) return;
  try {
    // Per key by range - never every key of the store at once (EM-19). Too
    // slow is no reason for memory only: it goes on next time.
    const tx = db.transaction(["days", "meta"], "readwrite");
    const metaStore = tx.objectStore("meta");
    const all = (await inTime(idbRequest(metaStore.getAll()), false)) as Meta[];
    const oldest = new Date(now - KEEP_DAYS * DAY).toISOString().slice(0, 10);
    const days = tx.objectStore("days");
    for (const meta of all) {
      if (now - meta.lastUsed > UNUSED_MS) {
        metaStore.delete(meta.key);
        days.delete(IDBKeyRange.bound(dayId(meta.key, ""), dayId(meta.key, "\uffff")));
      } else {
        days.delete(IDBKeyRange.bound(dayId(meta.key, ""), dayId(meta.key, oldest), false, true));
      }
    }
    await inTime(finished(tx), false);
  } catch (error) {
    console.warn("EnerLens: day cache clean-up failed", error);
  }
}

/** For tests: forget everything this page holds. */
export function resetCacheForTests(): void {
  memory.clear();
  metas.clear();
  previewMetas.clear();
  loaded.clear();
  dbPromise = undefined;
  closedOnce = false;
  cleaned = false;
  queue = Promise.resolve();
  lastTick = 0;
  active.clear();
  urgent.clear();
  unsaved.clear();
  fillAttempt.clear();
  checking.clear();
  starts.clear();
  unknownRetry.clear();
  pieces.clear();
  olderRows.clear();
  monthAttempt.clear();
  attempted.clear();
  written = undefined;
  turn = 0;
  ticks.clear();
  clearing = undefined;
}

/** What the page holds, all of it - the queue stays (QB-16). */
function forgetPage(): void {
  memory.clear();
  metas.clear();
  previewMetas.clear();
  loaded.clear();
  unsaved.clear();
  fillAttempt.clear();
  checking.clear();
  starts.clear();
  unknownRetry.clear();
  pieces.clear();
  olderRows.clear();
  monthAttempt.clear();
  attempted.clear();
  urgent.clear();
  active.clear();
  written = undefined;
  lastTick = 0;
  turn = 0;
  ticks.clear();
  cleaned = false;
}

/**
 * Empties the browser's two stores - emptied, not deleted: another tab's
 * connection stays valid, and a delete would wait for it. Always with a
 * connection of its own, opened without a version - never one an earlier
 * failed open left as "none" - so it creates no database where there is none.
 * Also from a development build, which writes nothing there itself: the
 * installed card's days are there. Never throws; three seconds at most.
 * True when the browser's cache was reached (or there is none) (QB-16).
 */
function emptyDb(): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let done = false;
    let db: IDBDatabase | undefined;
    const finish = (reached: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        db?.close();
      } catch {
        // Closed already.
      }
      resolve(reached);
    };
    const timer = setTimeout(() => {
      // A database that does not answer: memory only for the page as well.
      giveUpDb();
      finish(false);
    }, CACHE_TIMES.openMs);
    try {
      const factory = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!factory) {
        finish(false);
        return;
      }
      let none = false;
      const request = factory.open(DB_NAME);
      // None there: create none - there is nothing to clear.
      request.onupgradeneeded = () => {
        none = true;
        request.transaction?.abort();
      };
      request.onsuccess = () => {
        db = request.result;
        if (done) {
          db.close();
          return;
        }
        if (!db.objectStoreNames.contains("days") || !db.objectStoreNames.contains("meta")) {
          finish(true);
          return;
        }
        const tx = db.transaction(["days", "meta"], "readwrite");
        tx.objectStore("days").clear();
        tx.objectStore("meta").clear();
        tx.oncomplete = () => finish(true);
        tx.onerror = () => finish(false);
        tx.onabort = () => finish(false);
      };
      request.onerror = () => finish(none);
      request.onblocked = () => finish(false);
    } catch {
      // Blocked cookies make even touching indexedDB throw (Firefox).
      finish(false);
    }
  });
}

let clearing: Promise<void> | undefined;

/** Whether the cache is being cleared just now - for every card of the page (QB-16). */
export function cacheClearing(): boolean {
  return clearing !== undefined;
}

/**
 * Clears the whole energy cache of this browser: the page's memory and the
 * database. Queued like any request, so it runs between two jobs, never in
 * the middle of one; two taps at a time clear once (QB-16).
 */
export function clearCache(): Promise<void> {
  if (!clearing) {
    clearing = enqueue(async () => {
      forgetPage();
      if (await emptyDb()) console.info("EnerLens: energy cache cleared");
      else
        console.warn(
          "EnerLens: energy cache cleared in this page only - the browser's could not be reached",
        );
    }).finally(() => {
      clearing = undefined;
    });
  }
  return clearing;
}

// ---------------------------------------------------------------------------
// One queue per page (EM-20, EM-21)
// ---------------------------------------------------------------------------

let queue: Promise<unknown> = Promise.resolve();

/** Runs `job` after everything queued before it; never two at a time. */
export function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// The card's view of the cache
// ---------------------------------------------------------------------------

/** What `fetchLong` needs from the card, decided by energy-view. */
export interface Setup {
  tz: string;
  /** Entities to ask the recorder for (a signed sensor by its own id). */
  ids: string[];
  /** Turns fetched rows into the series the integration reads. */
  rows: (response: unknown, ids?: string[], inverted?: Set<string>) => Record<string, StatRow[]>;
  /** The span query without rows and without the values of the whole span. */
  base: Omit<SpanQuery, "hourly" | "fiveMin" | "since" | "neighbourTo" | "dataEnd" | "hourlyEnd">;
  /** Main series as integrated (a signed sensor's halves): the youngest sets the start. */
  mains: string[];
  /** PV sources: the solar role begins with the oldest of them (PV-2). */
  sources: string[];
  /** A signed sensor and the two series it is split into. */
  pairs: Record<string, string[]>;
  /** Which long periods the card offers: the span the cache keeps (EM-20). */
  long: EnergyPeriod[];
  consumers: string[];
  /** Main series with days of their own (EM-19): pair halves, PV sources, the house. */
  sensors: string[];
  /** Those read with the dark rule (PV). */
  dark: string[];
  /** Those with a detail window before the card's start: all but the house (DF-3). */
  windowed: string[];
  /** Consumer ids that are inverted (part of their key). */
  inverted: Set<string>;
  balance: string;
  /** Asks the recorder. */
  ask: (
    period: "hour" | "5minute" | "day" | "month",
    start: number,
    end?: number,
    ids?: string[],
  ) => Promise<unknown>;
  /** The editor preview reads and fills memory, never the browser (EM-14). */
  persist: boolean;
}

function consumerKeyOf(setup: Setup, id: string): string {
  return entityKey(setup.tz, id, setup.inverted.has(id));
}

/** The entity Home Assistant knows a series by: a signed sensor's halves by the sensor. */
function realId(setup: Setup, series: string): string {
  for (const [id, halves] of Object.entries(setup.pairs)) if (halves.includes(series)) return id;
  return series;
}

function sensorKeyOf(setup: Setup, series: string): string {
  const dark = setup.dark.includes(series);
  return entityKey(
    setup.tz,
    series,
    setup.inverted.has(realId(setup, series)),
    dark ? setup.base.pvZeroBelowW : undefined,
  );
}

/** A series with days of its own: a consumer or a main sensor. */
interface Own {
  id: string;
  key: string;
  dark: boolean;
}

function consumersOf(setup: Setup): Own[] {
  return setup.consumers.map((id) => ({ id, key: consumerKeyOf(setup, id), dark: false }));
}

function sensorsOf(setup: Setup): Own[] {
  return setup.sensors.map((id) => ({
    id,
    key: sensorKeyOf(setup, id),
    dark: setup.dark.includes(id),
  }));
}

/** Every key of a card: its balance, its consumers, its sensors. */
function keysOf(setup: Setup): string[] {
  return [
    ...new Set([
      setup.balance,
      ...consumersOf(setup).map((o) => o.key),
      ...sensorsOf(setup).map((o) => o.key),
    ]),
  ];
}

/**
 * How far back the statistics start of a sensor is told apart from "older":
 * a fixed horizon, the same for every card - a year and a 365-day card must
 * come to the same answer, or each would throw away the other's days (EM-19).
 */
function horizonOf(now: number, tz: string): number {
  return bucketStart(now - KEEP_DAYS * DAY, "day", tz);
}

/**
 * Older than the cache: a fixed value, so that the check comes to the same
 * answer every day and a day the sensor was off stays a gap (EM-19).
 */
const OLD = 0;

/**
 * When each sensor's statistics begin. Daily rows of the 32 days before the
 * horizon: a sensor with one there is older. For the others their first
 * daily row since then, looked up in the hours around that day - one
 * request per month of first days (EM-19). Asked by the ids Home Assistant
 * knows - a signed sensor by its own; its two halves take its start. Once
 * per sensor set and day; with a main sensor still without a start, again
 * at the next tick (EM-9).
 */
const checking = new Map<string, Promise<void>>();
/**
 * The page's one truth per sensor (Home Assistant's id): its statistics
 * start, OLD, or null for none found - written by every check, so the newest
 * check wins and every card of the page agrees. Two cards that believed
 * different starts would throw away each other's days at every check (EM-19).
 */
const starts = new Map<string, number | null>();
/** Per sensor set: when to look again for main sensors without a start (EM-9). */
const unknownRetry = new Map<string, { next: number; wait: number }>();

/** Looks the starts of `ids` up and writes them page-wide (EM-19). */
async function checkStarts(setup: Setup, ids: string[], horizon: number, now: number) {
  const found: Record<string, number> = {};
  const daily = setup.rows(await setup.ask("day", horizon - 32 * DAY, horizon, ids), ids);
  for (const id of ids) if ((daily[id]?.length ?? 0) > 0) found[id] = OLD;
  const rest = ids.filter((id) => found[id] === undefined);
  if (rest.length > 0) {
    const days = setup.rows(await setup.ask("day", horizon, now, rest), rest);
    // Per month of first days: the sensors and their first day.
    const groups = new Map<number, Map<string, number>>();
    for (const id of rest) {
      const rows = days[id] ?? [];
      if (rows.length === 0) continue;
      const day = Math.min(...rows.map((r) => r.start));
      // Always the hours around the first day - a start that moved by hours
      // within that day is seen as well (EM-19).
      const month = bucketStart(day, "month", setup.tz);
      const group = groups.get(month) ?? new Map<string, number>();
      group.set(id, day);
      groups.set(month, group);
    }
    for (const group of groups.values()) {
      const list = [...group.keys()];
      const from = Math.min(...group.values()) - DAY;
      const to = Math.max(...group.values()) + DAY + HOUR;
      const hourly = setup.rows(await setup.ask("hour", from, to, list), list);
      for (const id of list) {
        const own = hourly[id] ?? [];
        if (own.length === 0) continue;
        const first = Math.min(...own.map((r) => r.start));
        found[id] = first < horizon - DAY ? OLD : first;
      }
    }
  }
  for (const id of ids) starts.set(id, found[id] ?? null);
}

/** Whether a main sensor or PV source of the card has a known statistics start. */
function knowsMain(setup: Setup, since: Record<string, number>): boolean {
  return [...setup.mains, ...setup.sources].some((id) => since[id] !== undefined);
}

/** Real ids of the main sensors and PV sources. */
function mainIds(setup: Setup): string[] {
  return [...new Set([...setup.mains, ...setup.sources].map((id) => realId(setup, id)))];
}

async function sinceOf(
  setup: Setup,
  horizon: number,
  now: number,
): Promise<Record<string, number>> {
  const key = `${setup.ids.join(",")}|${JSON.stringify(setup.pairs)}|${horizon}`;
  let pending = checking.get(key);
  if (!pending) {
    if (checking.size > 20) {
      checking.clear();
      unknownRetry.clear();
    }
    pending = checkStarts(setup, setup.ids, horizon, now).then(() => {
      if (mainIds(setup).some((id) => starts.get(id) == null)) {
        unknownRetry.set(key, { next: now + CACHE_TIMES.tickMs, wait: CACHE_TIMES.tickMs });
      } else unknownRetry.delete(key);
    });
    checking.set(key, pending);
    pending.catch(() => checking.delete(key));
  } else {
    // A main sensor without a start - it may begin any moment - is looked for
    // again: after 5 minutes, then twice as long each time, at most an hour;
    // only the sensors still without one (EM-9).
    const retry = unknownRetry.get(key);
    if (retry && now >= retry.next) {
      const open = setup.ids.filter((id) => starts.get(id) == null);
      const wait = Math.min(retry.wait * 2, HOUR);
      unknownRetry.set(key, { next: now + retry.wait, wait });
      pending = pending.then(() =>
        open.length > 0 ? checkStarts(setup, open, horizon, now) : undefined,
      );
      checking.set(key, pending);
      pending.catch(() => checking.delete(key));
      void pending.then(
        () => {
          if (!mainIds(setup).some((id) => starts.get(id) == null)) unknownRetry.delete(key);
        },
        () => undefined,
      );
    }
  }
  await pending;
  const since: Record<string, number> = {};
  for (const id of setup.ids) {
    const t = starts.get(id);
    if (t !== undefined && t !== null) since[id] = t;
  }
  for (const [id, halves] of Object.entries(setup.pairs)) {
    if (since[id] !== undefined) for (const half of halves) since[half] = since[id];
  }
  return since;
}

function hasFilled(t: Tally | null | undefined): boolean {
  return t !== null && t !== undefined && t.filledMs > 0;
}

/**
 * What a day still needs: its balance, the days of some series of their
 * own, and those of series that began after it - stored empty (EM-19).
 */
interface Job {
  day: CacheDay;
  balance: boolean;
  own: Own[];
  empty?: Own[];
}

/** The page's latest written hour, asked for at most every five minutes. */
let written: { at: number; end: number } | undefined;

async function writtenTo(setup: Setup, now: number): Promise<number> {
  if (written && Math.abs(now - written.at) < CACHE_TIMES.tickMs) return written.end;
  const probe = setup.rows(await setup.ask("hour", now - 3 * HOUR, undefined, setup.ids));
  let end = Number.NEGATIVE_INFINITY;
  for (const rows of Object.values(probe))
    for (const r of rows) end = Math.max(end, r.start + HOUR);
  written = { at: now, end };
  return end;
}

/** Computes and stores what the jobs ask for - all in one request (EM-20, EM-21). */
async function computeDays(
  setup: Setup,
  wantedJobs: Job[],
  since: Record<string, number>,
  now: number,
  /** How far Home Assistant has written, when the caller knows it already. */
  knownEnd?: number,
): Promise<{ changed: Set<string>; stored: number }> {
  const changed = new Set<string>();
  // Days before a series began: empty, no request needed (EM-19).
  const empties = new Map<string, [string, Entry][]>();
  for (const job of wantedJobs) {
    for (const o of job.empty ?? []) {
      const list = empties.get(o.key) ?? [];
      list.push([job.day.name, { kind: "entity", value: null, checked: now, filled: false }]);
      empties.set(o.key, list);
    }
  }
  for (const [key, list] of empties) await save(key, list, setup.persist);
  let jobs = wantedJobs.filter((j) => j.balance || j.own.length > 0);
  const first = jobs[0]?.day;
  const last = jobs.at(-1)?.day;
  if (!first || !last) return { changed, stored: 0 };
  const anyBalance = jobs.some((j) => j.balance);
  const ownIds = jobs.flatMap((j) => j.own.map((o) => realId(setup, o.id)));
  // Hours from the day before to the day after - 24 hours at least, also
  // around the days the clocks change (EM-10, EM-19).
  const ids = [...new Set([...(anyBalance ? setup.ids : []), ...ownIds])];
  const hourly = setup.rows(
    await setup.ask("hour", first.start - 2 * DAY, last.end + DAY + HOUR, ids),
  );
  // The values of the whole span: the data end as Home Assistant has it now.
  let hourlyEnd = lastEnd(hourly, HOUR) ?? Number.NEGATIVE_INFINITY;
  // A consumer alone says nothing about how far Home Assistant has written -
  // one that did not exist yet has no rows at all. Days the balance holds
  // already had their day after written (EM-19); others go by their rows.
  // Sensors silent at the end (snow, a defect, Home Assistant down) say
  // nothing about how far Home Assistant has written: what the caller knows,
  // or the page's latest hours, do (EM-19).
  if (knownEnd !== undefined) hourlyEnd = Math.max(hourlyEnd, knownEnd);
  const held = memory.get(setup.balance);
  if (!anyBalance && jobs.every((j) => held?.has(j.day.name))) {
    hourlyEnd = Math.max(hourlyEnd, last.end + DAY);
  } else if (hourlyEnd < last.end + DAY) {
    hourlyEnd = Math.max(hourlyEnd, await writtenTo(setup, now));
  }
  // A day goes in only once its day after is written (EM-19).
  jobs = jobs.filter((j) => j.day.end + DAY <= hourlyEnd);
  const q: SpanQuery = {
    ...setup.base,
    hourly,
    fiveMin: {},
    since,
    neighbourTo: now,
    dataEnd: hourlyEnd,
    hourlyEnd,
  };
  const balance: [string, Entry][] = [];
  const perKey = new Map<string, [string, Entry][]>();
  for (const { day, balance: wantsBalance, own } of jobs) {
    if (wantsBalance) {
      const b = balanceDay(q, day);
      const entry: BalanceEntry = {
        kind: "balance",
        ...b,
        checked: now,
        filled:
          Object.values(b.main).some(hasFilled) || Object.values(b.sources ?? {}).some(hasFilled),
      };
      const old = held?.get(day.name);
      if (old && !sameBalance(old, entry)) changed.add(day.name);
      else if (old) entry.stable = (old.stable ?? 0) + 1;
      balance.push([day.name, entry]);
    }
    if (own.length > 0) {
      const values = entityDays(
        q,
        day,
        [...new Set(own.map((o) => o.id))],
        own.filter((o) => o.dark).map((o) => o.id),
      );
      // A PV source that is a consumer as well: two keys, two readings.
      const plain = own.some((o) => !o.dark && setup.dark.includes(o.id))
        ? entityDays(q, day, [...new Set(own.filter((o) => !o.dark).map((o) => o.id))], [])
        : values;
      for (const o of own) {
        const value = (o.dark ? values : plain)[o.id] ?? null;
        const entry: EntityEntry = {
          kind: "entity",
          value,
          checked: now,
          filled: hasFilled(value),
        };
        const old = memory.get(o.key)?.get(day.name);
        if (old && !sameEntity(old, entry)) changed.add(day.name);
        else if (old) entry.stable = (old.stable ?? 0) + 1;
        const list = perKey.get(o.key) ?? [];
        list.push([day.name, entry]);
        perKey.set(o.key, list);
      }
    }
  }
  if (balance.length > 0) await save(setup.balance, balance, setup.persist);
  for (const [key, list] of perKey) await save(key, list, setup.persist);
  return { changed, stored: jobs.length };
}

const near = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

function sameTally(a: Tally | null | undefined, b: Tally | null | undefined): boolean {
  if (!a || !b) return !a === !b;
  return near(a.wh, b.wh) && near(a.filledMs, b.filledMs) && near(a.countedMs, b.countedMs);
}

function sameBalance(a: Entry, b: BalanceEntry): boolean {
  if (a.kind !== "balance") return false;
  const roles = new Set([...Object.keys(a.main), ...Object.keys(b.main)]) as Set<EnergyRole>;
  for (const r of roles) if (!sameTally(a.main[r], b.main[r])) return false;
  const ids = new Set([...Object.keys(a.sources ?? {}), ...Object.keys(b.sources ?? {})]);
  for (const id of ids) if (!sameTally(a.sources?.[id], b.sources?.[id])) return false;
  const flows = new Set([...Object.keys(a.flows), ...Object.keys(b.flows)]) as Set<keyof Flows>;
  for (const f of flows) if (!near(a.flows[f] ?? 0, b.flows[f] ?? 0)) return false;
  return true;
}

function sameEntity(a: Entry, b: EntityEntry): boolean {
  return a.kind === "entity" && sameTally(a.value, b.value);
}

/** The span the cache keeps for a key: what a year or 365 days can ask for. */
export function cacheSpan(
  now: number,
  tz: string,
  long: EnergyPeriod[] = ["year", "365d"],
): { from: number; to: number } {
  const starts: number[] = [];
  if (long.includes("year")) starts.push(periodStart("year", now, tz, 1));
  // On a day's start, so the statistics check runs once a day, not hourly.
  if (long.includes("365d")) starts.push(bucketStart(periodStart("365d", now, tz, 1), "day", tz));
  return {
    from: starts.length > 0 ? Math.min(...starts) : periodStart("year", now, tz, 1),
    to: now,
  };
}

/**
 * Where a main sensor's own days begin: its statistics start, the span's at
 * the earliest; undefined without statistics (EM-19).
 */
function ownStart(id: string, since: Record<string, number>, spanFrom: number): number | undefined {
  const t = since[id];
  return t === undefined ? undefined : Math.max(t, spanFrom);
}

/**
 * What each day needs: from the card's start the balance and the consumers,
 * from each series' own start its own days (EM-19). Before the card's start
 * only with `early` (the background fill, DF-3); a day before a series began
 * is stored empty. Only what is missing, unless `all`.
 */
function jobsFor(
  setup: Setup,
  days: CacheDay[],
  since: Record<string, number>,
  cardStart: number,
  spanFrom: number,
  options: { all?: boolean; early?: boolean } = {},
): Job[] {
  const has = (key: string, day: string) => !options.all && memory.get(key)?.has(day) === true;
  const consumers = consumersOf(setup);
  const sensors = sensorsOf(setup);
  const out: Job[] = [];
  for (const day of days) {
    const card = day.start >= cardStart;
    if (!card && !options.early) continue;
    const own: Own[] = [];
    const empty: Own[] = [];
    const add = (o: Own) => {
      if (has(o.key, day.name) || own.some((x) => x.key === o.key)) return;
      if (empty.some((x) => x.key === o.key)) return;
      const start = ownStart(o.id, since, spanFrom);
      if (start !== undefined && start < day.end) own.push(o);
      // Began after this day: nothing to ask for, stored empty.
      else if (start !== undefined && !options.all) empty.push(o);
      // A consumer without statistics still has its card days (null).
      else if (card && consumers.includes(o)) own.push(o);
    };
    for (const c of consumers) add(c);
    for (const o of sensors) add(o);
    const balance = card && !has(setup.balance, day.name);
    if (balance || own.length > 0 || empty.length > 0) {
      out.push({ day, balance, own, ...(empty.length > 0 ? { empty } : {}) });
    }
  }
  return out;
}

/** Jobs grouped by month, oldest first: one request each (EM-20). */
function months(jobs: Job[], tz: string): Job[][] {
  const groups = new Map<number, Job[]>();
  for (const j of jobs) {
    const m = bucketStart(j.day.start + 12 * HOUR, "month", tz);
    const list = groups.get(m) ?? [];
    list.push(j);
    groups.set(m, list);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list);
}

/** Per card and month: when a fill stored nothing of it (EM-20). */
const monthAttempt = new Map<string, { at: number; wait: number }>();

/**
 * Runs the jobs month by month, one request after the other with a pause
 * between them (EM-20).
 */
async function fill(
  setup: Setup,
  jobs: Job[],
  since: Record<string, number>,
  now: number,
  pauseMs = CACHE_TIMES.pauseMs,
  stale?: () => boolean,
  knownEnd?: number,
  /** At most this many months that ask the recorder; the rest is left. */
  maxMonths = Number.POSITIVE_INFINITY,
): Promise<boolean> {
  if (jobs.length === 0) return false;
  // A month that stored nothing just now (Home Assistant behind, a sensor
  // without statistics) waits, the later ones go on - never the same month
  // again and again (EM-20).
  let asked = 0;
  for (const month of months(jobs, setup.tz)) {
    if (stale?.()) throw new Error("EnerLens: stale long period request");
    const asks = month.some((j) => j.balance || j.own.length > 0);
    const id = `${setup.balance}|${month[0].day.name.slice(0, 7)}`;
    const tried = monthAttempt.get(id);
    if (asks && tried !== undefined && now - tried.at < tried.wait) continue;
    if (asks && asked >= maxMonths) return true;
    if (asks && asked > 0) await pause(pauseMs);
    if (asks) asked++;
    const { stored } = await computeDays(setup, month, since, now, knownEnd);
    // Nothing stored again: 5 minutes, then twice as long, at most an hour.
    if (asks && stored === 0) {
      const wait = tried ? Math.min(tried.wait * 2, HOUR) : CACHE_TIMES.tickMs;
      monthAttempt.set(id, { at: now, wait });
    } else monthAttempt.delete(id);
  }
  return false;
}

/**
 * Updates the meta of the keys in use (EM-19: last used, statistics start).
 * Written to the browser only when it changed - a new start, or the first
 * use of a day - and then in one go.
 */
async function touch(
  setup: Setup,
  since: Record<string, number>,
  now: number,
  horizon: number,
): Promise<void> {
  const owners = new Map<string, string>(
    [...sensorsOf(setup), ...consumersOf(setup)].map((o) => [o.key, o.id]),
  );
  const dirty: string[] = [];
  let moved = false;
  const lastCacheDay = dayName(now - 2 * DAY, setup.tz);
  // Days before the horizon serve no period any more: out of the page's
  // memory (a long-running page); the browser's go with the clean-up (EM-19).
  const oldest = dayName(horizon, setup.tz);
  for (const key of keysOf(setup)) {
    const days = memory.get(key);
    for (const name of days?.keys() ?? []) if (name < oldest) days?.delete(name);
  }
  // The preview keeps its own: a start it saw move must not keep the real
  // card from seeing the same move - and forgetting its days (EM-14, EM-19).
  const store = setup.persist ? metas : previewMetas;
  for (const key of keysOf(setup)) {
    const was = store.get(key) ?? (setup.persist ? undefined : metas.get(key));
    // The balance depends on the main series and the sources, a sensor on itself.
    const own =
      key === setup.balance
        ? [...setup.mains, ...setup.sources]
        : [owners.get(key) ?? (JSON.parse(key)[3] as string)];
    const next: Meta = {
      key,
      lastUsed: now,
      since: Object.fromEntries(
        own.filter((id) => since[id] !== undefined).map((id) => [id, since[id]]),
      ),
    };
    let changed = !was || dayName(was.lastUsed, setup.tz) !== dayName(now, setup.tz);
    if (was) {
      // A statistics start that moved (import, deleted statistics): the days
      // from the earlier of the two on are computed again (EM-19).
      const from = movedFrom(was.since, since, own, horizon);
      if (from !== undefined) {
        changed = true;
        moved = true;
        const cut = dayName(Math.max(from, 0) - DAY, setup.tz);
        const days = memory.get(key);
        const gone = [...(days?.keys() ?? [])].filter((name) => name >= cut);
        for (const name of gone) days?.delete(name);
        // In the browser too, before the new start is stored with the meta -
        // by range: the preview may have taken some from memory already.
        // Not where no cache day can be: they end the day before yesterday.
        if (setup.persist && cut <= lastCacheDay) await forgetFrom(key, cut);
      }
      if (JSON.stringify(was.since) !== JSON.stringify(next.since)) changed = true;
    }
    store.set(key, next);
    if (changed) dirty.push(key);
  }
  // A start that moved: every card of the page looks again at its next check,
  // so they all come to the same starts (EM-19).
  if (moved) {
    checking.clear();
    unknownRetry.clear();
    pieces.clear();
    olderRows.clear();
  }
  if (!setup.persist) return;
  // What the editor preview left in memory goes along with its key's meta.
  const withDays = keysOf(setup).filter((key) => unsaved.has(key));
  for (const key of withDays) await save(key, [], true);
  await saveMetas(dirty.filter((key) => !withDays.includes(key)));
}

/** The cache days a period may take from the cache, and where its live part begins. */
function plan(
  from: number,
  now: number,
  tz: string,
  hourlyEnd: number,
): { days: CacheDay[]; liveFrom: number } {
  // A day may come from the cache once the statistics reach 24 hours past it,
  // and never yesterday or today (EM-18, EM-19).
  const today = bucketStart(now, "day", tz);
  const yesterday = bucketStart(today - 1, "day", tz);
  const days = cacheDays(from, now, tz).filter(
    (d) => d.end + DAY <= hourlyEnd && d.end <= Math.ceil(yesterday / HOUR) * HOUR,
  );
  const last = days.at(-1);
  return { days, liveFrom: last ? last.end : from };
}

/**
 * Where the cache days of a card begin: its own start, or that of a main
 * sensor or consumer before it (DF-3).
 */
function firstOwn(setup: Setup, since: Record<string, number>, spanFrom: number, card: number) {
  const starts = [...setup.sensors, ...setup.consumers]
    .map((id) => ownStart(id, since, spanFrom))
    .filter((t): t is number => t !== undefined);
  return Math.min(card, ...starts);
}

/** A fill that left days missing (Home Assistant behind): not again before the next tick. */
const fillAttempt = new Map<string, number>();

/**
 * Makes sure every cache day of the span is there - the background fill
 * (EM-20), with the days before the card's start for its windows (DF-3).
 * Before a long period is shown, `cardOnly`: only what the card's own
 * figure needs, never the days before its start (EM-16).
 */
export async function prepare(
  setup: Setup,
  now: number,
  pauseMs?: number,
  force = false,
  stale?: () => boolean,
  cardOnly = false,
  /**
   * The background fill: one month per call, so that a tap on Year never
   * waits behind the whole fill (EM-20). True when months are left.
   */
  maxMonths = Number.POSITIVE_INFINITY,
): Promise<boolean> {
  // The editor preview never writes to the browser, not even to clean up (EM-14).
  if (setup.persist) await cleanUp(now);
  const span = cacheSpan(now, setup.tz, setup.long);
  const horizon = horizonOf(now, setup.tz);
  await Promise.all(keysOf(setup).map((key) => load(key, setup.persist, horizon, setup.tz)));
  const since = await sinceOf(setup, horizon, now);
  await touch(setup, since, now, horizon);
  // No main sensor with statistics (yet): nothing a day could hold - no
  // fill, until a check finds one (EM-9, EM-20).
  if (!knowsMain(setup, since)) return false;
  const tried = fillAttempt.get(setup.balance);
  if (!cardOnly && !force && tried !== undefined && now - tried < CACHE_TIMES.tickMs) return false;
  const card = Math.max(span.from, youngest(setup, since, span.from));
  // Up to the day before yesterday: the rest is live anyway.
  const { days } = plan(
    cardOnly ? card : firstOwn(setup, since, span.from, card),
    now,
    setup.tz,
    Math.floor(now / HOUR) * HOUR - HOUR,
  );
  const options = { early: !cardOnly };
  // The background fill takes the consumers of every card of the page along:
  // one request a month serves them all (EM-20).
  const { setup: shared, since: all } = cardOnly
    ? { setup, since }
    : await withPageConsumers(setup, since, horizon, now);
  const more = await fill(
    shared,
    jobsFor(shared, days, all, card, span.from, options),
    all,
    now,
    pauseMs,
    stale,
    undefined,
    maxMonths,
  );
  if (cardOnly) return false;
  if (more) return true;
  if (jobsFor(shared, days, all, card, span.from, options).length > 0) {
    fillAttempt.set(setup.balance, now);
  } else fillAttempt.delete(setup.balance);
  return false;
}

/**
 * The consumers of a card and those of the other cards it reads along - not
 * one that this card turns and the other does not (or the other way round):
 * read with this card's signs it would land under a key nobody uses (EM-19).
 */
function pageConsumers(setup: Setup, cards: Setup[]): string[] {
  const out = new Set(setup.consumers);
  for (const card of cards) {
    for (const id of card.consumers) {
      if (setup.inverted.has(id) === card.inverted.has(id)) out.add(id);
    }
  }
  return [...out];
}

/**
 * A card's setup with the consumers of every card the page has registered -
 * read with this card's signs - and their statistics starts (EM-20).
 */
async function withPageConsumers(
  setup: Setup,
  since: Record<string, number>,
  horizon: number,
  now: number,
): Promise<{ setup: Setup; since: Record<string, number> }> {
  const others = [...active.values()]
    .map((a) => a.setup)
    .filter((c) => c.tz === setup.tz && c.persist === setup.persist);
  const consumers = pageConsumers(setup, others);
  if (consumers.length === setup.consumers.length) return { setup, since };
  const ids = [...new Set([...setup.ids, ...consumers])];
  const shared: Setup = {
    ...setup,
    consumers,
    ids,
    rows: (response) => setup.rows(response, ids, setup.inverted),
  };
  await Promise.all(keysOf(shared).map((key) => load(key, setup.persist, horizon, setup.tz)));
  return { setup: shared, since: await sinceOf(shared, horizon, now) };
}

/**
 * When the youngest main sensor begins - the solar role of several sources
 * with the oldest of them, a new source shortens nothing (PV-2); the span's
 * start when all are older (EM-9).
 */
function youngest(setup: Setup, since: Record<string, number>, from: number): number {
  let at = from;
  for (const id of setup.mains) if (since[id] !== undefined) at = Math.max(at, since[id]);
  const sources = setup.sources.map((id) => since[id]).filter((t): t is number => t !== undefined);
  if (sources.length > 0) at = Math.max(at, Math.min(...sources));
  return at;
}

/** The main role whose sensor began last (EM-9): the first in the order of the roles. */
function youngestRole(
  setup: Setup,
  since: Record<string, number>,
  at: number,
): EnergyRole | undefined {
  const order: EnergyRole[] = ["solar", "import", "export", "discharge", "charge", "house"];
  for (const role of order) {
    const id = setup.base.roles[role];
    if (!id) continue;
    const starts =
      setup.sources.length > 0 && !setup.mains.includes(id)
        ? [Math.min(...setup.sources.map((s) => since[s] ?? Number.POSITIVE_INFINITY))]
        : [since[id]];
    if (starts.some((t) => t === at)) return role;
  }
  return undefined;
}

/**
 * One step of the refresh (EM-21), one per page: the cards that offer a long
 * period take turns; the day picked is computed again with the balance of
 * that card, its sensors and every consumer of the page, in one request.
 * First days with filled time and the last 7 days, at most once a day each;
 * then the one checked longest ago. A day that changed puts its neighbours
 * first. Days before the card's start hold its sensors only.
 */
const urgent = new Map<string, Set<string>>();
const active = new Map<string, { setup: Setup; seen: number }>();
/** Per card and day: when a refresh left nothing to store - not picked again before a day. */
const attempted = new Map<string, number>();
let lastTick = 0;
let turn = 0;
/**
 * Refresh steps taken per card: every second one of a card goes to its
 * oldest day - counted per card, or with two cards one would get only those
 * (EM-21).
 */
const ticks = new Map<string, number>();

/** A card that offers a long period says so with each of its checks; the key it is known by. */
export function register(setup: Setup, now: number): string {
  const key = `${setup.balance}|${setup.consumers.join(",")}`;
  active.set(key, { setup, seen: now });
  return key;
}

/** A card that left the page (EM-20). */
export function unregister(key: string): void {
  active.delete(key);
}

export async function refreshOne(setup: Setup, now: number): Promise<string | undefined> {
  register(setup, now);
  if (now - lastTick < CACHE_TIMES.tickMs) return undefined;
  for (const [key, a] of active) if (now - a.seen > 3 * CACHE_TIMES.tickMs) active.delete(key);
  const cards = [...active.values()].map((a) => a.setup);
  // The card whose turn it is - or, when it has nothing to check (no main
  // sensor with statistics, no days yet), the next one: a tick is not
  // wasted (EM-21).
  for (let k = 0; k < cards.length; k++) {
    const index = (turn + k) % cards.length;
    const chosen = await pickFor(cards[index], cards, now);
    if (!chosen) continue;
    lastTick = now;
    turn = index + 1;
    const { own, shared, days, pick, job, since } = chosen;
    urgent.get(own.balance)?.delete(pick.name);
    const { changed } = await computeDays(shared, [job], since, now);
    // Nothing storable (Home Assistant behind): not this day again at once.
    const name = pick.name;
    const keys = [...(job.balance ? [own.balance] : []), ...job.own.map((o) => o.key)];
    const stored = keys.every((key) => memory.get(key)?.get(name)?.checked === now);
    if (stored) attempted.delete(`${own.balance}|${name}`);
    else attempted.set(`${own.balance}|${name}`, now);
    if (changed.size > 0) {
      const i = days.findIndex((d) => d.name === name);
      const set = urgent.get(own.balance) ?? new Set<string>();
      for (const n of [days[i - 1], days[i + 1]]) if (n) set.add(n.name);
      urgent.set(own.balance, set);
    }
    return name;
  }
  return undefined;
}

/** What a card would check at this tick - nothing without days to check (EM-21). */
async function pickFor(own: Setup, cards: Setup[], now: number) {
  const consumers = pageConsumers(own, cards);
  const ids = [...new Set([...own.ids, ...consumers])];
  // Read with every card's consumers, but with this card's signs: another
  // card may turn one of its main sensors, a consumer has no sign to turn.
  const shared: Setup = {
    ...own,
    consumers,
    ids,
    rows: (response) => own.rows(response, ids, own.inverted),
  };
  const span = cacheSpan(now, own.tz, own.long);
  const horizon = horizonOf(now, own.tz);
  const since = { ...(await sinceOf(own, horizon, now)) };
  if (!knowsMain(own, since)) return undefined;
  for (const card of cards) {
    if (card !== own) Object.assign(since, { ...(await sinceOf(card, horizon, now)), ...since });
  }
  const card = Math.max(span.from, youngest(own, since, span.from));
  const { days } = plan(
    firstOwn(own, since, span.from, card),
    now,
    own.tz,
    Math.floor(now / HOUR) * HOUR - HOUR,
  );
  if (!memory.get(own.balance) || days.length === 0) return undefined;
  // What is remembered per day holds the current days only (a long-running page).
  const current = new Set(days.map((d) => d.name));
  const prefix = `${own.balance}|`;
  for (const key of attempted.keys()) {
    if (key.startsWith(prefix) && !current.has(key.slice(prefix.length))) attempted.delete(key);
  }
  const first = urgent.get(own.balance);
  for (const name of first ?? []) if (!current.has(name)) first?.delete(name);
  const jobs = new Map(
    jobsFor(shared, days, since, card, span.from, { all: true, early: true }).map((j) => [
      j.day.name,
      j,
    ]),
  );
  const checkedOf = (d: CacheDay) => {
    const job = jobs.get(d.name);
    let checked = Number.POSITIVE_INFINITY;
    let filled = false;
    let stable = Number.POSITIVE_INFINITY;
    const keys = [...(job?.balance ? [own.balance] : []), ...(job?.own.map((o) => o.key) ?? [])];
    for (const key of keys) {
      const e = memory.get(key)?.get(d.name);
      checked = Math.min(checked, e?.checked ?? 0);
      filled ||= e?.filled === true;
      stable = Math.min(stable, e?.stable ?? 0);
    }
    const tried = attempted.get(`${own.balance}|${d.name}`) ?? 0;
    return {
      checked: Math.max(checked === Number.POSITIVE_INFINITY ? 0 : checked, tried),
      filled,
      stable: stable === Number.POSITIVE_INFINITY ? 0 : stable,
    };
  };
  const recent = new Set(days.slice(-7).map((d) => d.name));
  const due = (d: CacheDay) => now - checkedOf(d).checked >= CACHE_TIMES.recheckMs;
  // A filled day found unchanged waits 1, 2, 4, then 8 days - one filled for
  // good (a device unplugged for months) does not take every tick (EM-21).
  const filledDue = (d: CacheDay) => {
    const c = checkedOf(d);
    return c.filled && now - c.checked >= CACHE_TIMES.recheckMs * 2 ** Math.min(c.stable, 3);
  };
  const oldest = () => [...days].sort((a, b) => checkedOf(a).checked - checkedOf(b).checked)[0];
  // A changed day's neighbours; every second tick the day checked longest
  // ago, so every day is reached; otherwise the last 7 days (newest first),
  // then days with filled time, then the one checked longest ago.
  let pick = days.find((d) => first?.has(d.name));
  const count = ticks.get(own.balance) ?? 0;
  ticks.set(own.balance, count + 1);
  if (!pick && count % 2 === 1) pick = oldest();
  pick ??= [...days].reverse().find((d) => recent.has(d.name) && due(d));
  pick ??= days.find(filledDue);
  pick ??= oldest();
  const job = pick ? jobs.get(pick.name) : undefined;
  if (!pick || !job) return undefined;
  return { own, shared, days, pick, job, since };
}

/**
 * The main sensors and the consumers on their own before the card's start
 * (DF-3): their cached days, and live parts where a day is not whole. Days
 * the background fill has not got yet: with `live` computed now - one
 * request per month, stored where they can be - otherwise none at all, so
 * the card's own figure never waits for them (EM-16).
 */
async function earlyOf(
  setup: Setup,
  q: SpanQuery,
  asked: number,
  cardFrom: number,
  since: Record<string, number>,
  now: number,
  hourlyEnd: number,
  bucketOf: (t: number) => number,
  live: boolean,
  stale?: () => boolean,
): Promise<Early | "pending" | undefined> {
  // A sensor's key, or a consumer's - a main sensor that is a consumer too
  // shows as the main sensor.
  const owns = new Map<string, Own>();
  for (const o of sensorsOf(setup)) if (setup.windowed.includes(o.id)) owns.set(o.id, o);
  for (const o of consumersOf(setup)) if (!owns.has(o.id)) owns.set(o.id, o);
  const starts = new Map<string, number>();
  for (const id of owns.keys()) {
    const t = since[id];
    if (t === undefined) continue;
    const start = Math.max(asked, t);
    if (start < cardFrom) starts.set(id, start);
  }
  if (starts.size === 0) return undefined;
  const ids = [...starts.keys()];
  const dark = setup.dark.filter((id) => starts.has(id));
  const from = Math.min(...starts.values());
  const days = plan(from, now, setup.tz, hourlyEnd).days.filter((d) => d.end <= cardFrom);
  // A series counts on a day from its own start on; before it, nothing to ask.
  const needs = (id: string, d: CacheDay) => (starts.get(id) ?? Number.POSITIVE_INFINITY) < d.end;
  const entry = (id: string, d: CacheDay) =>
    memory.get(owns.get(id)?.key ?? "")?.get(d.name) as EntityEntry | undefined;
  const lackingOf = (d: CacheDay) => ids.filter((id) => needs(id, d) && !entry(id, d));
  if (days.some((d) => lackingOf(d).length > 0)) {
    if (!live) return "pending";
    // Computed now and stored, month by month (EM-20).
    const jobs = days
      .map((d) => ({ day: d, balance: false, own: lackingOf(d).map((id) => owns.get(id) as Own) }))
      .filter((j) => j.own.length > 0);
    await fill(setup, jobs, since, now, 0, stale, hourlyEnd);
  }
  const sum = new EarlySum(bucketOf);
  const part = async (a: number, b: number) => {
    if (a >= b) return;
    const key = `early|${setup.tz}|${setup.base.pvZeroBelowW}|${[...setup.inverted].join(",")}|${ids.join(",")}|${dark.join(",")}|${a}|${b}`;
    sum.addResult(
      await piece(key, b, now, setup.tz, async () => {
        const real = [...new Set(ids.map((id) => realId(setup, id)))];
        const hourly = setup.rows(await setup.ask("hour", a - 2 * DAY, b + DAY + HOUR, real), real);
        const edge = Math.ceil(a / HOUR) * HOUR;
        const fiveMin = edge > a ? setup.rows(await setup.ask("5minute", a, edge, real), real) : {};
        return sensorPass({ ...q, hourly, fiveMin }, a, b, ids, dark, bucketOf);
      }),
    );
  };
  if (days.length === 0) {
    await part(from, cardFrom);
    return sum.result(asked, cardFrom, since);
  }
  await part(from, days[0].start);
  // What could not be stored (no rows around it): for this answer only, one
  // request per month (EM-20).
  const rest = new Map<number, CacheDay[]>();
  for (const d of days) {
    if (lackingOf(d).length === 0) continue;
    const m = bucketStart(d.start + 12 * HOUR, "month", setup.tz);
    rest.set(m, [...(rest.get(m) ?? []), d]);
  }
  const transient = new Map<string, Record<string, Tally | null>>();
  for (const list of rest.values()) {
    const lack = [...new Set(list.flatMap(lackingOf))];
    const real = [...new Set(lack.map((id) => realId(setup, id)))];
    const first = list[0];
    const last = list[list.length - 1];
    const rows = setup.rows(
      await setup.ask("hour", first.start - 2 * DAY, last.end + DAY + HOUR, real),
      real,
    );
    for (const d of list) {
      const missing = lackingOf(d);
      transient.set(
        d.name,
        entityDays(
          { ...q, hourly: rows },
          d,
          missing,
          dark.filter((id) => missing.includes(id)),
        ),
      );
    }
  }
  for (const d of days) {
    const once = transient.get(d.name);
    for (const id of ids) {
      if (!needs(id, d)) continue;
      sum.addDay(id, d.start, once && id in once ? once[id] : entry(id, d)?.value);
    }
  }
  await part(days[days.length - 1].end, cardFrom);
  return sum.result(asked, cardFrom, since);
}

/**
 * Old pieces of a long period - the head before the first cache day, the
 * values before the card's start - do not change within a day: asked once,
 * kept for the day (EM-20). Gone with the reset button and with a moved
 * statistics start.
 */
const pieces = new Map<string, unknown>();

async function piece<T>(
  key: string,
  end: number,
  now: number,
  tz: string,
  make: () => Promise<T>,
): Promise<T> {
  // Only what Home Assistant has long finished writing.
  if (end > now - 3 * DAY) return make();
  const id = `${dayName(now, tz)}|${key}`;
  if (pieces.has(id)) return pieces.get(id) as T;
  const value = await make();
  if (pieces.size > 50) pieces.clear();
  pieces.set(id, value);
  return value;
}

/** Hours of [from, to), kept for the day - the old part of a live part (EM-20). */
const olderRows = new Map<string, Record<string, StatRow[]>>();

async function oldRows(
  setup: Setup,
  from: number,
  to: number,
  now: number,
): Promise<Record<string, StatRow[]>> {
  const key = `${dayName(now, setup.tz)}|${setup.ids.join(",")}|${[...setup.inverted].join(",")}|${from}|${to}`;
  const known = olderRows.get(key);
  if (known) return known;
  const rows = setup.rows(await setup.ask("hour", from, to));
  if (olderRows.size > 10) olderRows.clear();
  olderRows.set(key, rows);
  return rows;
}

/** Older rows and the tail's, per series, in order. */
function joinRows(
  older: Record<string, StatRow[]>,
  tail: Record<string, StatRow[]>,
): Record<string, StatRow[]> {
  const out: Record<string, StatRow[]> = {};
  for (const id of new Set([...Object.keys(older), ...Object.keys(tail)])) {
    const late = tail[id] ?? [];
    const edge = late[0]?.start ?? Number.POSITIVE_INFINITY;
    out[id] = [...(older[id] ?? []).filter((r) => r.start < edge), ...late];
  }
  return out;
}

/** Where the latest of the rows ends; undefined without any. */
function lastEnd(rows: Record<string, StatRow[]>, step: number): number | undefined {
  let end: number | undefined;
  for (const list of Object.values(rows)) {
    for (const r of list) if (end === undefined || r.start + step > end) end = r.start + step;
  }
  return end;
}

/**
 * How far the statistics went, as the stored days tell: the latest stored day
 * of the card's balance from `from` on, plus its day after (EM-19).
 */
function storedEnd(setup: Setup, from: number): number | undefined {
  let end: number | undefined;
  for (const entry of memory.get(setup.balance)?.values() ?? []) {
    if (entry.kind !== "balance" || entry.to <= from) continue;
    if (end === undefined || entry.to + DAY > end) end = entry.to + DAY;
  }
  return end;
}

/**
 * The statistics starts with those of series the page's check did not know
 * yet - a sensor that began after it - taken from their first live row
 * (EM-9). The same object when nothing is new.
 */
function withLiveStarts(
  setup: Setup,
  since: Record<string, number>,
  hourly: Record<string, StatRow[]>,
  fiveMin: Record<string, StatRow[]>,
): Record<string, number> {
  let out = since;
  const series = [...setup.mains, ...setup.sources, ...setup.consumers];
  for (const id of series) {
    if (since[id] !== undefined) continue;
    let first: number | undefined;
    for (const r of [...(hourly[id] ?? []), ...(fiveMin[id] ?? [])]) {
      if (first === undefined || r.start < first) first = r.start;
    }
    if (first === undefined) continue;
    if (out === since) out = { ...since };
    out[id] = first;
  }
  return out;
}

/**
 * Year or 365 days: cache days plus the live parts, added up to the result
 * one piece would give (EM-18). Fills what is missing first.
 */
export async function fetchLong(
  setup: Setup,
  period: EnergyPeriod,
  now: number,
  firstWeekday: number,
  pauseMs?: number,
  stale?: () => boolean,
  /** For the detail window: the values before a late start, computed now if need be (DF-3). */
  early = false,
): Promise<EnergyResult> {
  const tz = setup.tz;
  const asked = periodStart(period, now, tz, firstWeekday);
  // Meanwhile replaced by a newer configuration (typing in the editor): skip.
  if (stale?.()) throw new Error("EnerLens: stale long period request");
  // Only what the card's own figure needs (EM-16).
  await prepare(setup, now, pauseMs, true, stale, true);
  const span = cacheSpan(now, tz, setup.long);
  let since = await sinceOf(setup, horizonOf(now, tz), now);
  let from = Math.max(asked, youngest(setup, since, asked));
  // The live end first: it tells how far the statistics are written.
  const hourStart = Math.floor(now / HOUR) * HOUR;
  const yesterday = bucketStart(bucketStart(now, "day", tz) - 1, "day", tz);
  const tailFrom = Math.min(yesterday - 2 * DAY, Math.max(from, yesterday) - 2 * DAY);
  const hourly = setup.rows(await setup.ask("hour", tailFrom));
  const fiveMin = setup.rows(await setup.ask("5minute", hourStart - DAY));
  // A sensor that began after the page's check: its own first row (EM-9).
  const known = withLiveStarts(setup, since, hourly, fiveMin);
  if (known !== since) {
    since = known;
    from = Math.max(asked, youngest(setup, since, asked));
  }
  const ends = lastEnd(hourly, HOUR);
  // Every sensor silent at the end (Home Assistant down for days, a broken
  // integration): the days stored say how far the statistics went - each
  // went in only with its day after written (EM-19). Never the period's
  // start: that would ask for the whole year and show nothing.
  let hourlyEnd = ends ?? storedEnd(setup, from) ?? from;
  const dataEnd = Math.max(hourlyEnd, lastEnd(fiveMin, FIVE_MIN) ?? hourlyEnd);
  // Without any main sensor's statistics no day is kept: one live part.
  const { days, liveFrom } = knowsMain(setup, since)
    ? plan(from, now, tz, hourlyEnd)
    : { days: [] as CacheDay[], liveFrom: from };
  // Anything the background fill did not get yet (EM-16: shown only when whole).
  await fill(
    setup,
    jobsFor(setup, days, since, from, span.from),
    since,
    now,
    pauseMs,
    stale,
    hourlyEnd,
  );
  const q: SpanQuery = {
    ...setup.base,
    hourly,
    fiveMin,
    since,
    neighbourTo: now,
    dataEnd,
    hourlyEnd,
  };
  const bucketOf = (t: number) => bucketStart(t, "month", tz);
  const parts: Part[] = [];
  const firstDay = days[0];
  // A head before the first cache day: the part-day of 365 days, a late
  // start, the half hour of a zone off the full hour (EM-18).
  if (firstDay && from < firstDay.start) {
    const key = `head|${setup.balance}|${setup.ids.join(",")}|${setup.consumers.join(",")}|${from}|${firstDay.start}`;
    parts.push(
      await piece(key, firstDay.start, now, tz, async () => {
        const head = setup.rows(
          await setup.ask("hour", from - 2 * DAY, firstDay.start + DAY + HOUR),
        );
        const headEnd = Math.ceil(from / HOUR) * HOUR;
        const early = headEnd > from ? setup.rows(await setup.ask("5minute", from, headEnd)) : {};
        return livePart(
          { ...q, hourly: head, fiveMin: early },
          from,
          firstDay.start,
          setup.consumers,
          bucketOf,
        );
      }),
    );
  }
  // What could not be stored (no rows around it at all): for this answer
  // only, one request per month (EM-20).
  const missingDays = days.filter((d) => !memory.get(setup.balance)?.has(d.name));
  const once = new Map<string, Part>();
  const byMonth = new Map<number, CacheDay[]>();
  for (const d of missingDays) {
    const m = bucketStart(d.start + 12 * HOUR, "month", tz);
    byMonth.set(m, [...(byMonth.get(m) ?? []), d]);
  }
  for (const list of byMonth.values()) {
    const first = list[0];
    const last = list[list.length - 1];
    const rows = setup.rows(await setup.ask("hour", first.start - 2 * DAY, last.end + DAY + HOUR));
    const own = { ...q, hourly: rows };
    for (const d of list) {
      const b = balanceDay(own, d);
      once.set(d.name, {
        from: b.from,
        to: b.to,
        main: b.main,
        sources: b.sources,
        flows: b.flows,
        consumers: entityDays(own, d, setup.consumers),
        dataEnd: d.end,
      });
    }
  }
  for (const d of days) {
    const computed = once.get(d.name);
    if (computed) {
      parts.push(computed);
      continue;
    }
    const b = memory.get(setup.balance)?.get(d.name) as BalanceEntry;
    const consumers: Record<string, Tally | null> = {};
    for (const id of setup.consumers) {
      const e = memory.get(consumerKeyOf(setup, id))?.get(d.name) as EntityEntry | undefined;
      consumers[id] = e?.value ?? null;
    }
    parts.push({
      from: b.from,
      to: b.to,
      main: b.main,
      sources: b.sources,
      flows: b.flows,
      consumers,
      dataEnd: d.end,
    });
  }
  const liveStart = firstDay ? liveFrom : from;
  if (liveStart < now) {
    let rows = hourly;
    let live = q;
    if (liveStart - 2 * DAY < tailFrom) {
      // No cache day at all (a short year, no main sensor with statistics),
      // or the end silent: one live part from the last stored day on. Its
      // hours before the tail do not change within the day: asked once, the
      // tail as just fetched (EM-20).
      const older = await oldRows(setup, liveStart - 2 * DAY, tailFrom, now);
      rows = joinRows(older, hourly);
      const end = lastEnd(rows, HOUR);
      if (end !== undefined && end > hourlyEnd) {
        hourlyEnd = end;
        live = { ...q, hourlyEnd: end, dataEnd: Math.max(dataEnd, end) };
      }
    }
    parts.push(livePart({ ...live, hourly: rows }, liveStart, now, setup.consumers, bucketOf));
  }
  const result = combine(parts, asked, since, bucketOf);
  if (result.lateStart) {
    const lateBy = youngestRole(setup, since, result.from);
    if (lateBy) result.lateBy = lateBy;
    const before = await earlyOf(
      setup,
      q,
      asked,
      result.from,
      since,
      now,
      hourlyEnd,
      bucketOf,
      early,
      stale,
    );
    if (before === "pending") result.earlyPending = true;
    else if (before) result.early = before;
  }
  return result;
}

export const testing = { memory, metas, attempted, active };
