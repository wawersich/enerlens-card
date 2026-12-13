/**
 * A long period as the sum of its days (REQ EM-18, EM-19). Pure: the day
 * cache stores what `balanceDay` and `entityDays` return, and `combine` adds
 * stored days and live parts up to the result a computation over the whole
 * period in one piece would give - the same `integrateEnergy`, fed with the
 * values that hold for the whole span (statistics start, data end, the day
 * after), never with what a day's own rows suggest.
 */
import {
  type Early,
  type EarlySeries,
  type EnergyBar,
  type EnergyQuery,
  type EnergyResult,
  type EnergyRole,
  type SeriesEnergy,
  bucketStart,
  integrateEnergy,
} from "./energy";
import type { Flows } from "./types";

const HOUR = 3_600_000;
const ROLES: EnergyRole[] = ["solar", "import", "export", "discharge", "charge", "house"];

/** Energy, filled and counted time of one series over a span. */
export interface Tally {
  wh: number;
  filledMs: number;
  countedMs: number;
  /** Statistics begin inside the span (EM-12). */
  since?: number;
}

/** What one part of a period holds - a cached day, or a part computed live. */
export interface Part {
  from: number;
  to: number;
  /** Null: the role has no value (no statistics, or not all main sensors yet). */
  main: Partial<Record<EnergyRole, Tally | null>>;
  /** Per PV source, when the solar role is their sum (PV-2). */
  sources?: Record<string, Tally | null>;
  flows: Flows;
  /** Per consumer: null without statistics in the part. */
  consumers: Record<string, Tally | null>;
  /** Bars, when the part is longer than a bucket - a live part (DF-3). */
  bars?: Partial<Record<EnergyRole, EnergyBar[]>>;
  entityBars?: Record<string, EnergyBar[]>;
  /** Where the statistics end, as far as this part saw them. */
  dataEnd: number;
}

/**
 * Where a cache day begins: the first full UTC hour at or after local
 * midnight - in zones off the full hour the half hour before belongs to the
 * day before, the way the hourly statistics are cut (EM-18).
 */
export function dayEdge(localMidnight: number): number {
  return Math.ceil(localMidnight / HOUR) * HOUR;
}

/** One date format per zone: building one costs far more than using it (EM-20). */
const dayFormats = new Map<string, Intl.DateTimeFormat>();

/** The local date `t` lies in, as YYYY-MM-DD - the cache's name for a day. */
export function dayName(t: number, tz: string): string {
  let format = dayFormats.get(tz);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dayFormats.set(tz, format);
  }
  const parts = format.formatToParts(t);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** One cache day: its name and its span on the hourly grid. */
export interface CacheDay {
  name: string;
  start: number;
  end: number;
}

/** Per start and zone: the last list of days, valid for `to` in [lastEnd, nextEnd). */
const dayLists = new Map<string, { days: CacheDay[]; lastEnd: number; nextEnd: number }>();

/**
 * The cache days that lie wholly inside [from, to), oldest first. A day's
 * span runs from its edge to the next day's edge (23 or 25 hours on the days
 * the clocks change).
 */
export function cacheDays(from: number, to: number, tz: string): CacheDay[] {
  // The same list until the next day ends: every check asks for it (EM-20).
  const key = `${from}|${tz}`;
  const known = dayLists.get(key);
  if (known && to >= known.lastEnd && to < known.nextEnd) return known.days.slice();
  const { days, nextEnd } = computeDays(from, to, tz);
  if (dayLists.size > 50) dayLists.clear();
  dayLists.set(key, { days, lastEnd: days.at(-1)?.end ?? from, nextEnd });
  return days.slice();
}

/** The days, and where the first one that did not fit ends. */
function computeDays(from: number, to: number, tz: string): { days: CacheDay[]; nextEnd: number } {
  const days: CacheDay[] = [];
  let midnight = bucketStart(from, "day", tz);
  if (dayEdge(midnight) < from) midnight = bucketStart(midnight + 26 * HOUR, "day", tz);
  for (;;) {
    const next = bucketStart(midnight + 26 * HOUR, "day", tz);
    const start = dayEdge(midnight);
    const end = dayEdge(next);
    if (end > to) return { days, nextEnd: end };
    days.push({ name: dayName(midnight + HOUR * 12, tz), start, end });
    midnight = next;
  }
}

/** The inputs that hold for the whole span, shared by every part. */
export type SpanQuery = Omit<EnergyQuery, "from" | "to" | "bucketOf" | "consumers">;

function tally(s: SeriesEnergy | null | undefined, span: number): Tally | null {
  if (!s) return null;
  const counted = s.countedMs ?? span;
  const out: Tally = {
    wh: s.wh,
    filledMs: s.filledMs ?? s.filledShare * counted,
    countedMs: counted,
  };
  if (s.since !== undefined) out.since = s.since;
  return out;
}

/**
 * The balance of one cache day - the main roles, the PV sources and the
 * flows - computed with the values of the whole span.
 */
