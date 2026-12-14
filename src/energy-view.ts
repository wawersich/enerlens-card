/**
 * The energy mode between Home Assistant and the drawing (REQ 2.15): asks the
 * recorder for the statistics of a period, hands them to the pure integration
 * in energy.ts and turns the result into what the card already draws - mean
 * watts over the period, which the model, the list, the ring and the dots
 * take as they are.
 */
import {
  type EarlySeries,
  type EnergyBar,
  type EnergyResult,
  type EnergyRole,
  type StatRow,
  bucketStart,
  integrateEnergy,
  isClosed,
  isRolling,
  periodEnd,
  periodStart,
  warnTier,
} from "./energy";
import { type Setup, balanceKey, enqueue, fetchLong, isLong } from "./energy-cache";
import { EarlySum, sensorPass } from "./energy-days";
import { splitFlows } from "./flow";
import { localize } from "./localize";
import type {
  BatteryTask,
  Config,
  EnergyMark,
  EnergyMarks,
  EnergyPeriod,
  Flows,
  HomeAssistant,
  PowerUnit,
  SourceSpec,
} from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** One period as the card shows it. */
export interface EnergyView {
  period: EnergyPeriod;
  /** Start actually counted (EM-9) and end of the statistics. */
  from: number;
  to: number;
  lateStart: boolean;
  /** Length of the counted period; figures are means over it. */
  hours: number;
  /** Mean power of an entity over the period, in its own sign; null = no statistics. */
  meanW: (entityId: string) => number | null;
  /** Energy per connection as a mean over the period (EM-8). */
  flowsW: Flows;
  marks: EnergyMarks;
  /** When this view was fetched, for the five-minute refresh (EM-4). */
  fetchedAt: number;
  /** The calendar start it was fetched for; a new day makes it stale. */
  start: number;
  /** A closed period whose statistics are written past its end: no refresh (EM-17). */
  final?: boolean;
  /** The detail window's bars per role, hours or days, and its time axis (DF-3). */
  detail?: {
    step: "hour" | "day" | "month";
    bars: Partial<Record<EnergyRole, EnergyBar[]>>;
    /** Per PV source and consumer, adding up to its figure (DF-17). */
    entityBars: Record<string, EnergyBar[]>;
    /** The period as asked for - before a late start - to its end (DF-3). */
    axisFrom: number;
    axisTo: number;
    /**
     * After a late start: each main sensor on its own before the card's
     * start - measured, not in the card's figure (DF-3).
     */
    early?: {
      from: number;
      to: number;
      roles: Partial<Record<EnergyRole, EarlySeries>>;
      /** Per PV source of a sum (PV-2) and per consumer (DF-3). */
      sources: Record<string, EarlySeries>;
    };
    /** Those values are not in the day cache yet: the window asks for them (EM-16). */
    earlyPending?: boolean;
  };
  /** After a late start: the main sensor that set it (EM-9). */
  lateBy?: EnergyRole;
}

/** A day or less in hourly bars, a year in monthly ones, the rest in daily ones (DF-3). */
export function barStep(period: EnergyPeriod): "hour" | "day" | "month" {
  if (period === "year" || period === "365d") return "month";
  return period === "today" || period === "24h" || period === "yesterday" ? "hour" : "day";
}

interface Roles {
  roles: Partial<Record<EnergyRole, string>>;
  /** Single sensors with `invert`: their rows are turned before integrating. */
  inverted: Set<string>;
  /**
   * Signed grid or battery sensors. Each is split hour by hour into the two
   * series named here - only for the flows; at the node only their balance
   * is exact and shown (EM-3).
   */
  signed: Map<string, { positive: string; negative: string }>;
}

/** The series a signed sensor is split into; never an entity id. */
const POSITIVE = "#positive";
const NEGATIVE = "#negative";
/** The solar role when it is the sum of several sources (PV-2); never an entity id. */
const SOLAR_SUM = "#pv-sum";

