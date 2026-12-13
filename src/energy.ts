/**
 * Energy per calendar period from Home Assistant's statistics (REQ 2.15).
 *
 * The card integrates the power sensors it already has: an hourly mean times
 * an hour is that hour's energy, exactly. Everything here is pure - fetching
 * and drawing live elsewhere - so the rules for late starts and gaps can be
 * tested on invented rows (EM-4, EM-8 - EM-12).
 */
import { splitFlows } from "./flow";
import type { BatteryTask, EnergyPeriod, Flows } from "./types";

export type { EnergyPeriod } from "./types";

/** The six balance quantities (4.5). Battery roles are absent without a battery. */
export type EnergyRole = "solar" | "import" | "export" | "discharge" | "charge" | "house";

/** One statistics row: start of its interval in ms, mean power in W. */
export interface StatRow {
  start: number;
  mean: number | null;
}

export interface EnergyQuery {
  /** Start of the calendar period (periodStart). */
  from: number;
  /** Now; the result ends at the last statistics row before it. */
  to: number;
  /** Entity per role. Solar or house left out = derived from the balance (A-1). */
  roles: Partial<Record<EnergyRole, string>>;
  consumers: string[];
  /** Hourly rows from a day before `from`, for late starts and gap filling. */
  hourly: Record<string, StatRow[]>;
  /** Five-minute rows of the running hour (and further back while kept). */
  fiveMin: Record<string, StatRow[]>;
  /** A PV gap after a measured value below this counts as dark: zero, not filled (EM-10). */
  pvZeroBelowW: number;
  /**
   * Home Assistant's time zone: the PV dark rule looks back to midnight of the
   * day before (EM-10 (3)). UTC when left out.
   */
  tz?: string;
  /**
   * Up to when the day after may fill a gap (EM-10 (2)). By default the end of
   * the result; a closed period lets the written statistics past its end
   * count (EM-17), as a computation over a longer span would.
   */
  neighbourTo?: number;
  /**
   * Where the statistics end, as known for the whole span - the hours, and
   * the five-minute blocks after them. By default from the rows given.
   */
  dataEnd?: number;
  /** Where the hourly statistics end, likewise; five-minute slots after it. */
  hourlyEnd?: number;
  /**
   * When each entity's statistics begin, as far as known - the first monthly
   * row. A sensor that had a day off before the period is no late start: its
   * missing hours are gaps (EM-9, EM-10). Without it, the window decides.
   */
  since?: Record<string, number>;
  /**
   * Several PV sources (PV-2): the solar role is their sum. Each one is filled
   * on its own - from the day before, or 0 after a dark hour - never from the
   * balance, and a new one shortens nothing (like a consumer, EM-12).
   */
  solarSources?: string[];
  /**
   * PV sources the house sensor does not see (PV-3). A house hour filled from
   * the balance holds them; they are taken out again, so the hour reads as the
   * sensor would - the card adds them to the house afterwards.
   */
  houseExcluded?: string[];
  /** What the battery is for (P-14): the order after the proven exchange. */
  batteryTask?: BatteryTask;
  /**
   * The detail window's bars (DF-3): the start of the bucket - hour or day -
   * a slot belongs to. Without it no bars are collected.
   */
  bucketOf?: (t: number) => number;
  /**
   * Consumers read as a PV sensor on its own: a gap after a dark value is
   * dark, not filled (EM-10 (3)) - a main sensor's own values for the cache
   * and the detail window before the card's start (EM-19, DF-3).
   */
  darkConsumers?: string[];
}

/** One bar of the detail window: a bucket's energy and how much of it was filled in. */
export interface EnergyBar {
  start: number;
  wh: number;
  /** Share of the bucket's counted time that was filled in (EM-10, EM-11). */
  filledShare: number;
  /** The same as times, so that buckets of parts add up (EM-18). */
  filledMs?: number;
  countedMs?: number;
}

export interface SeriesEnergy {
  wh: number;
  /** Share of the counted time that was filled in rather than measured (EM-11). */
  filledShare: number;
  /** Set when a consumer's statistics begin inside the period (EM-12). */
  since?: number;
  /** Filled and counted time behind the share, so that parts add up (EM-18). */
  filledMs?: number;
  countedMs?: number;
}