export function balanceDay(q: SpanQuery, day: { start: number; end: number }) {
  const r = integrateEnergy({ ...q, from: day.start, to: day.end, consumers: [] });
  const span = r.to - r.from;
  const main: Part["main"] = {};
  for (const role of ROLES) {
    if (role in r.main) main[role] = tally(r.main[role], span);
  }
  const sources = r.sources
    ? Object.fromEntries(Object.entries(r.sources).map(([id, s]) => [id, tally(s, span)]))
    : undefined;
  return { from: r.from, to: r.to, main, sources, flows: r.flows };
}

/**
 * Consumers of one cache day, each over the whole day - independent of when
 * the main sensors of the card that computes it begin, as the entry is shared
 * between cards (EM-19).
 */
export function entityDays(
  q: SpanQuery,
  day: { start: number; end: number },
  consumers: string[],
  /** Main PV sensors among them: with the dark rule (EM-10 (3)). */
  dark: string[] = [],
): Record<string, Tally | null> {
  if (consumers.length === 0) return {};
  const r = sensorPass(q, day.start, day.end, consumers, dark);
  return Object.fromEntries(consumers.map((id) => [id, tally(r.consumers[id], r.to - r.from)]));
}

/**
 * Sensors on their own over [from, to), each from its own start and filled
 * only from neighbouring days - PV with the dark rule (EM-10, EM-19): no
 * balance, no other sensor's start (DF-3).
 */
export function sensorPass(
  q: SpanQuery,
  from: number,
  to: number,
  ids: string[],
  dark: string[],
  bucketOf?: (t: number) => number,
): EnergyResult {
  return integrateEnergy({
    ...q,
    roles: {},
    solarSources: undefined,
    houseExcluded: undefined,
    from,
    to,
    consumers: ids,
    darkConsumers: dark,
    bucketOf,
  });
}

/** Sensors on their own, added up part by part (DF-3). */
export class EarlySum {
  private readonly totals = new Map<string, Tally>();
  private readonly bars = new Map<string, Bars>();

  constructor(private readonly bucketOf: (t: number) => number) {}

  /** A cached day: one piece of its bucket. */
  addDay(id: string, dayStart: number, t: Tally | null | undefined): void {
    if (!t) return;
    this.totals.set(id, addTally(this.totals.get(id), t));
    this.barsOf(id).add(this.bucketOf(dayStart), t.wh, t.filledMs, t.countedMs);
  }

  /** A live part with bars of its own. */
  addResult(r: EnergyResult): void {
    for (const [id, s] of Object.entries(r.consumers)) {
      const t = tally(s, r.to - r.from);
      if (!t) continue;
      this.totals.set(id, addTally(this.totals.get(id), t));
      const own = this.barsOf(id);
      for (const bar of r.entityBars?.[id] ?? []) {
        own.add(bar.start, bar.wh, bar.filledMs ?? 0, bar.countedMs ?? 0);
      }
    }
  }

  result(from: number, to: number, since: Record<string, number>): Early {
    const series: Early["series"] = {};
    for (const [id, t] of this.totals) {
      const own: EarlySeries = {
        wh: t.wh,
        filledMs: t.filledMs,
        countedMs: t.countedMs,
        bars: this.bars.get(id)?.bars() ?? [],
      };
      const begins =
        t.since ?? (since[id] !== undefined && since[id] > from ? since[id] : undefined);
      if (begins !== undefined) own.since = begins;
      series[id] = own;
    }
    return { from, to, series };
  }

  private barsOf(id: string): Bars {
    let b = this.bars.get(id);
    if (!b) {
      b = new Bars();
      this.bars.set(id, b);
    }
    return b;
  }
}

/** A live part computed over [from, to) with the values of the whole span. */
export function livePart(
  q: SpanQuery,
  from: number,
  to: number,
  consumers: string[],
  bucketOf?: (t: number) => number,
): Part {
  const r = integrateEnergy({ ...q, from, to, consumers, bucketOf });
  return fromResult(r);
}

/** An `integrateEnergy` result as a part. */
export function fromResult(r: EnergyResult): Part {
  const span = r.to - r.from;
  const main: Part["main"] = {};
  for (const role of ROLES) if (role in r.main) main[role] = tally(r.main[role], span);
  return {
    from: r.from,
    to: r.to,
    main,
    sources: r.sources
      ? Object.fromEntries(Object.entries(r.sources).map(([id, s]) => [id, tally(s, span)]))
      : undefined,
    flows: r.flows,
    consumers: Object.fromEntries(
      Object.entries(r.consumers).map(([id, s]) => [id, tally(s, span)]),
    ),
    bars: r.bars,
    entityBars: r.entityBars,
    dataEnd: r.dataEnd,
  };
}

/** Bars of one bucket under construction: energy, filled and counted time. */
class Bars {
  private readonly own = new Map<number, { wh: number; filled: number; ms: number }>();