function rolesOf(config: Config): Roles {
  const roles: Partial<Record<EnergyRole, string>> = {};
  const inverted = new Set<string>();
  const signed = new Map<string, { positive: string; negative: string }>();
  const single = (role: EnergyRole, spec: SourceSpec) => {
    if (spec.kind !== "single") return;
    roles[role] = spec.entity;
    if (spec.invert) inverted.add(spec.entity);
  };
  const { solar, grid, battery, house } = config.sources;
  single("solar", solar);
  if (solar.kind === "sum") {
    roles.solar = SOLAR_SUM;
    for (const source of config.solarSources) if (source.invert) inverted.add(source.entity);
  }
  single("house", house);
  const twoWay = (positive: EnergyRole, negative: EnergyRole, spec: SourceSpec) => {
    if (spec.kind === "split") {
      roles[positive] = spec.positive;
      roles[negative] = spec.negative;
    } else if (spec.kind === "single") {
      const pair = { positive: spec.entity + POSITIVE, negative: spec.entity + NEGATIVE };
      signed.set(spec.entity, pair);
      roles[positive] = pair.positive;
      roles[negative] = pair.negative;
      if (spec.invert) inverted.add(spec.entity);
    }
  };
  twoWay("import", "export", grid);
  twoWay("discharge", "charge", battery);
  return { roles, inverted, signed };
}

/**
 * The main series a sensor stands behind, as integrated (a signed sensor's
 * halves, every PV source), in the order of the roles; the PV ones read with
 * the dark rule; those with a detail window of their own - all but the
 * house, which begins with the card (EM-19, DF-3).
 */
export function sensorSeries(
  all: Roles,
  config: Config,
): { sensors: string[]; dark: string[]; windowed: string[] } {
  const order: EnergyRole[] = ["solar", "import", "export", "discharge", "charge", "house"];
  const sensors: string[] = [];
  const dark: string[] = [];
  for (const role of order) {
    const id = all.roles[role];
    if (!id) continue;
    if (id === SOLAR_SUM) {
      for (const source of config.solarSources) {
        sensors.push(source.entity);
        dark.push(source.entity);
      }
      continue;
    }
    sensors.push(id);
    if (role === "solar") dark.push(id);
  }
  const windowed = sensors.filter((id) => id !== all.roles.house);
  return { sensors: [...new Set(sensors)], dark, windowed: [...new Set(windowed)] };
}

/** Every entity to ask the recorder for: a signed sensor once, by its own id. */
function entityIds(roles: Roles, config: Config): string[] {
  const ids = Object.values(roles.roles)
    .filter((id) => id !== SOLAR_SUM)
    .map((id) =>
      id.endsWith(POSITIVE) || id.endsWith(NEGATIVE) ? id.slice(0, id.lastIndexOf("#")) : id,
    );
  const sources =
    config.sources.solar.kind === "sum" ? config.solarSources.map((s) => s.entity) : [];
  return [...new Set([...ids, ...sources, ...config.consumers.map((c) => c.entity)])];
}

/** The main sensors (PV, grid, battery, house), each once, sorted (QB-8). */
export function mainEntities(config: Config): string[] {
  const ids = entityIds(rolesOf(config), { ...config, consumers: [] });
  return [...ids].sort();
}

/** One answer per set of main sensors, for every card on the page (QB-8). */
const statisticsChecks = new Map<string, Promise<boolean | undefined>>();

/**
 * Whether every main sensor has long-term statistics with a mean in a power
 * unit - what the default energy periods need (QB-8). Asks for metadata only,
 * never for readings. Undefined = the request failed; that is not kept, so
 * the next try asks again.
 */
export function hasStatistics(hass: HomeAssistant, config: Config): Promise<boolean | undefined> {
  const ids = mainEntities(config);
  const key = ids.join(",");
  const known = statisticsChecks.get(key);
  if (known) return known;
  const check = (async () => {
    if (ids.length === 0 || typeof hass.callWS !== "function") return false;
    const rows = await hass.callWS<unknown>({
      type: "recorder/get_statistics_metadata",
      statistic_ids: ids,
    });
    if (!Array.isArray(rows)) return false;
    const usable = new Set(
      rows
        .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
        .filter((r) => (r.mean_type === 1 || r.has_mean === true) && r.unit_class === "power")
        .map((r) => r.statistic_id),
    );
    return ids.every((id) => usable.has(id));
  })().catch((error) => {
    statisticsChecks.delete(key);
    console.warn(error);
    return undefined;
  });
  statisticsChecks.set(key, check);
  return check;
}