export interface EnergyResult {
  /** Start actually counted: later than asked when a main sensor starts late (EM-9). */
  from: number;
  to: number;
  /** Where the statistics given end, past `to` for a closed period (EM-17). */
  dataEnd: number;
  lateStart: boolean;
  main: Record<EnergyRole, SeriesEnergy | null>;
  consumers: Record<string, SeriesEnergy | null>;
  /** Per PV source, when the solar role is their sum (PV-2). */
  sources?: Record<string, SeriesEnergy | null>;
  /** Energy per connection in Wh (EM-8). */
  flows: Flows;
  /** Per role, when `bucketOf` was given: the same slots, bucket by bucket (DF-3). */
  bars?: Partial<Record<EnergyRole, EnergyBar[]>>;
  /** Per PV source and per consumer, likewise: they add up to its total (DF-17). */
  entityBars?: Record<string, EnergyBar[]>;
  /** After a late start: the main sensor that set it (EM-9). */
  lateBy?: EnergyRole;
  /** After a late start: each main sensor and consumer on its own before it (DF-3, EM-19). */
  early?: Early;
  /** After a late start: those values are not in the cache yet - the window asks for them (EM-16). */
  earlyPending?: boolean;
}

/** One main sensor on its own before the card's start (DF-3). */
export interface EarlySeries {
  wh: number;
  filledMs: number;
  countedMs: number;
  /** Its statistics begin after the start asked for. */
  since?: number;
  bars: EnergyBar[];
}

/** The main sensors before the card's start, by series (DF-3). */
export interface Early {
  /** The oldest of their starts, at the start asked for at most. */
  from: number;
  /** The card's start. */
  to: number;
  series: Record<string, EarlySeries>;
}

const HOUR = 3_600_000;
const FIVE_MIN = 300_000;
const DAY = 24 * HOUR;
const ROLES: EnergyRole[] = ["solar", "import", "export", "discharge", "charge", "house"];
const SOURCES: ReadonlySet<EnergyRole> = new Set(["solar", "import", "discharge"]);
const ZERO: Readonly<Record<EnergyRole, number>> = {
  solar: 0,
  import: 0,
  export: 0,
  discharge: 0,
  charge: 0,
  house: 0,
};

// ---------------------------------------------------------------------------
// Calendar (EM-1)
// ---------------------------------------------------------------------------

/** One formatter per zone: making one is slow, and the bars ask per slot (DF-3). */
const zoneFormats = new Map<string, Intl.DateTimeFormat>();

/** Offset of `tz` from UTC at instant `t`, in ms. */
function zoneOffset(t: number, tz: string): number {
  let format = zoneFormats.get(tz);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    zoneFormats.set(tz, format);
  }
  const parts = format.formatToParts(t);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const wall = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return wall - Math.floor(t / 1000) * 1000;
}

/** The instant of local midnight at the start of a calendar date in `tz`. */
function localMidnight(year: number, month: number, day: number, tz: string): number {
  const guess = Date.UTC(year, month, day);
  // Twice: the offset at the guess can differ from the one at midnight when
  // the clocks change in between.
  const first = guess - zoneOffset(guess, tz);
  return guess - zoneOffset(first, tz);
}

/** Rolling periods: their length in hours. */
const ROLLING: Partial<Record<EnergyPeriod, number>> = {
  "24h": 24,
  "7d": 7 * 24,
  "30d": 30 * 24,
  "365d": 365 * 24,
};

/** Whether a period rolls with the clock rather than starting on the calendar. */
export function isRolling(period: EnergyPeriod): boolean {
  return ROLLING[period] !== undefined;
}

/** Past calendar periods: the running one of their kind, one step back (EM-17). */
const PAST: Partial<Record<EnergyPeriod, "today" | "week" | "month">> = {
  yesterday: "today",
  last_week: "week",
  last_month: "month",
};

/** Whether a period is over - a whole day, week or month before the running one (EM-17). */
export function isClosed(period: EnergyPeriod): boolean {
  return PAST[period] !== undefined;
}

/**
 * Start of the period that ends now. Calendar periods start at local midnight
 * in Home Assistant's time zone (`firstWeekday`: 0 = Sunday … 6 = Saturday);
 * rolling ones go back their length, up to the next five minutes - exact to
 * what the five-minute statistics hold. Those are kept about ten days, so 30
 * days start on the next full hour: up to an hour short, never made up (EM-1).
 */