  add(key: number, wh: number, filled: number, ms: number): void {
    const b = this.own.get(key) ?? { wh: 0, filled: 0, ms: 0 };
    b.wh += wh;
    b.filled += filled;
    b.ms += ms;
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

function addTally(into: Tally | undefined, t: Tally): Tally {
  if (!into) return { ...t };
  into.wh += t.wh;
  into.filledMs += t.filledMs;
  into.countedMs += t.countedMs;
  if (t.since !== undefined && (into.since === undefined || t.since < into.since)) {
    into.since = t.since;
  }
  return into;
}

/**
 * Adds parts, in order and back to back, up to one result. `from` is the
 * start as asked (before a late start, EM-9); `since` the statistics start of
 * each consumer and source for the whole span. Bars are per bucket of
 * `bucketOf` - a part with bars of its own adds those, a cached day adds
 * itself as one piece of its bucket.
 */
export function combine(
  parts: Part[],
  asked: number,
  since: Record<string, number>,
  bucketOf: (t: number) => number,
): EnergyResult {
  // Parts that do not join - a later one begins after the one before ends,
  // as a main sensor began only there: one piece would count from there
  // only (EM-9), so the earlier ones go.
  let at = 0;
  for (let i = 1; i < parts.length; i++) if (parts[i].from > parts[i - 1].to) at = i;
  const joined = parts.slice(at);
  const from = joined[0]?.from ?? asked;
  const to = joined.at(-1)?.to ?? asked;
  const span = to - from;
  const main = {} as Record<EnergyRole, SeriesEnergy | null>;
  const roleTotals = new Map<EnergyRole, Tally>();
  const roleBars = new Map<EnergyRole, Bars>();
  const entityTotals = new Map<string, Tally>();
  const entityBars = new Map<string, Bars>();
  const flows: Flows = {};
  const consumerIds = new Set<string>();
  const sourceIds = new Set<string>();
  let hasSources = false;

  const barOf = (map: Map<string, Bars>, id: string) => {
    let b = map.get(id);
    if (!b) {
      b = new Bars();
      map.set(id, b);
    }
    return b;
  };
  const addBars = (bars: Bars, part: Part, list: EnergyBar[] | undefined, t: Tally) => {
    if (list) {
      // A live part brings its own bars, bucketed alike.
      for (const bar of list) bars.add(bar.start, bar.wh, bar.filledMs ?? 0, bar.countedMs ?? 0);
    } else bars.add(bucketOf(part.from), t.wh, t.filledMs, t.countedMs);
  };

  for (const part of joined) {
    for (const role of ROLES) {
      const t = part.main[role];
      if (!t) continue;
      roleTotals.set(role, addTally(roleTotals.get(role), t));
      let bars = roleBars.get(role);
      if (!bars) {
        bars = new Bars();
        roleBars.set(role, bars);
      }
      addBars(bars, part, part.bars?.[role], t);
    }
    if (part.sources) {
      hasSources = true;
      for (const [id, t] of Object.entries(part.sources)) {
        sourceIds.add(id);
        if (!t) continue;
        entityTotals.set(id, addTally(entityTotals.get(id), t));
        addBars(barOf(entityBars, id), part, part.entityBars?.[id], t);
      }
    }
    for (const [id, t] of Object.entries(part.consumers)) {
      consumerIds.add(id);
      if (!t) continue;
      entityTotals.set(id, addTally(entityTotals.get(id), t));
      addBars(barOf(entityBars, id), part, part.entityBars?.[id], t);
    }
    for (const [id, w] of Object.entries(part.flows) as [keyof Flows, number][]) {
      flows[id] = (flows[id] ?? 0) + w;
    }
  }

  for (const role of ROLES) {
    const t = roleTotals.get(role);
    const known = joined.some((p) => role in p.main);
    if (!known) continue;
    main[role] = t ? { wh: t.wh, filledShare: span > 0 ? t.filledMs / span : 0 } : null;
  }
  const entity = (id: string): SeriesEnergy | null => {
    const t = entityTotals.get(id);
    if (!t) return null;
    const out: SeriesEnergy = {
      wh: t.wh,
      filledShare: t.countedMs > 0 ? t.filledMs / t.countedMs : 0,
    };
    const first = since[id];
    if (first !== undefined && first > from) out.since = first;
    return out;
  };
  const consumers = Object.fromEntries([...consumerIds].map((id) => [id, entity(id)]));
  const sources = hasSources
    ? Object.fromEntries([...sourceIds].map((id) => [id, entity(id)]))
    : undefined;
  const bars: Partial<Record<EnergyRole, EnergyBar[]>> = {};
  for (const [role, b] of roleBars) if (main[role]) bars[role] = b.bars();
  const entityBarsOut: Record<string, EnergyBar[]> = {};
  for (const [id, b] of entityBars) entityBarsOut[id] = b.bars();
  return {
    from,
    to,
    dataEnd: joined.at(-1)?.dataEnd ?? to,
    lateStart: from > asked,
    main,
    consumers,
    sources,
    flows,
    bars,
    entityBars: entityBarsOut,
  };
}