/** A signed sensor's rows as two series: what went each way, hour by hour. */
function splitSigned(
  rows: Record<string, StatRow[]>,
  signed: Roles["signed"],
): Record<string, StatRow[]> {
  const out = { ...rows };
  for (const [id, pair] of signed) {
    const own = rows[id];
    if (!own) continue;
    out[pair.positive] = own.map((r) => ({
      start: r.start,
      mean: r.mean === null ? null : Math.max(r.mean, 0),
    }));
    out[pair.negative] = own.map((r) => ({
      start: r.start,
      mean: r.mean === null ? null : Math.max(-r.mean, 0),
    }));
  }
  return out;
}

/** What a fetched period depends on; a different key means a new fetch (EM-14). */
export function energyKey(config: Config): string {
  const { roles, inverted } = rolesOf(config);
  return JSON.stringify([
    roles,
    [...inverted],
    config.solarSources.map((s) => s.entity),
    config.consumers.map((c) => c.entity),
    config.flow.minW,
    // Both change how a period's flows are split (REQ 4.5, P-14, PV-3).
    config.flow.batteryTask,
    config.solarSources.map((s) => s.excluded),
  ]);
}

/** Every entity a period needs, in a stable order - a new list means a new fetch. */
export function energyEntities(config: Config): string[] {
  return entityIds(rolesOf(config), config);
}

function rowsOf(
  response: unknown,
  ids: string[],
  inverted: Set<string>,
): Record<string, StatRow[]> {
  const out: Record<string, StatRow[]> = {};
  if (!response || typeof response !== "object") return out;
  const byId = response as Record<string, unknown>;
  for (const id of ids) {
    const rows = byId[id];
    if (!Array.isArray(rows)) continue;
    const sign = inverted.has(id) ? -1 : 1;
    out[id] = rows.flatMap((row) => {
      const r = row as { start?: unknown; mean?: unknown };
      const start = typeof r.start === "number" ? r.start : Date.parse(String(r.start));
      const mean = typeof r.mean === "number" ? sign * r.mean : null;
      return Number.isFinite(start) ? [{ start, mean }] : [];
    });
  }
  return out;
}