export function periodStart(
  period: EnergyPeriod,
  now: number,
  tz: string,
  firstWeekday: number,
): number {
  const kind = PAST[period];
  if (kind) {
    // The running period of its kind, then the one before: it ends where that begins.
    return periodStart(kind, periodStart(kind, now, tz, firstWeekday) - 1, tz, firstWeekday);
  }
  const hours = ROLLING[period];
  if (hours !== undefined) {
    // Five-minute statistics are kept about ten days: longer ones start on the hour.
    const step = period === "30d" || period === "365d" ? HOUR : FIVE_MIN;
    return Math.ceil((now - hours * HOUR) / step) * step;
  }
  const local = new Date(now + zoneOffset(now, tz));
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();
  if (period === "month") return localMidnight(year, month, 1, tz);
  if (period === "year") return localMidnight(year, 0, 1, tz);
  if (period === "week") {
    const back = (local.getUTCDay() - firstWeekday + 7) % 7;
    return localMidnight(year, month, day - back, tz);
  }
  return localMidnight(year, month, day, tz);
}

/** Start of the local hour or day `t` lies in, in Home Assistant's zone (DF-3). */
export function bucketStart(t: number, step: "hour" | "day" | "month", tz: string): number {
  const offset = zoneOffset(t, tz);
  if (step === "hour") return t - ((((t + offset) % HOUR) + HOUR) % HOUR);
  const local = new Date(t + offset);
  if (step === "month") return localMidnight(local.getUTCFullYear(), local.getUTCMonth(), 1, tz);
  return localMidnight(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), tz);
}

/**
 * Where the detail window's time axis ends (DF-3): a calendar period with its
 * last day, the days to come empty; a rolling one now.
 */
export function periodEnd(period: EnergyPeriod, start: number, now: number, tz: string): number {
  if (isRolling(period)) return now;
  const kind = PAST[period] ?? period;
  const local = new Date(start + zoneOffset(start, tz));
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();
  if (kind === "month") return localMidnight(year, month + 1, 1, tz);
  if (kind === "year") return localMidnight(year + 1, 0, 1, tz);
  return localMidnight(year, month, day + (kind === "week" ? 7 : 1), tz);
}

/** 0 normal, 1 muted, 2 amber - by the share of filled time (EM-11). */
export function warnTier(filledShare: number): 0 | 1 | 2 {
  if (filledShare <= 0.02) return 0;
  if (filledShare <= 0.1) return 1;
  return 2;
}

// ---------------------------------------------------------------------------
// Integration
// ---------------------------------------------------------------------------

interface Slot {
  start: number;
  end: number;
  hourly: boolean;
}

type RowIndex = Map<number, number>;

function index(rows: StatRow[] | undefined): RowIndex {
  const map: RowIndex = new Map();
  for (const row of rows ?? []) {
    if (row.mean !== null && Number.isFinite(row.mean)) map.set(row.start, row.mean);
  }
  return map;
}

/**
 * Hours where the hourly statistics reach, five-minute blocks after that up
 * to the last block written (EM-4). A start off the full hour (a time zone
 * like +05:30) is covered by five-minute blocks too.
 */
function slots(from: number, to: number, hourlyEnd: number): Slot[] {
  const out: Slot[] = [];
  let t = from;
  while (t < to) {
    if (t % HOUR === 0 && t + HOUR <= Math.min(to, hourlyEnd)) {
      out.push({ start: t, end: t + HOUR, hourly: true });
      t += HOUR;
    } else {
      const end = Math.min(to, (Math.floor(t / FIVE_MIN) + 1) * FIVE_MIN);
      out.push({ start: t, end, hourly: false });
      t = end;
    }
  }
  return out;
}

class Series {
  readonly hourly: RowIndex;
  readonly fiveMin: RowIndex;
  readonly first: number;
  /** Starts of the measured rows, ascending - for the dark rule (EM-10 (3)). */
  private readonly hourStarts: number[];
  private readonly fiveStarts: number[];

  constructor(hourly: StatRow[] | undefined, fiveMin: StatRow[] | undefined, since?: number) {
    this.hourly = index(hourly);
    this.fiveMin = index(fiveMin);
    this.hourStarts = [...this.hourly.keys()].sort((a, b) => a - b);
    this.fiveStarts = [...this.fiveMin.keys()].sort((a, b) => a - b);
    this.first = Math.min(
      ...this.hourly.keys(),
      ...this.fiveMin.keys(),
      since ?? Number.POSITIVE_INFINITY,
    );
  }