async function statistics(
  hass: HomeAssistant,
  period: "hour" | "5minute" | "day" | "month",
  start: number,
  ids: string[],
  timeoutMs: number,
  end?: number,
): Promise<unknown> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () =>
        reject(new Error(`EnerLens: statistics (${period}) did not answer within ${timeoutMs} ms`)),
      timeoutMs,
    );
  });
  try {
    return await Promise.race([
      hass.callWS<unknown>({
        type: "recorder/statistics_during_period",
        start_time: new Date(start).toISOString(),
        ...(end !== undefined ? { end_time: new Date(end).toISOString() } : {}),
        statistic_ids: ids,
        period,
        types: ["mean"],
        units: { power: "W" },
      }),
      timeout,
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * What makes a fetched period stale besides its age: a calendar period ends
 * at midnight (or with the week, the month), a rolling one only moves on and
 * is refreshed by age alone (EM-1, EM-4).
 */
export function periodKey(period: EnergyPeriod, start: number): number {
  return isRolling(period) ? 0 : start;
}

/** HA's first weekday as 0 = Sunday … 6 = Saturday; "language" asks the locale. */
export function firstWeekday(hass: HomeAssistant): number {
  const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const set = hass.locale?.first_weekday;
  const index = set ? names.indexOf(set) : -1;
  if (index >= 0) return index;
  try {
    const info = new Intl.Locale(hass.locale?.language ?? hass.language ?? "en") as unknown as {
      weekInfo?: { firstDay: number };
      getWeekInfo?: () => { firstDay: number };
    };
    const day = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    if (day) return day % 7;
  } catch {
    // Older browsers: Monday, as most of the world.
  }
  return 1;
}

/** The zone Home Assistant shows times in, as its own frontend resolves it. */
export function timeZoneOf(hass: HomeAssistant): string {
  const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (hass.locale?.time_zone === "local") return browser;
  return hass.config?.time_zone ?? browser;
}

/** After the day after a closed period: how long to wait for its last rows (EM-17). */
const FINAL_GRACE_MS = 6 * HOUR;

/** How far back a sensor's daily rows are looked at to tell a gap from a start. */
const SINCE_DAYS = 32;

/**
 * Sensors with a daily row before the hourly window are older than it: hours
 * they miss there are gaps, not a late start (EM-9, EM-10). Only the first row
 * counts, and only when it lies before the window.
 */
function sinceOf(daily: Record<string, StatRow[]>, windowStart: number): Record<string, number> {
  const since: Record<string, number> = {};
  for (const [id, rows] of Object.entries(daily)) {
    const first = Math.min(...rows.map((r) => r.start));
    if (first < windowStart) since[id] = first;
  }
  return since;
}

/**
 * Whether a main sensor's statistics begin only at or after `end`: its first
 * daily row lies there, and none before.
 */
function beginsAfter(
  daily: Record<string, StatRow[]>,
  roles: Partial<Record<EnergyRole, string>>,
  sources: string[],
  end: number,
): boolean {
  const first = (id: string) => {
    const rows = daily[id];
    return rows && rows.length > 0 ? Math.min(...rows.map((r) => r.start)) : undefined;
  };
  return Object.values(roles).some((id) => {
    if (!id) return false;
    // Several PV sources: the role begins with the oldest of them (PV-2).
    const starts = id === SOLAR_SUM ? sources.map(first) : [first(id)];
    const known = starts.filter((t): t is number => t !== undefined);
    return known.length > 0 && Math.min(...known) >= end;
  });
}

/**
 * Fetches and integrates one period: hourly rows from a day before its start
 * (late start, the day before for gaps), five-minute rows from a day before
 * the running hour, and daily rows from a month before, to tell a sensor that
 * had a day off from one that is new.
 */
export async function fetchEnergy(
  hass: HomeAssistant,
  config: Config,
  period: EnergyPeriod,
  now = Date.now(),
  timeoutMs = 10_000,
  options: {
    preview?: boolean;
    pauseMs?: number;
    stale?: () => boolean;
    /** For the detail window: the values before a late start, even if not cached yet. */
    early?: boolean;
  } = {},
): Promise<EnergyView> {
  const all = rolesOf(config);
  const { roles, inverted, signed } = all;
  const ids = entityIds(all, config);
  const tz = timeZoneOf(hass);
  if (isLong(period)) {
    // Year and 365 days: from the day cache, one request at a time (EM-18 - EM-20).
    // Someone is waiting here: no pause between the requests - it is for the
    // background fill only (EM-20, 12.12.2026).
    const setup = cacheSetup(hass, config, options.preview === true, timeoutMs);
    const result = await enqueue(() =>
      fetchLong(
        setup,
        period,
        now,
        firstWeekday(hass),
        options.pauseMs ?? 0,
        options.stale,
        options.early === true,
      ),
    );
    return finish(result, hass, config, period, now);
  }
  const from = periodStart(period, now, tz, firstWeekday(hass));
  const closed = isClosed(period);
  // A closed period ends with its last day, and the day after it may fill
  // its gaps (EM-10 (2), EM-17); a running one ends now.
  const end = closed ? periodEnd(period, from, now, tz) : now;
  const hourStart = Math.floor(now / HOUR) * HOUR;
  // A part-hour at the start (a rolling start, a zone off the full hour)
  // reads from the five-minute rows; older than a day they need a request of
  // their own (EM-1) - so does one at the end of a closed period.
  const headEnd = Math.ceil(from / HOUR) * HOUR;
  const head = from < headEnd && from < hourStart - DAY;
  const tailStart = Math.floor(end / HOUR) * HOUR;
  const tail = closed && tailStart < end && end <= hourStart - DAY;
  // Hours from a day before the start - the day before fills gaps, and the
  // dark rule looks back to midnight of the day before (EM-10).
  const hourFrom = Math.min(from - DAY, bucketStart(bucketStart(from, "day", tz) - 1, "day", tz));
  const recent = !closed || end > hourStart - DAY;
  const [hourly, fiveMin, daily, early, late] = await Promise.all([
    statistics(hass, "hour", hourFrom, ids, timeoutMs, closed ? end + DAY : undefined),
    recent ? statistics(hass, "5minute", hourStart - DAY, ids, timeoutMs) : Promise.resolve({}),
    statistics(hass, "day", from - SINCE_DAYS * DAY, ids, timeoutMs),
    head ? statistics(hass, "5minute", from, ids, timeoutMs, headEnd) : Promise.resolve({}),
    tail ? statistics(hass, "5minute", tailStart, ids, timeoutMs, end) : Promise.resolve({}),
  ]);
  const fiveMinRows = rowsOf(fiveMin, ids, inverted);
  for (const extra of [early, late]) {
    for (const [id, rows] of Object.entries(rowsOf(extra, ids, inverted))) {
      fiveMinRows[id] = [...rows, ...(fiveMinRows[id] ?? [])];
    }
  }
  const dailyRows = splitSigned(rowsOf(daily, ids, inverted), signed);
  const step = barStep(period);
  const bucketOf = (t: number) => bucketStart(t, step, tz);
  const since = sinceOf(dailyRows, from - DAY);
  const query = {
    neighbourTo: now,
    tz,
    roles,
    hourly: splitSigned(rowsOf(hourly, ids, inverted), signed),
    fiveMin: splitSigned(fiveMinRows, signed),
    pvZeroBelowW: config.flow.minW,
    batteryTask: config.flow.batteryTask,
    since,
    solarSources:
      roles.solar === SOLAR_SUM ? config.solarSources.map((source) => source.entity) : undefined,
    houseExcluded: config.solarSources
      .filter((source) => source.excluded)
      .map((source) => source.entity),
  };
  const result = integrateEnergy({
    ...query,
    bucketOf,
    from,
    to: end,
    consumers: config.consumers.map((c) => c.entity),
  });
  // A closed period wholly before the youngest main sensor began: nothing
  // to show, not 0 kWh (EM-9, EM-17).
  const sourceIds = roles.solar === SOLAR_SUM ? config.solarSources.map((s) => s.entity) : [];
  if (closed && beginsAfter(dailyRows, roles, sourceIds, end)) {
    // No late start to name either: the period simply has no figures.
    result.from = from;
    result.lateStart = false;
    for (const role of Object.keys(result.main) as EnergyRole[]) result.main[role] = null;
    for (const id of Object.keys(result.consumers)) result.consumers[id] = null;
    if (result.sources) for (const id of Object.keys(result.sources)) result.sources[id] = null;
    result.flows = {};
  } else if (result.lateStart) {
    // Each main sensor and consumer on its own before the card's start,
    // from the same rows (DF-3).
    const own = sensorSeries(all, config);
    const windowed = [
      ...own.windowed,
      ...config.consumers.map((c) => c.entity).filter((id) => !own.windowed.includes(id)),
    ];
    const sum = new EarlySum(bucketOf);
    sum.addResult(sensorPass(query, from, result.from, windowed, own.dark, bucketOf));
    result.early = sum.result(from, result.from, since);
  }
  const view = finish(result, hass, config, period, now, from);
  // Over and written a day past its end: it will not change any more (EM-17).
  // Should the day after end in a gap that never fills (Home Assistant was
  // down), the clock ends the refreshing six hours later.
  view.final = closed && (result.dataEnd >= end + DAY || now >= end + DAY + FINAL_GRACE_MS);
  return view;
}

/** A result as the card draws it, with the detail window's bars and axis (DF-3). */
function finish(
  result: EnergyResult,
  hass: HomeAssistant,
  config: Config,
  period: EnergyPeriod,
  now: number,
  from = periodStart(period, now, timeZoneOf(hass), firstWeekday(hass)),
): EnergyView {
  const { roles, inverted, signed } = rolesOf(config);
  const tz = timeZoneOf(hass);
  const step = barStep(period);
  const view = toView(
    result,
    period,
    roles,
    inverted,
    hass,
    now,
    periodKey(period, from),
    signed,
    config.solarSources.filter((source) => source.excluded).map((source) => source.entity),
    config.flow.batteryTask,
  );
  view.detail = {
    step,
    bars: result.bars ?? {},
    entityBars: result.entityBars ?? {},
    axisFrom: bucketStart(from, step, tz),
    axisTo: periodEnd(period, from, now, tz),
  };
  if (result.lateBy) view.lateBy = result.lateBy;
  if (result.early) {
    const early: NonNullable<EnergyView["detail"]>["early"] = {
      from: result.early.from,
      to: result.early.to,
      roles: {},
      sources: {},
    };
    for (const [role, id] of Object.entries(roles) as [EnergyRole, string][]) {
      // The house begins with the card, also when it is a consumer as well (DF-3).
      if (role === "house") continue;
      const own = result.early.series[id];
      if (own) early.roles[role] = own;
    }
    if (roles.solar === SOLAR_SUM) {
      for (const source of config.solarSources) {
        const own = result.early.series[source.entity];
        if (own) early.sources[source.entity] = own;
      }
      // A list of one: the PV node's window is that source's (DF-20).
      const one = config.solarSources.length === 1 ? config.solarSources[0] : undefined;
      if (one && early.sources[one.entity]) early.roles.solar = early.sources[one.entity];
    }
    for (const consumer of config.consumers) {
      const own = result.early.series[consumer.entity];
      if (own && !early.sources[consumer.entity]) early.sources[consumer.entity] = own;
    }
    view.detail.early = early;
  }
  if (result.earlyPending) view.detail.earlyPending = true;
  return view;
}

/** What the day cache needs to know about a card (EM-19). */
export function cacheSetup(
  hass: HomeAssistant,
  config: Config,
  preview: boolean,
  timeoutMs = 10_000,
): Setup {
  const all = rolesOf(config);
  const { roles, inverted, signed } = all;
  const ids = entityIds(all, config);
  const tz = timeZoneOf(hass);
  const sources = roles.solar === SOLAR_SUM ? config.solarSources.map((s) => s.entity) : [];
  const excluded = config.solarSources.filter((s) => s.excluded).map((s) => s.entity);
  const consumers = config.consumers.map((c) => c.entity);
  const mainIds = new Set([
    ...Object.values(roles).map((id) => (id ? id.replace(/#(positive|negative)$/, "") : "")),
    ...sources,
  ]);
  return {
    tz,
    ids,
    rows: (response, only = ids, signs = inverted) =>
      splitSigned(rowsOf(response, only, signs), signed),
    base: {
      roles,
      pvZeroBelowW: config.flow.minW,
      batteryTask: config.flow.batteryTask,
      tz,
      solarSources: sources.length > 0 ? sources : undefined,
      houseExcluded: excluded,
    },
    mains: Object.values(roles).filter((id): id is string => id !== undefined && id !== SOLAR_SUM),
    sources,
    pairs: Object.fromEntries(
      [...signed].map(([id, pair]) => [id, [pair.positive, pair.negative]]),
    ),
    long: config.view.energyPeriods.filter(isLong),
    consumers,
    ...sensorSeries(all, config),
    inverted,
    balance: balanceKey({
      tz,
      roles,
      // Only the main sensors' turn: a consumer keeps its own in its own key.
      inverted: [...inverted].filter((id) => mainIds.has(id)),
      signed: [...signed.keys()],
      sources,
      excluded,
      batteryTask: config.flow.batteryTask,
      minW: config.flow.minW,
    }),
    ask: (period, start, end, only) => statistics(hass, period, start, only ?? ids, timeoutMs, end),
    persist: !preview,
  };
}

function percent(share: number, hass: HomeAssistant): string {
  return new Intl.NumberFormat(hass.locale?.language ?? hass.language, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(Math.max(share, 0.01));
}

export function formatDay(
  t: number,
  hass: HomeAssistant,
  withTime = false,
  now = Date.now(),
): string {
  const language = hass.locale?.language ?? hass.language;
  const timeZone = timeZoneOf(hass);
  // The year only when it is not the running one - of the place (EM-9).
  const yearOf = (at: number) =>
    new Intl.DateTimeFormat("en", { timeZone, year: "numeric" }).format(at);
  return new Intl.DateTimeFormat(language, {
    timeZone,
    day: "numeric",
    month: "numeric",
    ...(yearOf(t) === yearOf(now) ? {} : { year: "numeric" }),
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(t);
}

/**
 * The sensor that sets a late start, as the card names it: the node's name,
 * a direction's where the node has a sensor for each (EM-9).
 */
export function lateSensorName(
  view: Pick<EnergyView, "lateBy">,
  config: Config,
  hass: HomeAssistant,
): string | undefined {
  const lateBy = view.lateBy;
  if (!lateBy) return undefined;
  const split =
    ((lateBy === "import" || lateBy === "export") && config.sources.grid.kind === "split") ||
    ((lateBy === "discharge" || lateBy === "charge") && config.sources.battery.kind === "split");
  const node: Record<EnergyRole, string> = {
    solar: "node.solar",
    import: "node.grid",
    export: "node.grid",
    discharge: "node.battery",
    charge: "node.battery",
    house: "node.house",
  };
  return localize(split ? `detail.${lateBy}` : node[lateBy], hass);
}

/** The tooltip of a period that begins late: with the sensor, when known (EM-9). */
export function lateNote(
  view: Pick<EnergyView, "lateBy" | "from">,
  period: EnergyPeriod | null | undefined,
  config: Config,
  hass: HomeAssistant,
): string {
  const date = formatDay(view.from, hass, withClock(period));
  const sensor = lateSensorName(view, config, hass);
  return sensor
    ? localize("energy.late_by", hass, { sensor, date })
    : localize("energy.late", hass, { date });
}

/** The time of day belongs to a date only for the periods shown in hours (EM-9). */
export function withClock(period: EnergyPeriod | null | undefined): boolean {
  return period === "today" || period === "24h" || period === "yesterday";
}

export function toView(
  result: EnergyResult,
  period: EnergyPeriod,
  roles: Partial<Record<EnergyRole, string>>,
  inverted: Set<string>,
  hass: HomeAssistant,
  now: number,
  start = result.from,
  signed: Roles["signed"] = new Map(),
  /** PV sources behind the house meter: part of the house, as the node shows it (PV-3). */
  pastMeterSources: string[] = [],
  /** What the battery is for (P-14). */
  batteryTask: BatteryTask = "zero_grid",
): EnergyView {
  // Right after midnight a period is minutes long; a floor keeps the means sane.
  const hours = Math.max((result.to - result.from) / HOUR, 1 / 12);
  const wh = new Map<string, number | null>();
  for (const [role, id] of Object.entries(roles) as [EnergyRole, string][]) {
    const value = result.main[role]?.wh;
    // An inverted sensor's rows were turned; the model turns them back.
    wh.set(id, value === undefined ? null : inverted.has(id) ? -value : value);
  }
  for (const [id, value] of Object.entries(result.consumers)) wh.set(id, value?.wh ?? null);
  // PV sources: in their own sign, as the model reads them (PV-2).
  for (const [id, value] of Object.entries(result.sources ?? {})) {
    const own = value?.wh;
    wh.set(id, own === undefined ? null : inverted.has(id) ? -own : own);
  }
  // A signed sensor reads its balance - exact, unlike the two halves (EM-3).
  for (const [id, pair] of signed) {
    const positive = wh.get(pair.positive);
    const negative = wh.get(pair.negative);
    const balance =
      positive === undefined || positive === null || negative === undefined || negative === null
        ? null
        : positive - negative;
    wh.set(id, balance === null ? null : inverted.has(id) ? -balance : balance);
  }

  const filled = (share: number): EnergyMark => {
    const tier = warnTier(share);
    return {
      tier,
      note: tier > 0 ? localize("energy.filled", hass, { percent: percent(share, hass) }) : "",
    };
  };
  const roleMarks: Record<string, EnergyMark> = {};
  for (const role of Object.keys(result.main) as EnergyRole[]) {
    const r = result.main[role];
    roleMarks[role] = r ? filled(r.filledShare) : { tier: 0, note: "" };
  }
  const consumers: Record<string, EnergyMark> = {};
  const restNotes: string[] = [];
  let restTier = roleMarks.house?.tier ?? 0;
  for (const [id, r] of Object.entries(result.consumers)) {
    let mark: EnergyMark;
    if (!r) mark = { tier: 2, note: localize("energy.none", hass) };
    else if (r.since !== undefined) {
      mark = {
        tier: 2,
        note: localize("energy.since", hass, { date: formatDay(r.since, hass, withClock(period)) }),
      };
    } else mark = filled(r.filledShare);
    consumers[id] = mark;
    restTier = Math.max(restTier, mark.tier) as 0 | 1 | 2;
    if (mark.tier === 2) restNotes.push(id);
  }
  // A PV source as a consumer row: filled time, a late start, or nothing at
  // all (EM-11, EM-12); the sum carries the highest tier of its sources (PV-2).
  if (result.sources) {
    let worst: EnergyMark = { tier: 0, note: "" };
    for (const [id, r] of Object.entries(result.sources)) {
      let mark: EnergyMark;
      if (!r) mark = { tier: 2, note: localize("energy.none", hass) };
      else if (r.since !== undefined) {
        mark = {
          tier: 2,
          note: localize("energy.since", hass, {
            date: formatDay(r.since, hass, withClock(period)),
          }),
        };
      } else mark = filled(r.filledShare);
      consumers[id] = mark;
      if (mark.tier > worst.tier) worst = mark;
    }
    roleMarks.solar = worst;
  }
  // A consumer counted only in part, or not at all, leaves its share in the
  // remainder (EM-12).
  const rest: EnergyMark = {
    tier: restTier,
    note: restTier > 0 ? localize("energy.rest", hass) : "",
  };

  // A battery that shows no figure shows no flow either (EM-3, Markus
  // 21.10.2026: "Warum soll dann was fließen?"). A signed battery is the one
  // whose roles are split series.
  const quietBattery = roles.discharge?.endsWith(POSITIVE) === true;
  const flowsW: Flows = {};
  // Without every balance value there is no flow to draw (as integrateEnergy
  // gives none then); a missing sensor must not leave the others flowing.
  const complete = (Object.keys(roles) as EnergyRole[]).every((r) => result.main[r] !== null);
  if (roles.import?.endsWith(POSITIVE) && complete) {
    // A signed grid flows as the balance it shows, not as the hourly halves
    // that only exist behind it (EM-8, Markus 21.10.2026): the period is
    // split once, from its means.
    const mean = (role: EnergyRole) => Math.max(0, (result.main[role]?.wh ?? 0) / hours);
    const net = mean("import") - mean("export");
    // PV behind the house meter is part of the house as the node shows it -
    // added in sign, clamped once, as the model does (PV-3).
    const pastMeterWh = pastMeterSources.reduce(
      (sum, id) => sum + (result.sources?.[id]?.wh ?? 0),
      0,
    );
    const house =
      roles.house === undefined
        ? mean("house")
        : Math.max(0, ((result.main.house?.wh ?? 0) + pastMeterWh) / hours);
    Object.assign(
      flowsW,
      splitFlows(
        mean("solar"),
        Math.max(net, 0),
        Math.max(-net, 0),
        quietBattery ? 0 : mean("discharge"),
        quietBattery ? 0 : mean("charge"),
        house,
        // One block: the whole period (EM-8).
        { block: true, task: batteryTask },
      ),
    );
  } else if (!roles.import?.endsWith(POSITIVE)) {
    for (const [id, value] of Object.entries(result.flows) as [keyof Flows, number][]) {
      if (quietBattery && id.includes("battery")) continue;
      flowsW[id] = value / hours;
    }
  }
  return {
    period,
    from: result.from,
    to: result.to,
    lateStart: result.lateStart,
    hours,
    meanW: (id) => {
      const value = wh.get(id);
      return value === undefined || value === null ? null : value / hours;
    },
    flowsW,
    marks: { roles: roleMarks, consumers, rest },
    fetchedAt: now,
    start,
  };
}

/**
 * The configuration as the energy mode draws it: figures as kWh, and the list
 * filter taken as W x 1 h (EM-7) - over a period of `hours`, a mean of
 * W / hours. The dots keep their thresholds as they are: they run on the mean
 * power over the period, energy divided by the time it took, which is what
 * those thresholds were made for (EM-8, Markus 20.10.2026).
 */
export function energyConfig(config: Config, view: EnergyView | undefined): Config {
  const hours = view?.hours ?? 1;
  const k = 1 / hours;
  return {
    ...config,
    power: { ...config.power, energyHours: hours },
    minConsumerW: config.minConsumerW * k,
    consumers: config.consumers.map((c) => (c.minW === undefined ? c : { ...c, minW: c.minW * k })),
    energy: view?.marks ?? { roles: {}, consumers: {}, rest: { tier: 0, note: "" } },
  };
}

/**
 * Chip text: the period, with "from <date>" after a late start (EM-9). The
 * power view is named by its unit - "Watt" where the card writes whole watts
 * (a lone "W" could pass for "Woche"), "kW" otherwise, also for "auto",
 * whose figures mix both (EM-2).
 */
export function energyChipLabel(
  period: EnergyPeriod | null,
  view: EnergyView | undefined,
  hass: HomeAssistant,
  unit: PowerUnit = "kW",
): string {
  if (!period) return unit === "W" ? "Watt" : "kW";
  const name = localize(`energy.${period}`, hass);
  if (!view?.lateStart || view.period !== period) return name;
  return localize("energy.from", hass, {
    period: name,
    date: formatDay(view.from, hass, withClock(period)),
  });
}