  get exists(): boolean {
    return Number.isFinite(this.first);
  }

  /** The measured mean of a slot. A five-minute slot without its own row
   *  takes the mean of its hour, which counts as filled. */
  at(slot: Slot): { w: number; filled: boolean } | undefined {
    if (slot.hourly) {
      const w = this.hourly.get(slot.start);
      return w === undefined ? undefined : { w, filled: false };
    }
    const w = this.fiveMin.get(slot.start);
    if (w !== undefined) return { w, filled: false };
    const hour = this.hourly.get(Math.floor(slot.start / HOUR) * HOUR);
    return hour === undefined ? undefined : { w: hour, filled: true };
  }

  /**
   * The last measured mean that ended by the start of a slot, no older than
   * `since` (EM-10 (3)). An hourly slot looks at hourly rows only, so the
   * answer never depends on which five-minute rows were fetched; a
   * five-minute slot takes the row that ended last, five minutes on a tie.
   */
  lastMeasured(slot: Slot, since: number): number | undefined {
    const hour = lastBefore(this.hourStarts, slot.start - HOUR, since);
    if (slot.hourly) return hour === undefined ? undefined : this.hourly.get(hour);
    const five = lastBefore(this.fiveStarts, slot.start - FIVE_MIN, since);
    if (five !== undefined && (hour === undefined || five + FIVE_MIN >= hour + HOUR)) {
      return this.fiveMin.get(five);
    }
    return hour === undefined ? undefined : this.hourly.get(hour);
  }

  /**
   * Whether the same slot a day earlier - else a day later, within `to` -
   * was dark too or had no row either: a night, not a gap (EM-10 (3)).
   */
  darkNeighbour(slot: Slot, to: number, below: number): boolean {
    const map = slot.hourly ? this.hourly : this.fiveMin;
    const before = map.get(slot.start - DAY);
    if (before !== undefined) return before < below;
    if (slot.start + DAY >= to) return true;
    const after = map.get(slot.start + DAY);
    return after === undefined || after < below;
  }

  /** Same slot a day earlier, else a day later, else zero (EM-10 (2)). */
  neighbour(slot: Slot, to: number): number {
    const map = slot.hourly ? this.hourly : this.fiveMin;
    // A five-minute slot whose neighbours were not fetched (the head of 7
    // days) takes the mean of the neighbouring days' hour.
    const hourOf = (t: number) => this.hourly.get(Math.floor(t / HOUR) * HOUR);
    const before =
      map.get(slot.start - DAY) ?? (slot.hourly ? undefined : hourOf(slot.start - DAY));
    if (before !== undefined) return before;
    if (slot.start + DAY >= to) return 0;
    const after = map.get(slot.start + DAY) ?? (slot.hourly ? undefined : hourOf(slot.start + DAY));
    return after ?? 0;
  }
}

/** The largest start in `starts` (ascending) that is at most `latest` and at least `earliest`. */
function lastBefore(starts: number[], latest: number, earliest: number): number | undefined {
  let lo = 0;
  let hi = starts.length - 1;
  let found: number | undefined;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= latest) {
      found = starts[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found !== undefined && found >= earliest ? found : undefined;
}

/** Midnight of the day before the local day `t` lies in: how far the dark rule looks back. */
function lookbackStart(t: number, tz: string): number {
  return bucketStart(bucketStart(t, "day", tz) - 1, "day", tz);
}

/** The role missing from the balance: sources = sinks (A-1). Unclamped - see the caller. */
function fromBalance(role: EnergyRole, values: Record<EnergyRole, number>): number {
  let sources = 0;
  let sinks = 0;
  for (const r of ROLES) {
    if (r === role) continue;
    if (SOURCES.has(r)) sources += values[r];
    else sinks += values[r];
  }
  return SOURCES.has(role) ? sinks - sources : sources - sinks;
}

/** Energy, filled and counted time per bucket of one series (DF-3). */
class Buckets {
  private readonly own = new Map<number, { wh: number; filled: number; ms: number }>();

  add(key: number, wh: number, ms: number, filled: boolean): void {
    const b = this.own.get(key) ?? { wh: 0, filled: 0, ms: 0 };
    b.wh += wh;
    b.ms += ms;
    if (filled) b.filled += ms;
    this.own.set(key, b);
  }

  bars(): EnergyBar[] {
    return [...this.own.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([start, b]) => ({
        start,
        wh: b.wh,
        filledShare: b.ms > 0 ? b.filled / b.ms : 0,
        filledMs: b.filled,
        countedMs: b.ms,
      }));
  }
}

export function integrateEnergy(q: EnergyQuery): EnergyResult {
  const series = new Map<string, Series>();
  const get = (id: string): Series => {
    let s = series.get(id);
    if (!s) {
      s = new Series(q.hourly[id], q.fiveMin[id], q.since?.[id]);
      series.set(id, s);
    }
    return s;
  };

  const measured = ROLES.filter((r) => q.roles[r] !== undefined);
  // Solar or house without a sensor comes from the balance (A-1).
  const derived = (["solar", "house"] as EnergyRole[]).find((r) => q.roles[r] === undefined);
  // Several sources: the solar role is theirs, it exists while one of them
  // does, and begins with the oldest - a new one shortens nothing (PV-2).
  const parts = q.solarSources?.length
    ? q.solarSources.map((id) => ({ id, s: get(id) }))
    : undefined;
  const existing = parts?.filter((p) => p.s.exists) ?? [];
  const exists = (role: EnergyRole) =>
    role === "solar" && parts ? existing.length > 0 : get(q.roles[role] as string).exists;
  const first = (role: EnergyRole) =>
    role === "solar" && parts
      ? Math.min(...existing.map((p) => p.s.first))
      : get(q.roles[role] as string).first;
  const withData = measured.filter(exists);
  const complete = withData.length === measured.length;

  // The statistics end where the last row ends; later time is not written yet.
  let dataEnd = Number.NEGATIVE_INFINITY;
  let hourlyEnd = Number.NEGATIVE_INFINITY;
  const mainSeries = measured.flatMap((r) =>
    r === "solar" && parts ? parts.map((p) => p.s) : [get(q.roles[r] as string)],
  );
  for (const s of [...mainSeries, ...q.consumers.map(get)]) {
    for (const start of s.hourly.keys()) hourlyEnd = Math.max(hourlyEnd, start + HOUR);
    for (const start of s.fiveMin.keys()) dataEnd = Math.max(dataEnd, start + FIVE_MIN);
  }
  if (q.hourlyEnd !== undefined) hourlyEnd = q.hourlyEnd;
  dataEnd = Math.max(dataEnd, hourlyEnd);
  if (q.dataEnd !== undefined) dataEnd = q.dataEnd;
  const to = Math.max(q.from, Math.min(q.to, dataEnd));
  // The day after may fill a gap as far as the statistics are written (EM-10 (2)).
  const neighbourTo =
    q.neighbourTo === undefined ? to : Math.max(to, Math.min(q.neighbourTo, dataEnd));
  const tz = q.tz ?? "UTC";
  // Per slot start: midnight of the day before (EM-10 (3)); one lookup per
  // quarter hour - zones are off the full hour by quarters at most.
  const lookbacks = new Map<number, number>();
  const lookback = (t: number): number => {
    const day = Math.floor(t / (HOUR / 4));
    let at = lookbacks.get(day);
    if (at === undefined) {
      at = lookbackStart(t, tz);
      lookbacks.set(day, at);
    }
    return at;
  };
  // Dark: the last value measured since midnight of the day before was below
  // the threshold - or it was the sunset's, and this time of day had no
  // light (or no row) the day before as well. Nothing measured since then:
  // a gap, counted as filled (EM-10 (3)).
  const dark = (s: Series, slot: Slot): boolean => {
    const last = s.lastMeasured(slot, lookback(slot.start));
    if (last === undefined) return false;
    return last < q.pvZeroBelowW || s.darkNeighbour(slot, neighbourTo, q.pvZeroBelowW);
  };

  // The youngest main sensor sets the start, so the balance holds (EM-9).
  const youngest = Math.max(q.from, ...withData.map(first));
  const from = Math.min(youngest, to);
  const span = to - from;
  const list = slots(from, to, hourlyEnd);

  const wh: Record<EnergyRole, number> = { ...ZERO };
  const filledMs: Record<EnergyRole, number> = { ...ZERO };
  // Per role and bucket: energy, filled and counted time (DF-3).
  const buckets = new Map<EnergyRole, Buckets>();
  // Likewise per PV source (DF-17).
  const sourceBuckets = new Map<string, Buckets>();
  const flows: Flows = {};
  // Per source: energy, filled and counted time (PV-2).
  const part = new Map(existing.map((p) => [p.id, { wh: 0, filledMs: 0, counted: 0 }]));

  for (const slot of list) {
    const hours = (slot.end - slot.start) / HOUR;
    const values: Record<EnergyRole, number> = { ...ZERO };
    const filled = new Set<EnergyRole>();
    const missing: EnergyRole[] = [];
    // This slot's PV past the house meter, for a house filled from the balance.
    let pastMeter = 0;

    for (const role of withData) {
      if (role === "solar" && parts) {
        // The sum of the sources, each filled on its own; never "missing",
        // so never taken from the balance.
        let sum = 0;
        for (const { id, s } of existing) {
          if (slot.start < s.first) continue;
          const own = part.get(id) as { wh: number; filledMs: number; counted: number };
          const hit = s.at(slot);
          let w: number;
          let wasFilled = false;
          if (hit) {
            w = hit.w;
            wasFilled = hit.filled;
          } else if (dark(s, slot)) {
            // Off for the night: dark, not missing (EM-10 (3)).
            w = 0;
          } else {
            w = s.neighbour(slot, neighbourTo);
            wasFilled = true;
          }
          if (q.houseExcluded?.includes(id)) pastMeter += w;
          own.wh += w * hours;
          own.counted += slot.end - slot.start;
          if (q.bucketOf) {
            const b = sourceBuckets.get(id) ?? new Buckets();
            sourceBuckets.set(id, b);
            b.add(q.bucketOf(slot.start), w * hours, slot.end - slot.start, wasFilled);
          }
          if (wasFilled) {
            own.filledMs += slot.end - slot.start;
            filled.add("solar");
          }
          sum += w;
        }
        values.solar = sum;
        continue;
      }
      const s = get(q.roles[role] as string);
      const hit = s.at(slot);
      if (hit) {
        values[role] = hit.w;
        if (hit.filled) filled.add(role);
      } else if (role === "solar" && dark(s, slot)) {
        // Inverters that switch off at night leave no rows: dark, not missing.
        // Only after a dark value that was measured - an unknown one is a gap.
        values.solar = 0;
      } else {
        missing.push(role);
      }
    }

    if (missing.length === 1 && !derived && complete) {
      const role = missing[0];
      if (role === "house") {
        // As the sensor would read it: what the house can use, never below
        // zero, without the PV past its meter - below zero where that PV
        // outran the house, like a measured hour; either sign, no jump (PV-3).
        values.house = Math.max(0, fromBalance(role, values)) - pastMeter;
      } else {
        // The balance takes the house as it really is, the PV past the
        // sensor included, as the node and the flows do (PV-3, REQ 4.5).
        values[role] = Math.max(
          0,
          fromBalance(role, { ...values, house: values.house + pastMeter }),
        );
      }
      filled.add(role);
    } else {
      for (const role of missing) {
        values[role] = get(q.roles[role] as string).neighbour(slot, neighbourTo);
        filled.add(role);
      }
    }

    // The derived quantity adds up unclamped, as the card derives it from the
    // period's totals and clamps once (A-2, ENT-4) - node and ring then agree.
    // The flows take the hour as it was, never below zero.
    let derivedRaw = 0;
    if (derived) {
      derivedRaw = fromBalance(derived, values);
      values[derived] = Math.max(0, derivedRaw);
      if (filled.size > 0) filled.add(derived);
    }

    for (const role of ROLES) {
      const add = (role === derived ? derivedRaw : values[role]) * hours;
      wh[role] += add;
      if (filled.has(role)) filledMs[role] += slot.end - slot.start;
      if (q.bucketOf) {
        const own = buckets.get(role) ?? new Buckets();
        buckets.set(role, own);
        own.add(q.bucketOf(slot.start), add, slot.end - slot.start, filled.has(role));
      }
    }

    if (complete) {
      // The means of a block (REQ 4.5). The house takes the PV behind its
      // meter, as the node shows it (PV-3); a derived house holds every
      // source already.
      const split = splitFlows(
        values.solar,
        values.import,
        values.export,
        values.discharge,
        values.charge,
        derived === "house" ? values.house : values.house + pastMeter,
        { block: true, task: q.batteryTask },
      );
      for (const [id, w] of Object.entries(split) as [keyof Flows, number][]) {
        flows[id] = (flows[id] ?? 0) + w * hours;
      }
    }
  }

  const main = {} as Record<EnergyRole, SeriesEnergy | null>;
  for (const role of ROLES) {
    const has = role === derived ? complete : withData.includes(role);
    main[role] = has
      ? {
          wh: wh[role],
          filledShare: span > 0 ? filledMs[role] / span : 0,
          filledMs: filledMs[role],
          countedMs: span,
        }
      : null;
  }

  const consumers: Record<string, SeriesEnergy | null> = {};
  const consumerBuckets = new Map<string, Buckets>();
  const bucketOf = q.bucketOf;
  for (const id of q.consumers) {
    const own = bucketOf ? { buckets: new Buckets(), of: bucketOf } : undefined;
    const s = get(id);
    const isDark = q.darkConsumers?.includes(id) ? (slot: Slot) => dark(s, slot) : undefined;
    consumers[id] = consumerEnergy(s, list, from, neighbourTo, q.to, own, isDark);
    if (own && consumers[id]) consumerBuckets.set(id, own.buckets);
  }

  const sources = parts
    ? Object.fromEntries(
        parts.map(({ id, s }) => {
          const own = part.get(id);
          // Statistics that begin only after the period: no value (EM-17).
          if (!own || s.first >= q.to) return [id, null];
          const result: SeriesEnergy = {
            wh: own.wh,
            filledShare: own.counted > 0 ? own.filledMs / own.counted : 0,
            filledMs: own.filledMs,
            countedMs: own.counted,
          };
          if (s.first > from) result.since = s.first;
          return [id, result];
        }),
      )
    : undefined;

  let bars: EnergyResult["bars"];
  let entityBars: EnergyResult["entityBars"];
  if (q.bucketOf) {
    bars = {};
    for (const role of ROLES) {
      if (!main[role]) continue;
      bars[role] = buckets.get(role)?.bars() ?? [];
    }
    entityBars = {};
    for (const [id, own] of [...sourceBuckets, ...consumerBuckets]) entityBars[id] = own.bars();
  }

  // The main sensor that began last; the first in the order of the roles
  // when several began at once (EM-9).
  const lateBy = from > q.from ? withData.find((r) => first(r) === from) : undefined;
  return {
    from,
    to,
    dataEnd,
    lateStart: from > q.from,
    ...(lateBy ? { lateBy } : {}),
    main,
    consumers,
    sources,
    flows,
    bars,
    entityBars,
  };
}

/** A consumer counts from its own start and never shortens the period (EM-12). */
function consumerEnergy(
  s: Series,
  list: Slot[],
  from: number,
  /** Up to when the day after may fill a gap (EM-10 (2)). */
  neighbourTo: number,
  /** The end asked for: statistics that begin there or later mean no value (EM-17). */
  askedTo: number,
  /** The detail window's buckets, when asked for (DF-17). */
  into?: { buckets: Buckets; of: (t: number) => number },
  /** A PV sensor read on its own: a gap after a dark value is dark (EM-10 (3)). */
  isDark?: (slot: Slot) => boolean,
): SeriesEnergy | null {
  // Without statistics, or with statistics only after the period (EM-17).
  if (!s.exists || s.first >= askedTo) return null;
  let wh = 0;
  let filledMs = 0;
  let counted = 0;
  for (const slot of list) {
    if (slot.start < s.first) continue;
    const hit = s.at(slot);
    const off = !hit && isDark?.(slot) === true;
    const w = hit ? hit.w : off ? 0 : s.neighbour(slot, neighbourTo);
    const wasFilled = hit ? hit.filled : !off;
    if (wasFilled) filledMs += slot.end - slot.start;
    wh += (w * (slot.end - slot.start)) / HOUR;
    counted += slot.end - slot.start;
    into?.buckets.add(
      into.of(slot.start),
      (w * (slot.end - slot.start)) / HOUR,
      slot.end - slot.start,
      wasFilled,
    );
  }
  const result: SeriesEnergy = {
    wh,
    filledShare: counted > 0 ? filledMs / counted : 0,
    filledMs,
    countedMs: counted,
  };
  if (s.first > from) result.since = s.first;
  return result;
}
