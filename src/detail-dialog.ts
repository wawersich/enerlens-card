/**
 * The detail window for grid and battery with two sensors (REQ 2.20): one
 * element Home Assistant's dialog manager creates, shows and closes, its
 * content inside HA's own adaptive dialog - a sheet from below on a phone,
 * closed by the back button and Escape, the focus kept inside (DF-2). The
 * chart is HA's own element; the card hands it its figures (G-3, DF-7).
 */
import { LitElement, type PropertyValues, css, html, nothing } from "lit";
import { fetchHistory } from "./averaging";
import { arrowColor, swatchHex } from "./colors";
import { DETAIL_NAME } from "./const";
import {
  type EarlySeries,
  type EnergyBar,
  type EnergyRole,
  bucketStart,
  periodEnd,
  periodStart,
  warnTier,
} from "./energy";
import { type EnergyView, firstWeekday, formatDay, timeZoneOf } from "./energy-view";
import {
  axisStepW,
  formatEnergy,
  formatPower,
  formatSignedPower,
  labelStepW,
  localeFor,
  numericEntity,
  uniqueLabels,
} from "./format";
import { localize } from "./localize";
import { POWER_UNITS, readPowerW } from "./model";
import { type DetailNode, arrowsFor, openMoreInfo } from "./render/cross";
import { radioStep } from "./render/header";
import { rowSources } from "./solar";
import type {
  Config,
  DirectionKey,
  EnergyMark,
  EnergyPeriod,
  HomeAssistant,
  NormalizedIndicators,
} from "./types";

/** Sent by a card that leaves the page: its window closes with it (DF-2). */
export const CARD_GONE = "enerlens-card-gone";
/** How long a card may be out of the page before its window closes (DF-2). */
export const CARD_GONE_MS = 500;

/** HA's chart element and how long to wait for it (DF-7); tests change both. */
export const detailSetup = { chartTag: "ha-chart-base", chartWaitMs: 5000 };

/** While open, the figures are asked for again as often as the card does (DF-10). */
const REFRESH_MS = 5 * 60_000;
const HOUR = 3_600_000;
/** A week of raw readings is a lot; the recorder gets its time (DF-4). */
const HISTORY_TIMEOUT_MS = 20_000;

/** The power view's fixed ranges (DF-4), hours back; today starts at midnight. */
type PowerRange = "today" | "24h" | "48h" | "7d";
const POWER_RANGES: Record<PowerRange, number> = { today: 0, "24h": 24, "48h": 48, "7d": 168 };
const RANGE_LABELS: Record<PowerRange, string> = {
  today: "energy.today",
  "24h": "energy.24h",
  "48h": "detail.48h",
  "7d": "energy.7d",
};

type ChartElement = HTMLElement & Record<string, unknown>;

/** The zoom window of HA's chart: in percent and, once zoomed, in time. */
interface ZoomWindow {
  start?: number;
  end?: number;
  startValue?: number;
  endValue?: number;
}

/**
 * A chart that follows a zoom jumps there: animated it trailed the one being
 * zoomed by more than half a second (Markus, 31.10.2026).
 */
const AT_ONCE = { animation: { duration: 0 } };

/** The house window's pick for the rest line (DF-21). */
const REST_PICK = "rest";

/** Where a log axis starts, called "0 W": 1 W is noise (DF-21, Markus 31.10.2026). */
const LOG_FLOOR = 1;

/** Two windows this close in time are the same one (DF-5 zoom). */
const ZOOM_SAME_MS = 1000;

/** HA's chart as far as the zoom needs it: its ECharts instance. */
interface HaChart {
  chart?: { getOption?: () => { dataZoom?: ZoomWindow[] }; dispatchAction?: (a: object) => void };
}

function chartOf(el: ChartElement) {
  const chart = (el as HaChart).chart;
  const { getOption, dispatchAction } = chart ?? {};
  return chart && getOption && dispatchAction
    ? {
        getOption: () => getOption.call(chart),
        dispatchAction: (a: object) => dispatchAction.call(chart, a),
      }
    : undefined;
}

/** The whole period: a window known in percent that spans it all. */
function isWhole(w: ZoomWindow): boolean {
  return w.start !== undefined && w.end !== undefined && w.start <= 0 && w.end >= 100;
}

function zoomOf(el: ChartElement): ZoomWindow | undefined {
  return chartOf(el)?.getOption()?.dataZoom?.[0];
}

/** A remembered range if it is one of DF-4's, else HA's 24 h. */
function rememberedRange(stored: string | null): PowerRange {
  return stored !== null && Object.prototype.hasOwnProperty.call(POWER_RANGES, stored)
    ? (stored as PowerRange)
    : "24h";
}

/** The state of charge: measured states, and hourly extremes before them (DF-5). */
interface SocData {
  line: [number, number | null][];
  /** When the last reading was taken: what came after it is held (DF-5). */
  last?: number;
  /** The spacing of the held points, five minutes or an hour beside days. */
  step?: number;
  band: { start: number; min: number; max: number }[];
}

/** What the window asks of the card that opened it. */
export interface DetailCard extends HTMLElement {
  hass?: HomeAssistant;
  detailState(): {
    config: Config;
    period: EnergyPeriod | null;
    periods: EnergyPeriod[];
    /** The consumers the list shows now (DF-18). */
    shown?: string[];
  } | null;
  detailEnergy(period: EnergyPeriod): Promise<EnergyView>;
  /** The power range picked last, null when nothing is remembered (DF-4). */
  detailRange(): string | null;
  keepDetailRange(range: string): void;
}

/** What the card hands to the dialog manager (REQ DF-2). */
export interface DetailParams {
  card: DetailCard;
  node: DetailNode;
  /** The target that was tapped: the focus goes back there (DF-2). */
  origin?: HTMLElement;
  /** What the target opened before: the way out when the window cannot (DF-7). */
  entity?: string;
  /** The battery's charge was tapped: it comes first and large (I-2). */
  focus?: "soc";
}

/**
 * One series of the window: a sensor, its name and colour, and which way it
 * is drawn - up, or mirrored below zero (DF-3).
 */
interface Series {
  entity: string;
  name: string;
  /** Its colour, a CSS value as configured (DF-6). */
  color: string;
  /** Direction arrow in the header, and its colour (EM-5, C-8). */
  arrow?: string;
  arrowColor?: string;
  sign: 1 | -1;
  /** Which of the card's energy figures it is (DF-3). */
  role: EnergyRole;
  /** Turned, as the card turns it (DF-17): a PV source mounted the other way. */
  invert?: boolean;
  /**
   * A main sensor of the card: its bars are the role's, less a second role's
   * for a signed one (import less export) - the card's own figures (DF-20).
   */
  roles?: [EnergyRole, EnergyRole?];
  /** A signed sensor: the colour below zero (DF-20). */
  downColor?: string;
  /** A signed grid: its balance with the node's arrow (EM-3, DF-20). */
  arrows?: { up: string; down: string; upColor: string; downColor: string };
  /** A signed battery: no figure, as the node has none (EM-3). */
  noFigure?: boolean;
}

/** One sensor of a figure the card adds up (PV-3): turned, and 0 when quiet. */
interface Part {
  entity: string;
  invert: boolean;
  /** No reading counts as 0, as the node counts it - else a gap (DF-17). */
  quiet: boolean;
  /** Taken off rather than added: the consumers in the rest (DF-18). */
  minus?: boolean;
}

/**
 * A value in a chart of its own below the power (DF-5, DF-15): the battery's
 * state of charge, or a consumer's extra values (REQ L-20).
 */
interface Extra {
  entity: string;
  /** Its own name; unset: "State of charge". */
  label?: string;
  /** 0..100 % on a fixed axis; anything else follows its data. */
  percent: boolean;
  /** A consumer's value that a period shows only on request (L-20 in_energy). */
  inEnergy?: boolean;
}

/** What a window shows (DF-1): its title, its series, values below. */
interface Plan {
  title: string;
  series: Series[];
  /** Charts below the power, one per value (DF-5, DF-15). */
  extras?: Extra[];
  /**
   * How the series lie: a pair mirrored at zero (DF-3), the parts of a sum
   * stacked (DF-13), or one series that is the card's own sum of `parts` -
   * the corrected house (DF-14).
   */
  layout: "mirrored" | "stacked" | "total" | "single";
  /** The sensors the card adds up to the node's figure (PV-3, DF-17). */
  parts?: Part[];
}

export function planOf(
  node: DetailNode,
  config: Config,
  hass?: HomeAssistant,
  shown: string[] = [],
): Plan {
  if (node.startsWith("consumer:")) {
    // Power and the car's charge in one (DF-15): the consumer's own series.
    const consumer = config.consumers.find((c) => `consumer:${c.key}` === node);
    const friendly = consumer
      ? (hass?.states?.[consumer.entity]?.attributes?.friendly_name as string | undefined)
      : undefined;
    const title = consumer?.name ?? friendly ?? consumer?.entity ?? "";
    if (!consumer) return { title, series: [], layout: "single", extras: [] };
    return {
      title,
      layout: "single",
      series: [
        { entity: consumer.entity, name: title, color: consumer.color, sign: 1, role: "house" },
      ],
      // Every extra value of the row, each in a chart of its own (L-20).
      extras: extrasOf(consumer.indicators, hass),
    };
  }
  if (node.startsWith("source:")) {
    // One PV source of the list, as its row shows it (DF-19).
    // A list's source, or the one entity of a PV that is no list (PV-11).
    const source = rowSources(config).find((s) => `source:${s.key}` === node);
    const title =
      source?.name ??
      (source
        ? (hass?.states?.[source.entity]?.attributes?.friendly_name as string | undefined)
        : undefined) ??
      source?.entity ??
      "";
    if (!source) return { title, series: [], layout: "single" };
    return {
      title,
      layout: "single",
      series: [
        {
          entity: source.entity,
          name: title,
          color: source.color,
          sign: 1,
          role: "solar",
          invert: source.invert,
          // The one entity of a PV that is no list is the node's own: its kWh
          // bars and mark come from the PV role, as in the node's window (PV-11).
          ...(config.solarSources.length === 0 ? { roles: ["solar"] } : {}),
        },
      ],
    };
  }
  const title = localize(`node.${node}`, hass);
  const none: Plan = { title, series: [], layout: "mirrored" };
  if (node === "solar") {
    const sources = config.solarSources;
    const solar = config.sources.solar;
    // One entity, or a list of one: that one as a single series (DF-20).
    if (solar.kind === "single" || (solar.kind === "sum" && sources.length === 1)) {
      const one = solar.kind === "single" ? undefined : sources[0];
      return {
        title,
        layout: "single",
        series: [
          {
            entity: solar.kind === "single" ? solar.entity : (one?.entity ?? ""),
            name: title,
            color: one?.color ?? config.colors.solar,
            sign: 1,
            role: "solar",
            invert: solar.kind === "single" ? solar.invert : one?.invert,
            roles: ["solar"],
          },
        ],
      };
    }
    if (solar.kind !== "sum" || sources.length < 2) return none;
    return {
      title,
      layout: "stacked",
      series: sources.map((source) => ({
        entity: source.entity,
        name:
          source.name ??
          (hass?.states?.[source.entity]?.attributes?.friendly_name as string | undefined) ??
          source.entity,
        color: source.color,
        sign: 1,
        role: "solar",
      })),
      parts: sources.map((source) => ({
        entity: source.entity,
        invert: source.invert,
        quiet: true,
      })),
    };
  }
  if (node === "rest") {
    // The house as the node counts it, minus the consumers the list shows -
    // the rest as its row has it (DF-18).
    const house = config.sources.house;
    const title = config.list.restLabel || localize("list.rest", hass);
    // Its extra values below, like a consumer's (L-21); with a calculated
    // house there is no line of its own, and they are all there is.
    const extras = extrasOf(config.rest?.indicators, hass);
    if (house.kind !== "single") return { title, series: [], layout: "total", extras };
    const past = config.solarSources.filter((source) => source.excluded);
    return {
      title,
      layout: "total",
      extras,
      series: [
        {
          entity: house.entity,
          name: title,
          // The rest's own colour is a faint list mark; as a line it would
          // hardly show (Markus 27.10.2026: grey).
          color: "var(--secondary-text-color)",
          sign: 1,
          role: "house",
        },
      ],
      parts: [
        { entity: house.entity, invert: house.invert, quiet: false },
        ...past.map((source) => ({ entity: source.entity, invert: source.invert, quiet: true })),
        ...shown.map((entity) => ({ entity, invert: false, quiet: true, minus: true })),
      ],
    };
  }
  if (node === "house") {
    const house = config.sources.house;
    const past = config.solarSources.filter((source) => source.excluded);
    if (house.kind !== "single") return none;
    // Not corrected: the sensor is the node's figure, one series (DF-20).
    if (past.length === 0) {
      return {
        title,
        layout: "single",
        series: [
          {
            entity: house.entity,
            name: title,
            color: config.colors.house,
            sign: 1,
            role: "house",
            invert: house.invert,
            roles: ["house"],
          },
        ],
      };
    }
    return {
      title,
      layout: "total",
      series: [
        {
          entity: house.entity,
          name: title,
          color: config.colors.house,
          sign: 1,
          role: "house",
        },
      ],
      parts: [
        { entity: house.entity, invert: house.invert, quiet: false },
        ...past.map((source) => ({ entity: source.entity, invert: source.invert, quiet: true })),
      ],
    };
  }
  const spec = node === "grid" ? config.sources.grid : config.sources.battery;
  const arrows = arrowsFor(config.layout);
  if (spec.kind === "single") {
    // One signed sensor: one series in the card's sign, import or discharge
    // above zero; its bars the balance hour by hour (DF-20, EM-3).
    const grid = node === "grid";
    const up: DirectionKey = grid ? "grid_import" : "battery_discharge";
    const down: DirectionKey = grid ? "grid_export" : "battery_charge";
    return {
      title,
      layout: "single",
      series: [
        {
          entity: spec.entity,
          name: title,
          color: config.colors[up],
          downColor: config.colors[down],
          sign: 1,
          role: grid ? "import" : "discharge",
          invert: spec.invert,
          roles: grid ? ["import", "export"] : ["discharge", "charge"],
          arrows: grid
            ? {
                up: arrows.import,
                down: arrows.export,
                upColor: arrowColor(config, up),
                downColor: arrowColor(config, down),
              }
            : undefined,
          noFigure: !grid,
        },
      ],
      extras: socExtra(grid ? undefined : config.sources.batterySoc),
    };
  }
  if (spec.kind !== "split") return none;
  const [up, down] =
    node === "grid" ? (["import", "export"] as const) : (["discharge", "charge"] as const);
  const side = (role: typeof up | typeof down, entity: string, sign: 1 | -1): Series => {
    const key = (node === "grid" ? `grid_${role}` : `battery_${role}`) as DirectionKey;
    return {
      entity,
      name: localize(`detail.${role}`, hass),
      color: config.colors[key],
      arrow: arrows[role],
      arrowColor: arrowColor(config, key),
      sign,
      role,
    };
  };
  return {
    title,
    layout: "mirrored",
    series: [side(up, spec.positive, 1), side(down, spec.negative, -1)],
    extras: socExtra(node === "battery" ? config.sources.batterySoc : undefined),
  };
}

/** The values a window draws below the power: in a period only those asked for there (L-20). */
/** A row's extra values as charts of their own (L-20, L-21). */
function extrasOf(indicators: NormalizedIndicators | undefined, hass?: HomeAssistant): Extra[] {
  return Object.entries(indicators?.slots ?? {})
    .map(([slot, ind]) => ({
      entity: ind.entity,
      // Named as the row names it: own label, "State of charge" for the
      // ring, else the entity's name or its id (L-20).
      label:
        ind.label ??
        (slot === "ring"
          ? undefined
          : ((hass?.states?.[ind.entity]?.attributes?.friendly_name as string | undefined) ??
            ind.entity)),
      percent:
        ind.percent === true ||
        (ind.min === 0 && ind.max === 100 && unitOf(hass, ind.entity) === "%"),
      inEnergy: indicators?.inEnergy ?? true,
    }))
    .concat(
      // Text values that are numbers get a chart of their own; words stand in
      // the row only (LZ-7, Markus 08.11.2026).
      (indicators?.values ?? [])
        .filter((value) => value.entity !== "" && numericEntity(hass, value.entity))
        .map((value) => ({
          entity: value.entity,
          label:
            value.prefix ??
            (hass?.states?.[value.entity]?.attributes?.friendly_name as string | undefined) ??
            value.entity,
          percent: unitOf(hass, value.entity) === "%",
          inEnergy: indicators?.inEnergy ?? true,
        })),
    );
}

function extrasShown(plan: Plan, energy: boolean): Extra[] {
  return (plan.extras ?? []).filter((e) => !energy || e.inEnergy !== false);
}

/** The battery's state of charge below its chart (DF-5). */
function socExtra(entity: string | undefined): Extra[] {
  return entity ? [{ entity, percent: true }] : [];
}

function unitOf(hass: HomeAssistant | undefined, entity: string): string | undefined {
  const unit = hass?.states?.[entity]?.attributes?.unit_of_measurement;
  return typeof unit === "string" ? unit : undefined;
}

/**
 * Readings as a stepped line: each holds until the next, the first from the
 * start of the range, the last up to now; an unavailable one is a gap.
 */
function held(
  samples: { t: number; v: number | null }[],
  from: number,
  now: number,
  scale: (v: number) => number,
): [number, number | null][] {
  const points = samples.map((s): [number, number | null] => [
    Math.max(s.t, from),
    s.v === null ? null : scale(s.v),
  ]);
  const last = points.at(-1);
  if (last && last[0] < now) points.push([now, last[1]]);
  return points;
}

/**
 * A held value repeated at each step between two readings (DF-5, Markus
 * 02.11.2026: the tooltip found only the next change, hours away). The state
 * holds until the next one - measured, not worked out (rule 8). Repeats
 * nothing it already has, so it can run again over its own result.
 */
export function filled(line: [number, number | null][], step: number): [number, number | null][] {
  const out: [number, number | null][] = [];
  for (const [k, point] of line.entries()) {
    out.push(point);
    const next = line[k + 1];
    if (!next || point[1] === null) continue;
    for (let t = Math.floor(point[0] / step) * step + step; t < next[0]; t += step) {
      out.push([t, point[1]]);
    }
    // Held right up to a gap, not one step short of it (review).
    if (next[1] === null && next[0] > point[0]) out.push([next[0], point[1]]);
  }
  return out;
}

/**
 * The state of charge as measured. Where the history no longer reaches (the
 * recorder keeps ten days by default), the hours before it as a band of their
 * smallest and largest value - measured extremes, never a mean (DF-5, ENT-13).
 */
async function socData(
  hass: HomeAssistant,
  entity: string,
  from: number,
  now: number,
  /** Hours, or days beside daily bars: hourly extremes over a month read as hairlines. */
  step: "hour" | "day" | "month" = "hour",
): Promise<SocData> {
  // A year: no line and no history, one band per month from the long-term
  // statistics (DF-5, Markus 10.12.2026: variant 2).
  if (step === "month") {
    const stats = (await hass.callWS({
      type: "recorder/statistics_during_period",
      start_time: new Date(from).toISOString(),
      end_time: new Date(now).toISOString(),
      statistic_ids: [entity],
      period: "month",
      types: ["min", "max"],
    })) as Record<string, { start: number; min: number | null; max: number | null }[]>;
    const band = (stats?.[entity] ?? [])
      .filter((r) => r.min !== null && r.max !== null)
      .map((r) => ({ start: r.start, min: r.min as number, max: r.max as number }));
    // Each value spans to the next one: the running month needs an end of its own.
    const last = band.at(-1);
    if (last && now > last.start) band.push({ ...last, start: now });
    return { line: [], band, last: undefined, step: 24 * HOUR };
  }
  // A past period ends before now: the history of the period itself (EM-17).
  const history = await fetchHistory(
    hass,
    [entity],
    Math.ceil((now - from) / 60_000),
    HISTORY_TIMEOUT_MS,
    now,
  );
  const samples = history[entity] ?? [];
  const spacing = step === "day" ? HOUR : FIVE_MINUTES;
  const line = filled(
    held(samples, from, now, (v) => v),
    spacing,
  );
  const last = samples.at(-1)?.t;
  const first = line[0]?.[0] ?? now;
  if (first - from <= HOUR) return { line, band: [], last, step: spacing };
  const stats = (await hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: new Date(from).toISOString(),
    end_time: new Date(first).toISOString(),
    statistic_ids: [entity],
    period: step,
    types: ["min", "max"],
  })) as Record<string, { start: number; min: number | null; max: number | null }[]>;
  const band = (stats?.[entity] ?? [])
    .filter((r) => r.min !== null && r.max !== null && r.start < first)
    .map((r) => ({ start: r.start, min: r.min as number, max: r.max as number }));
  return { line, band, last, step: spacing };
}

/** A tooltip's first line: the time, and from the live end on "reading" (DF-22). */
function headOf(
  point:
    | { value: [number, number | null]; axisValue?: unknown; axisValueLabel?: string }
    | undefined,
  live: number,
  hass: HomeAssistant,
): string {
  const label = point?.axisValueLabel ?? "";
  // Where the pointer is on the axis, not where one series' point happens to be.
  const at = typeof point?.axisValue === "number" ? point.axisValue : point?.value[0];
  return at !== undefined && at >= live ? `${label} · ${localize("detail.reading", hass)}` : label;
}

/** The plain tooltip of a stack or a sum: the time, then each series (DF-22). */
function plainTip(raw: unknown, live: number, hass: HomeAssistant, watts: (v: number) => string) {
  const points = (Array.isArray(raw) ? raw : [raw]) as {
    seriesName: string;
    value: [number, number | null];
    axisValue?: unknown;
    axisValueLabel?: string;
  }[];
  return tipLines([
    headOf(points[0], live, hass),
    ...points.map(
      (p) => `${p.seriesName}: ${typeof p.value[1] === "number" ? watts(p.value[1]) : "—"}`,
    ),
  ]);
}

/**
 * A tooltip of several lines. HA's chart renders what a formatter returns
 * with Lit, so a string's <br> would show as text - a template is needed.
 */
function tipLines(lines: (string | ReturnType<typeof html>)[]) {
  return html`${lines.map((line, i) => (i === 0 ? html`${line}` : html`<br />${line}`))}`;
}

/**
 * A figure the card adds up, at one five-minute start: each part turned as
 * the card turns it, a quiet one 0, a missing loud one a gap (DF-14, DF-17).
 */
function sumAt(parts: Part[], means: Map<number, number | null>[], t: number): number | null {
  let sum = 0;
  for (const [i, part] of parts.entries()) {
    const v = means[i].get(t);
    if (v === undefined || v === null) {
      if (part.quiet) continue;
      return null;
    }
    const own = part.invert ? -v : v;
    sum += part.minus ? -own : own;
  }
  return sum;
}

/** A value that rounds to zero at `digits` decimals, as a plain 0: no "−0" (K-7, DF-23). */
export function noNegativeZero(v: number, digits: number): number {
  return Math.abs(v) < 0.5 / 10 ** digits ? 0 : v;
}

/** One five-minute row of HA's statistics, in watts. */
interface StatRow5 {
  start: number;
  mean: number | null;
  min: number | null;
  max: number | null;
  /** A reading after the last five minutes, not a mean (DF-22). */
  live?: boolean;
  /** The last reading held up to now - moves along as the window grows. */
  held?: boolean;
}

const FIVE_MINUTES = 5 * 60_000;
/** The live end covers HA's lag, not a sensor gone quiet for longer (DF-22). */
const LIVE_MAX_MS = 15 * 60_000;

/** One live moment at most per this long: a 1 Hz sensor would bring hundreds (review). */
const LIVE_STEP_MS = 10_000;

/** A reading's factor to watts, as the card reads the node (K-8); undefined: not used. */
function wattsFactor(hass: HomeAssistant, entity: string): number | undefined {
  const unit = unitOf(hass, entity);
  if (unit) return POWER_UNITS[unit];
  return hass.states?.[entity]?.attributes?.device_class === "power" ? 1 : undefined;
}

/** Where the live end starts: the end of the latest five minutes, if recent (DF-22). */
function liveStart(rows: Record<string, StatRow5[]>, ids: string[], now: number) {
  const ends = ids.flatMap((id) => {
    const last = rows[id]?.at(-1);
    return last ? [last.start + FIVE_MINUTES] : [];
  });
  if (ends.length === 0) return undefined;
  const from = Math.max(...ends);
  return from < now && now - from <= LIVE_MAX_MS ? from : undefined;
}

/**
 * The time after HA's last five-minute row up to now, as the readings
 * themselves (DF-22). Only for a sensor whose own rows reach that far - one
 * without statistics, or gone quiet long ago, gets none. One common start,
 * the end of the latest row; at each moment one of them changed (at most one
 * per ten seconds, the latest), every such sensor with its last reading, or
 * a gap where there is none - so sums and stacks line up. In watts (K-8).
 */
export function liveEnd(
  hass: HomeAssistant,
  rows: Record<string, StatRow5[]>,
  history: Record<string, { t: number; v: number | null }[]>,
  from: number,
  now: number,
): Record<string, StatRow5[]> {
  const readings = new Map<string, { t: number; v: number | null }[]>();
  for (const [entity, own] of Object.entries(rows)) {
    const last = own.at(-1);
    if (!last || last.start + FIVE_MINUTES < now - LIVE_MAX_MS) continue;
    const factor = wattsFactor(hass, entity);
    const samples = factor === undefined ? [] : (history[entity] ?? []);
    readings.set(
      entity,
      samples.map((s) => ({
        t: s.t,
        v: s.v === null || factor === undefined ? null : s.v * factor,
      })),
    );
  }
  const latest = new Map<number, number>();
  for (const samples of readings.values()) {
    for (const { t } of samples) {
      if (t <= from || t >= now) continue;
      const slot = Math.floor((t - from) / LIVE_STEP_MS);
      latest.set(slot, Math.max(latest.get(slot) ?? t, t));
    }
  }
  const times = [...new Set([from, ...latest.values(), now])].sort((a, b) => a - b);
  const out = { ...rows };
  for (const [entity, samples] of readings) {
    let k = -1;
    const tail: StatRow5[] = times.map((t) => {
      while (k + 1 < samples.length && samples[k + 1].t <= t) k++;
      const v = k < 0 ? null : samples[k].v;
      return { start: t, mean: v, min: null, max: null, live: true, held: t === now };
    });
    out[entity] = [...out[entity], ...tail];
  }
  return out;
}

/**
 * A value below the power with its state now (DF-22): a reading taken since
 * the last one replaces what was held after it, the last is held up to now.
 */
function grown(
  data: SocData,
  state: { state: string; last_updated: string } | undefined,
  now: number,
): SocData {
  const step = data.step ?? FIVE_MINUTES;
  let last = data.last;
  // What was held to an earlier now goes: the grid and the next now hold it (review).
  let line = data.line.filter(([t]) => last === undefined || t <= last || t % step === 0);
  // A clock ahead of the browser's: the reading now, not never (review).
  const at = Math.min(now, Date.parse(state?.last_updated ?? ""));
  if (state && Number.isFinite(at) && (last === undefined || at > last)) {
    const value = Number.parseFloat(state.state);
    line = [...line.filter(([t]) => t < at), [at, Number.isFinite(value) ? value : null]];
    last = at;
  }
  const end = line.at(-1);
  if (end && end[0] < now) line = [...line, [now, end[1]]];
  return { ...data, line: filled(line, step), last };
}

/** Where the readings begin, if they do (DF-22). */
function liveFrom(rows: Record<string, StatRow5[]>): number {
  let from = Number.POSITIVE_INFINITY;
  for (const list of Object.values(rows)) {
    for (const r of list) if (r.live && r.start < from) from = r.start;
  }
  return from;
}

/** Five-minute mean, min and max per entity, in watts whatever the unit (DF-4). */
async function fiveMinutes(
  hass: HomeAssistant,
  ids: string[],
  from: number,
  now: number,
): Promise<Record<string, StatRow5[]>> {
  // Nothing to ask for - a rest with only extra values (L-21). HA refuses an
  // empty list of ids rather than answering with nothing.
  if (ids.length === 0) return {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error("EnerLens: five-minute statistics did not answer")),
      HISTORY_TIMEOUT_MS,
    );
  });
  try {
    const answer = await Promise.race([
      hass.callWS<Record<string, StatRow5[]>>({
        type: "recorder/statistics_during_period",
        start_time: new Date(from).toISOString(),
        end_time: new Date(now).toISOString(),
        statistic_ids: ids,
        period: "5minute",
        types: ["mean", "min", "max"],
        units: { power: "W" },
      }),
      timeout,
    ]);
    return answer ?? {};
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The mean of a figure the card adds up over a period, as the node takes it:
 * each sensor turned, a quiet one 0, a missing other one no figure (PV-3).
 */
/**
 * A side's own values before the card's start (DF-3): a main sensor's - a
 * signed one's balance - a PV source's or a consumer's; none for the house
 * and the rest, which begin with the card.
 */
function earlyOf(side: Series, layout: Plan["layout"], view?: EnergyView): EarlySeries | undefined {
  const early = view?.detail?.early;
  if (!early) return undefined;
  if (side.roles) {
    const [plus, less] = side.roles;
    const a = early.roles[plus];
    const b = less ? early.roles[less] : undefined;
    if (!a && !b) return undefined;
    const bars = new Map<number, EnergyBar>((a?.bars ?? []).map((x) => [x.start, { ...x }]));
    for (const bar of b?.bars ?? []) {
      const was = bars.get(bar.start);
      bars.set(bar.start, {
        start: bar.start,
        wh: (was?.wh ?? 0) - bar.wh,
        filledShare: Math.max(was?.filledShare ?? 0, bar.filledShare),
      });
    }
    const starts = [a?.since, b?.since].filter((t): t is number => t !== undefined);
    return {
      wh: (a?.wh ?? 0) - (b?.wh ?? 0),
      filledMs: Math.max(a?.filledMs ?? 0, b?.filledMs ?? 0),
      countedMs: Math.max(a?.countedMs ?? 0, b?.countedMs ?? 0),
      ...(starts.length > 0 ? { since: Math.min(...starts) } : {}),
      bars: [...bars.values()].sort((x, y) => x.start - y.start),
    };
  }
  if (layout === "mirrored") return early.roles[side.role];
  if (layout === "stacked" || layout === "single") return early.sources[side.entity];
  return undefined;
}

/** Filled and counted time of the card's own bars of a side (EM-11). */
function counted(bars: EnergyBar[]): { filledMs: number; countedMs: number } {
  let filledMs = 0;
  let countedMs = 0;
  for (const bar of bars) {
    filledMs += bar.filledMs ?? 0;
    countedMs += bar.countedMs ?? 0;
  }
  return { filledMs, countedMs };
}

function totalMean(parts: Part[], view?: EnergyView): number | null | undefined {
  if (!view) return undefined;
  let sum = 0;
  let known = false;
  for (const part of parts) {
    const mean = view.meanW(part.entity);
    if (mean === null) {
      if (part.quiet) continue;
      return null;
    }
    if (!part.minus) known = true;
    const own = part.invert ? -mean : mean;
    sum += part.minus ? -own : own;
  }
  // No source known at all: no figure, as the node shows none (PV-2).
  return known ? sum : null;
}

/** A part's mean in the card's sign: turned where it is inverted (PV-2). */
function turned(entity: string, parts: Part[] | undefined, view?: EnergyView) {
  const mean = view?.meanW(entity);
  if (mean === null || mean === undefined) return mean;
  return parts?.find((part) => part.entity === entity)?.invert ? -mean : mean;
}

/** A mean over the period as its energy, as the card writes it (EM-5). */
function energyOf(mean: number | null | undefined, view: EnergyView, hass: HomeAssistant) {
  return mean === null || mean === undefined
    ? "—"
    : formatEnergy(Math.max(0, mean * view.hours), hass);
}

export class EnerLensDetail extends LitElement {
  /** Set by HA's dialog manager, which keeps it current. */
  hass?: HomeAssistant;
  private _params?: DetailParams;
  private _open = false;
  private _period: EnergyPeriod | null = null;
  /** Opened in the power view: its own ranges (DF-4). */
  private _power = false;
  /** The last 24 hours first, as HA's own history (DF-4, Markus 27.10.2026). */
  private _range: PowerRange = "24h";
  private _view?: EnergyView;
  private _busy = false;
  private _ticket = 0;
  /**
   * The consumers the list showed when the figures were asked for: fetch,
   * drawing and header all take the rest from the same selection (DF-18).
   */
  private _shown: string[] = [];
  /**
   * The battery's charge was tapped: it first and large, the power below - in
   * the power view, where the node shows the charge (I-2, 01.11.2026).
   */
  private get _socFirst(): boolean {
    return this._params?.focus === "soc" && this._power;
  }

  /** The charge chart could not be had: the power stands alone (I-2). */
  private _socGone = false;

  /** The house with its consumers (DF-21): shown, on a log axis, what is picked. */
  private _withConsumers = false;
  private _log = false;
  private _picked = new Set<string>();
  private _pickedByHand = false;
  /** The picks are made anew: on opening and for another period (DF-21). */
  private _repick = true;
  /** Whether anything was drawn yet: a later failure keeps it up (DF-7). */
  private _loaded = false;
  private _chart?: ChartElement;
  /** One chart per value below the power (DF-5, DF-15). */
  private _extraCharts: (ChartElement | undefined)[] = [];
  /** What is drawn, kept to draw again in another theme (DF-6). */
  private _drawn?: {
    period: EnergyPeriod | null;
    range: PowerRange;
    power?: { range: { from: number; to: number }; rows: Record<string, StatRow5[]> };
    extras?: ({ data: SocData; min: number; max: number } | undefined)[];
  };
  /** The theme it was drawn in. */
  private _dark?: boolean;
  /** Opening more-info once the window is closed, the focus left to it (DF-7). */
  private _giveWayTo?: string;
  private _timer?: ReturnType<typeof setInterval>;

  static properties = {
    hass: { attribute: false },
    _params: { state: true },
    _open: { state: true },
    _period: { state: true },
    _range: { state: true },
    _view: { state: true },
    _busy: { state: true },
    _withConsumers: { state: true },
    _log: { state: true },
  };

  static styles = css`
    ha-adaptive-dialog {
      /* Room for a day of hourly bars (DF-3); a phone gets the sheet. */
      --ha-dialog-width-md: 760px;
    }
    .content {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      font: inherit;
      font-size: 13px;
      min-height: 32px;
      padding: 0 12px;
      border-radius: 16px;
      border: 1px solid var(--divider-color);
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .toggles {
      display: flex;
      gap: 6px;
    }
    .chip[aria-pressed="true"],
    .chip[aria-checked="true"] {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color);
    }
    .sums {
      display: flex;
      flex-wrap: wrap;
      column-gap: 20px;
    }
    .sum {
      font: inherit;
      font-size: 15px;
      background: none;
      border: none;
      padding: 4px 0;
      color: var(--primary-text-color);
      cursor: pointer;
      /* Arrow, name and figure stay together on a narrow screen (DF-11). */
      white-space: nowrap;
    }
    .sum b {
      font-weight: 500;
    }
    .sum.total {
      cursor: default;
    }
    .picks {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pick {
      font: inherit;
      font-size: 13px;
      min-height: 28px;
      padding: 0 10px;
      border-radius: 14px;
      border: 1px solid var(--divider-color);
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .pick[aria-pressed="true"] {
      color: var(--primary-text-color);
      border-color: var(--secondary-text-color);
    }
    .pick[aria-pressed="false"] .swatch {
      opacity: 0.35;
    }
    .swatch {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 2px;
      margin-right: 6px;
    }
    .sum.warn1 b {
      color: var(--el-warn1, #6b8aa6);
    }
    .sum.warn2 b,
    .late {
      color: var(--el-warn2, #c77c02);
    }
    .late {
      font-size: 13px;
    }
    .note {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    /* As big as the header's entries: it is a link like them (Markus 27.10.2026). */
    .soc-name {
      align-self: flex-start;
    }
    .charts {
      display: flex;
      flex-direction: column;
      min-height: 300px;
      transition: opacity 0.15s 0.15s;
    }
    .charts.busy,
    .sums.busy {
      opacity: 0.5;
    }
    .sums {
      transition: opacity 0.15s 0.15s;
    }
    .chart {
      display: block;
    }
    .loading {
      width: 32px;
      height: 32px;
      margin: 120px auto;
      border-radius: 50%;
      border: 3px solid var(--divider-color);
      border-top-color: var(--primary-color);
      animation: spin 0.9s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `;

  async showDialog(params: DetailParams): Promise<void> {
    // The manager reuses this element: nothing of a window before stays.
    clearInterval(this._timer);
    this._params = params;
    this._open = true;
    this._view = undefined;
    this._chart = undefined;
    this._extraCharts = [];
    this._drawn = undefined;
    this._busy = false;
    this._giveWayTo = undefined;
    this._loaded = false;
    this._socGone = false;
    this._withConsumers = false;
    this._log = false;
    this._picked = new Set();
    this._pickedByHand = false;
    this._repick = true;
    this._lines = [];
    this._lifted = undefined;
    this._houseSeries = undefined;
    window.addEventListener(CARD_GONE, this._onCardGone);
    const state = params.card.detailState();
    this._period = state?.period ?? null;
    this._power = this._period === null;
    this._range = rememberedRange(params.card.detailRange());
    void this._load();
    this._timer = setInterval(() => void this._load(), REFRESH_MS);
    await this.updateComplete;
  }

  private _onCardGone = (ev: Event): void => {
    if ((ev as CustomEvent).detail === this._params?.card) this.closeDialog();
  };

  /** Asked by the manager, e.g. for the back button. */
  closeDialog(): boolean {
    this._open = false;
    // Without HA's element nothing would report the close (tests, an old HA).
    if (!customElements.get("ha-adaptive-dialog")) this._closed();
    return true;
  }

  private _closed(): void {
    const params = this._params;
    if (!params) return;
    const origin = params.origin;
    window.removeEventListener(CARD_GONE, this._onCardGone);
    clearInterval(this._timer);
    this._timer = undefined;
    this._ticket++;
    this._params = undefined;
    this._open = false;
    this.dispatchEvent(
      new CustomEvent("dialog-closed", {
        detail: { dialog: DETAIL_NAME },
        bubbles: true,
        composed: true,
      }),
    );
    const giveWayTo = this._giveWayTo;
    this._giveWayTo = undefined;
    // Giving way: more-info after the close, and the focus stays with it.
    if (giveWayTo) openMoreInfo(params.card, giveWayTo);
    else origin?.focus();
  }

  private get _hass(): HomeAssistant | undefined {
    return this.hass ?? this._params?.card.hass;
  }

  /**
   * HA loads its chart element with its own charts. One hidden statistics
   * card pulls it in; without it in time, the window gives way (DF-7).
   */
  private async _chartReady(): Promise<boolean> {
    const tag = detailSetup.chartTag;
    if (customElements.get(tag)) return true;
    if (tag === "ha-chart-base") this._pullChart().catch((error) => console.warn(error));
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        customElements.whenDefined(tag).then(() => true),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), detailSetup.chartWaitMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async _pullChart(): Promise<void> {
    const helpers = await (
      window as unknown as {
        loadCardHelpers?: () => Promise<{ createCardElement: (c: unknown) => HTMLElement }>;
      }
    ).loadCardHelpers?.();
    const params = this._params;
    const state = params?.card.detailState();
    const entity =
      params?.entity ??
      (params && state ? planOf(params.node, state.config).series[0]?.entity : undefined);
    if (!helpers || !entity) return;
    const probe = helpers.createCardElement({
      type: "statistics-graph",
      entities: [entity],
      days_to_show: 1,
    }) as HTMLElement & { hass?: HomeAssistant };
    probe.hass = this._hass;
    probe.style.display = "none";
    this.renderRoot.appendChild(probe);
    await customElements.whenDefined("ha-chart-base");
    probe.remove();
  }

  /** The window cannot draw: the entity the target opened before (DF-7). */
  private _giveWay(): void {
    const params = this._params;
    if (!params) return;
    this._giveWayTo = params.entity;
    this.closeDialog();
  }

  /** Fetches the period shown; a later tap wins over a slower answer (DF-10). */
  private async _load(dim = false): Promise<void> {
    const params = this._params;
    const hass = this._hass;
    const state = params?.card.detailState();
    if (!params || !hass || !state) return;
    const ticket = ++this._ticket;
    // No growing on the old figures while new ones come (DF-22, review).
    this._loading = true;
    const current = () => ticket === this._ticket;
    // Dimmed while another period loads - not at the five-minute refresh (DF-10).
    if (dim) this._busy = true;
    try {
      // HA's chart element and the figures load at the same time: after a
      // reload the element comes only with the first chart (Markus: "leere
      // Seite", then the curves).
      const energy = !this._power && this._period;
      const range = this._powerRange(hass);
      this._shown = state.shown ?? [];
      const plan = planOf(params.node, state.config, hass, this._shown);
      const ids = [
        ...new Set([
          ...(plan.parts ?? plan.series).map((s) => s.entity),
          // The house with its consumers: theirs too (DF-21).
          // Fetched with the house, so the chip only redraws (review).
          ...(this._canShowConsumers(state.config)
            ? state.config.consumers.map((c) => c.entity)
            : []),
        ]),
      ];
      const figures = energy
        ? params.card.detailEnergy(energy)
        : fiveMinutes(hass, ids, range.from, Date.now());
      // The readings for the live end, asked for with the means (DF-22, review).
      const readings = energy
        ? undefined
        : fetchHistory(hass, ids, LIVE_MAX_MS / 60_000 + 2, HISTORY_TIMEOUT_MS);
      readings?.catch(() => undefined);
      // Not left unhandled while the chart element is waited for.
      figures.catch(() => undefined);
      const ready = await this._chartReady();
      if (!current()) return;
      if (!ready) {
        this._giveWay();
        return;
      }
      // The axis the state of charge follows: the bars', half a bar wider on
      // each side as the chart draws bars, or the power chart's (DF-5).
      let axis: { from: number; to: number; min: number; max: number } | undefined;
      let step: "hour" | "day" | "month" = "hour";
      const drawn: NonNullable<typeof this._drawn> = { period: this._period, range: this._range };
      if (energy) {
        const view = (await figures) as EnergyView;
        if (!current()) return;
        // A consumer's power without statistics: its more-info, not an empty window (DF-15).
        if (
          !this._loaded &&
          plan.layout === "single" &&
          view.meanW(plan.series[0]?.entity ?? "") === null
        ) {
          this._giveWay();
          return;
        }
        this._view = view;
        this._drawEnergy(view);
        const d = view.detail;
        if (d) {
          const half =
            (d.step === "hour" ? HOUR : d.step === "month" ? 30 * 24 * HOUR : 24 * HOUR) / 2;
          axis = { from: d.axisFrom, to: d.axisTo, min: d.axisFrom - half, max: d.axisTo + half };
          step = d.step;
        } else if (plan.series.length === 0) {
          // Only extra values (a rest with a calculated house, L-21): the period itself.
          axis = { from: view.from, to: view.to, min: view.from, max: view.to };
        }
      } else {
        const means = (await figures) as Record<string, StatRow5[]>;
        if (!current()) return;
        if (
          !this._loaded &&
          plan.layout === "single" &&
          !means[plan.series[0]?.entity ?? ""]?.length
        ) {
          if (!this._backTo24h()) this._giveWay();
          return;
        }
        // Never past the axis' end, taken when the load began (review).
        const now = Math.min(Date.now(), range.to);
        const from = liveStart(means, ids, now);
        let rows = means;
        if (from !== undefined && readings) {
          try {
            rows = liveEnd(hass, means, await readings, from, now);
          } catch (error) {
            // Without the readings, the means alone.
            console.warn(error);
          }
          if (!current()) return;
        }
        drawn.power = { range, rows };
        this._drawPower(range, rows);
        axis = { ...range, min: range.from, max: range.to };
      }
      const extras = extrasShown(plan, Boolean(energy));
      if (axis && extras.length > 0) {
        const to = Math.min(axis.to, Date.now());
        // One value that fails costs its own chart, not the window (review).
        const all = await Promise.allSettled(
          extras.map((e) => socData(hass, e.entity, axis.from, to, step)),
        );
        if (!current()) return;
        drawn.extras = all.map((r) =>
          r.status === "fulfilled" ? { data: r.value, min: axis.min, max: axis.max } : undefined,
        );
        all.forEach((r, i) => {
          if (r.status === "fulfilled") this._drawSoc(i, r.value, axis.min, axis.max);
          else {
            console.warn(r.reason);
            // The charge first, but it failed: the power alone, not waiting for it.
            if (i === 0) {
              this._socGone = true;
              this.requestUpdate();
            }
          }
        });
      }
      // Kept once its figures are shown: a range that fails is never the next start (DF-4).
      if (!energy && this._loaded && this._drawn?.range !== drawn.range) {
        params.card.keepDetailRange(drawn.range);
      }
      this._drawn = drawn;
      this._loaded = true;
      // The next growth ten seconds after these figures, not at once in
      // their first sweep - also on reopening and after the reload (DF-22).
      this._grownAt = Date.now();
      this._renew = false;
      this._renewed.clear();
    } catch (error) {
      console.warn(error);
      // The first answer failed: nothing to show, more-info instead (DF-7).
      if (current() && !this._loaded) {
        if (!this._backTo24h()) this._giveWay();
      }
      // A later one: the chips go back to what is still shown, so they never
      // name a period whose figures are not there (DF-3).
      else if (current() && this._drawn) {
        this._period = this._drawn.period;
        this._range = this._drawn.range;
        this._renew = false;
        this._renewed.clear();
      }
    } finally {
      if (current()) {
        this._busy = false;
        this._loading = false;
      }
    }
  }

  private _pick(period: EnergyPeriod): void {
    if (period === this._period) return;
    this._period = period;
    this._renew = true;
    this._renewed.clear();
    void this._load(true);
  }

  /**
   * A remembered range that brings nothing on opening (today just after
   * midnight, a failed answer): once more on 24 h before more-info (DF-4, DF-7).
   */
  private _backTo24h(): boolean {
    if (!this._power || this._range === "24h") return false;
    this._range = "24h";
    void this._load();
    return true;
  }

  private _pickRange(range: PowerRange): void {
    if (range === this._range) return;
    this._range = range;
    this._repick = true;
    this._renew = true;
    this._renewed.clear();
    void this._load(true);
  }

  /**
   * Another period gets new chart elements: handed new figures, the chart
   * would morph thousands of old points into the new ones (Markus: "eine
   * seltsame verzerrte Darstellung"). The old ones stay until then (DF-10).
   */
  private _renew = false;
  private _renewed = new Set<string>();

  /** Today from midnight to midnight, the others back from now (DF-4). */
  private _powerRange(hass: HomeAssistant): { from: number; to: number } {
    const now = Date.now();
    if (this._range !== "today") return { from: now - POWER_RANGES[this._range] * HOUR, to: now };
    const tz = timeZoneOf(hass);
    const from = periodStart("today", now, tz, firstWeekday(hass));
    return { from, to: periodEnd("today", from, now, tz) };
  }

  /**
   * The two sensors as Home Assistant's own history shows power: the
   * five-minute mean as a line, the band from the smallest to the largest
   * reading around it - so no peak gets lost (DF-4, Markus 26.10.2026). The
   * second side below zero; the recorder hands watts whatever the unit (K-8).
   */
  private _drawPower(range: { from: number; to: number }, rows: Record<string, StatRow5[]>): void {
    const params = this._params;
    const hass = this._hass;
    const state = params?.card.detailState();
    if (!params || !hass || !state) return;
    const plan = planOf(params.node, state.config, hass, this._shown);
    if (this._houseWithConsumers(state.config)) {
      this._drawHouse(plan, range, rows);
      return;
    }
    if (plan.layout === "total" && plan.parts) {
      this._drawTotal(plan, plan.parts, range, rows);
      return;
    }
    if (plan.layout === "stacked" && plan.parts) {
      this._drawStacked(plan, plan.parts, range, rows);
      return;
    }
    const sides = plan.series;
    const power = state.config.power;
    const live = liveFrom(rows);
    const mirrored = plan.layout === "mirrored";
    // A mirrored pair's lower half has no minus (DF-3); anything else keeps its sign.
    const watts = (v: number) =>
      mirrored ? formatPower(Math.abs(v), hass, power) : formatSignedPower(v, hass, power);
    const series = sides.flatMap((side) => {
      // Turned where the card turns it: the largest reading becomes the smallest.
      const own = (rows[side.entity] ?? []).map((r) =>
        side.invert
          ? {
              ...r,
              mean: r.mean === null ? null : -r.mean,
              min: r.max === null ? null : -r.max,
              max: r.min === null ? null : -r.min,
            }
          : r,
      );
      const color = this._paint(side.color);
      // Mirrored, the band's lower edge is the largest reading.
      const signed = (v: number) => (v === 0 ? 0 : side.sign * v);
      const low = (r: StatRow5) =>
        r.min === null || r.max === null ? null : side.sign > 0 ? r.min : signed(r.max);
      const band = { stack: `band-${side.role}`, stackStrategy: "all", showSymbol: false };
      // Every series with an id, as the line: HA's chart keeps a series across
      // new figures only by its id; one without is made anew and sweeps in
      // again from the left at every growth (DF-22, Markus 05.11.2026).
      return [
        {
          ...band,
          // With the role: a pair of one sensor stays two bands (review).
          id: `${side.entity}|${side.role}|low`,
          name: `${side.role}-low`,
          type: "line",
          lineStyle: { opacity: 0 },
          data: own.map((r) => [r.start, low(r)]),
        },
        {
          ...band,
          id: `${side.entity}|${side.role}|span`,
          name: `${side.role}-span`,
          type: "line",
          lineStyle: { opacity: 0 },
          areaStyle: { color, opacity: 0.2 },
          data: own.map((r) => [r.start, r.min === null || r.max === null ? null : r.max - r.min]),
        },
        {
          id: side.entity,
          name: side.name,
          type: "line",
          showSymbol: false,
          lineStyle: { width: 1.5 },
          itemStyle: { color },
          data: own.map((r) => [r.start, r.mean === null ? null : signed(r.mean)]),
        },
      ];
    });
    const chart = this._chartFor("_chart", "power");
    chart.options = {
      xAxis: { type: "time", min: range.from, max: range.to },
      yAxis: { type: "value", minInterval: axisStepW(power), axisLabel: { formatter: watts } },
      legend: { show: false },
      grid: { left: 64, right: 16, top: 16, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        // Inside the chart: the dialog's edge cuts off what reaches past it.
        confine: true,
        // Each side as its mean and its range, not as the stacked band (DF-4).
        formatter: (raw: unknown) => {
          const points = (Array.isArray(raw) ? raw : [raw]) as {
            seriesName: string;
            value: [number, number | null];
            axisValueLabel?: string;
          }[];
          const at = (name: string) => points.find((p) => p.seriesName === name)?.value[1];
          const lines = sides.map((side) => {
            const mean = at(side.name);
            const low = at(`${side.role}-low`);
            const span = at(`${side.role}-span`);
            if (mean === undefined || mean === null) return `${side.name}: —`;
            if (low === undefined || low === null || span === undefined || span === null) {
              return `${side.name}: ${watts(mean)}`;
            }
            // Smallest first, also on the mirrored side.
            const [a, b] = mirrored
              ? [Math.abs(low), Math.abs(low + span)].sort((x, y) => x - y)
              : [low, low + span];
            return `${side.name}: ${watts(mean)} (${watts(a)} – ${watts(b)})`;
          });
          return tipLines([headOf(points[0], live, hass), ...lines]);
        },
      },
    };
    chart.data = series;
    this.requestUpdate();
  }

  /** The house window can show its consumers: power view of a measured house (DF-21). */
  private _canShowConsumers(config: Config): boolean {
    return this._params?.node === "house" && this._power && config.sources.house.kind === "single";
  }

  private _houseWithConsumers(config: Config): boolean {
    return this._withConsumers && this._canShowConsumers(config);
  }

  /**
   * The house as a line with each picked consumer as a line of its own on
   * its axis - not stacked, a peak stays with its device - and the rest as
   * its row has it (DF-21, DF-18). Picked, until one picks by hand: who ran
   * in the period, up to the threshold of his row; and the rest.
   */
  private _drawHouse(
    plan: Plan,
    range: { from: number; to: number },
    rows: Record<string, StatRow5[]>,
  ): void {
    const hass = this._hass;
    const state = this._params?.card.detailState();
    const own = plan.series[0];
    const house = state?.config.sources.house;
    if (!hass || !state || !own || house?.kind !== "single") return;
    const config = state.config;
    const parts: Part[] = plan.parts ?? [
      { entity: house.entity, invert: house.invert, quiet: false },
    ];
    const meansOf = (entity: string) => new Map((rows[entity] ?? []).map((r) => [r.start, r.mean]));
    const starts = [
      ...new Set(
        [...parts.map((p) => p.entity), ...config.consumers.map((c) => c.entity)].flatMap((e) =>
          (rows[e] ?? []).map((r) => r.start),
        ),
      ),
    ].sort((a, b) => a - b);
    const houseMeans = parts.map((p) => meansOf(p.entity));
    const live = liveFrom(rows);
    const restParts: Part[] = [
      ...parts,
      ...this._shown.map((entity) => ({ entity, invert: false, quiet: true, minus: true })),
    ];
    const restMeans = restParts.map((p) => meansOf(p.entity));
    const lines: { id: string; name: string; color: string; values: (number | null)[] }[] = [
      ...config.consumers.map((c) => {
        const m = meansOf(c.entity);
        return {
          id: c.key,
          name:
            c.name ??
            (hass.states?.[c.entity]?.attributes?.friendly_name as string | undefined) ??
            c.entity,
          color: c.color,
          values: starts.map((t) => m.get(t) ?? null),
        };
      }),
      {
        id: REST_PICK,
        name: config.list.restLabel || localize("list.rest", hass),
        color: "var(--secondary-text-color)",
        values: starts.map((t) => sumAt(restParts, restMeans, t)),
      },
    ];
    if (this._repick && !this._pickedByHand) {
      this._repick = false;
      this._picked = new Set([
        ...config.consumers
          .filter((c, i) => {
            // Picked by the means, not by a moment's reading (DF-22, review).
            const peak = Math.max(
              ...lines[i].values.map((v, k) =>
                v === null || starts[k] >= live ? Number.NEGATIVE_INFINITY : v,
              ),
            );
            return peak >= (c.minW ?? config.minConsumerW);
          })
          .map((c) => c.key),
        REST_PICK,
      ]);
    }
    this._lines = lines;
    const houseValues = starts.map((t) => sumAt(parts, houseMeans, t));
    const watts = (v: number) => formatSignedPower(v, hass, config.power);
    const log = this._log;
    // A log axis cannot show 0: below 1 W a value lies on its lowest line,
    // called "0 W" - a mark, the tooltip keeps the reading (DF-21, rule 8).
    const drawn = (v: number | null) => (v !== null && log && v < LOG_FLOOR ? LOG_FLOOR : v);
    // Worked out once per drawing: picking and pointing only hand the
    // chart new series, not the whole computation again (review).
    const paints = new Map(lines.map((l) => [l.id, this._paint(l.color)]));
    const housePaint = this._paint(own.color);
    const points = new Map(lines.map((l) => [l.id, starts.map((t, k) => [t, drawn(l.values[k])])]));
    const housePoints = starts.map((t, k) => [t, drawn(houseValues[k])]);
    const picked = () => lines.filter((l) => this._picked.has(l.id));
    const line = (id: string, name: string, paint: string, data: unknown[], width: number) => {
      // A pick pointed at lifts its line, the others fade. Done here, not by
      // ECharts' emphasis: that also caught a finger moving over the chart
      // for the tooltip, and a tap on a pick left every line faded (iPhone).
      // Only a line that is drawn lifts; pointing at another fades nothing.
      const lifted =
        this._lifted !== undefined && this._picked.has(this._lifted) ? this._lifted : undefined;
      const faded = lifted !== undefined && lifted !== id;
      return {
        id,
        name,
        type: "line",
        showSymbol: false,
        lineStyle: { width: lifted === id ? width + 1 : width, opacity: faded ? 0.15 : 1 },
        itemStyle: { color: paint },
        emphasis: { disabled: true },
        data,
      };
    };
    this._houseSeries = () => [
      ...picked().map((l) =>
        line(l.id, l.name, paints.get(l.id) ?? l.color, points.get(l.id) ?? [], 1.2),
      ),
      { ...line(own.entity, own.name, housePaint, housePoints, 2), z: 10 },
    ];
    const chart = this._chartFor("_chart", "power");
    chart.options = {
      xAxis: { type: "time", min: range.from, max: range.to },
      yAxis: log
        ? {
            type: "log",
            logBase: 10,
            min: LOG_FLOOR,
            axisLabel: { formatter: uniqueLabels((v) => watts(v <= LOG_FLOOR ? 0 : v)) },
          }
        : {
            type: "value",
            // Down only as far as the lowest reading: ECharts would round a
            // standby's -9 W to -1000 W.
            // Rounded down to a figure the labels can tell from the line next
            // to it: -4 W would read "0,00 kW" beside 0 (DF-23).
            min: (v: { min: number }) => {
              const low = Math.min(0, v.min);
              const step = labelStepW(low, config.power);
              return Math.floor(low / step) * step;
            },
            minInterval: axisStepW(config.power),
            axisLabel: { formatter: watts },
          },
      legend: { show: false },
      grid: { left: 64, right: 16, top: 16, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        confine: true,
        // The house, then the picked ones by size - their readings, not the axis' marks.
        formatter: (raw: unknown) => {
          const points = (Array.isArray(raw) ? raw : [raw]) as {
            value: [number, number | null];
            axisValueLabel?: string;
          }[];
          const k = starts.indexOf(points[0]?.value[0] ?? Number.NaN);
          const total = k < 0 ? null : houseValues[k];
          const rest = picked()
            .map((l) => ({ name: l.name, v: k < 0 ? null : l.values[k] }))
            .filter((l): l is { name: string; v: number } => l.v !== null)
            .sort((a, b) => b.v - a.v)
            .map((l) => `${l.name}: ${watts(l.v)}`);
          return tipLines([
            headOf(points[0], live, hass),
            html`<b>${plan.series[0]?.name}: ${total === null ? "—" : watts(total)}</b>`,
            ...rest,
          ]);
        },
      },
    };
    chart.data = this._houseSeries();
    this.requestUpdate();
  }

  /** The house window's series as picked and pointed at now (DF-21). */
  private _houseSeries?: () => unknown[];

  /** New series only: the picks or the line pointed at changed. */
  private _reseries(): void {
    if (this._chart && this._houseSeries) this._chart.data = this._houseSeries();
    this.requestUpdate();
  }

  /** Every line the house window can show, for its picks (DF-21). */
  private _lines: { id: string; name: string; color: string }[] = [];

  private _toggleConsumers(): void {
    this._withConsumers = !this._withConsumers;
    // A period still loading draws it when its figures are there - the old
    // period's would pick from the wrong hours (review).
    if (this._renew) return;
    // Another drawing: a new element, not the old curves morphed into it.
    this._renew = true;
    this._renewed.clear();
    this._redrawPower();
    this._renew = false;
    this._renewed.clear();
  }

  private _toggleLog(): void {
    this._log = !this._log;
    this._redrawPower();
  }

  private _pickLines(ids: Iterable<string>): void {
    this._picked = new Set(ids);
    this._pickedByHand = true;
    this._reseries();
  }

  private _redrawPower(): void {
    const power = this._drawn?.power;
    if (power) this._drawPower(power.range, power.rows);
  }

  /** Pointing at a pick lifts its line (DF-21). */
  private _lifted?: string;

  private _lift(id: string, on: boolean): void {
    const next = on ? id : this._lifted === id ? undefined : this._lifted;
    if (next === this._lifted) return;
    this._lifted = next;
    this._reseries();
  }

  private _renderToggles(config: Config) {
    const hass = this._hass;
    if (!hass || !this._canShowConsumers(config)) return nothing;
    return html`<span class="toggles">
      <button
        class="chip toggle"
        data-toggle="consumers"
        aria-pressed=${this._withConsumers ? "true" : "false"}
        @click=${() => this._toggleConsumers()}
      >${localize("detail.consumers", hass)}</button>
      ${
        this._withConsumers
          ? html`<button
              class="chip toggle"
              data-toggle="log"
              aria-pressed=${this._log ? "true" : "false"}
              @click=${() => this._toggleLog()}
            >${localize("detail.log", hass)}</button>`
          : nothing
      }
    </span>`;
  }

  private _renderPicks(config: Config) {
    const hass = this._hass;
    if (!hass || !this._houseWithConsumers(config) || this._lines.length === 0) return nothing;
    return html`<div class="picks" role="group" aria-label=${localize("detail.picks", hass)}>
      ${this._lines.map((l) => {
        const on = this._picked.has(l.id);
        return html`<button
          class="pick"
          data-key=${l.id}
          aria-pressed=${on ? "true" : "false"}
          @click=${() => {
            const next = new Set(this._picked);
            if (on) next.delete(l.id);
            else next.add(l.id);
            this._pickLines(next);
          }}
          @pointerenter=${(ev: PointerEvent) => ev.pointerType === "mouse" && this._lift(l.id, true)}
          @pointerleave=${(ev: PointerEvent) => ev.pointerType === "mouse" && this._lift(l.id, false)}
          @focus=${(ev: FocusEvent) =>
            (ev.currentTarget as HTMLElement).matches(":focus-visible") && this._lift(l.id, true)}
          @blur=${() => this._lift(l.id, false)}
        ><span class="swatch" style="background:${l.color}"></span>${l.name}</button>`;
      })}
      <button class="pick all" @click=${() => this._pickLines(this._lines.map((l) => l.id))}>
        ${localize("detail.all", hass)}
      </button>
      <button class="pick none" @click=${() => this._pickLines([])}>
        ${localize("detail.none", hass)}
      </button>
    </div>`;
  }

  /**
   * The parts of a sum stacked, each its five-minute mean turned as the card
   * turns it, a quiet one 0 - their top the node's figure - and the sum as a
   * thin grey line (DF-13, Markus: "mit dünner grauen Summenlinie"). No band.
   */
  private _drawStacked(
    plan: Plan,
    parts: Part[],
    range: { from: number; to: number },
    rows: Record<string, StatRow5[]>,
  ): void {
    const hass = this._hass;
    const state = this._params?.card.detailState();
    if (!hass || !state) return;
    const means = parts.map(
      (part) => new Map((rows[part.entity] ?? []).map((r) => [r.start, r.mean])),
    );
    const starts = [...new Set(means.flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
    const live = liveFrom(rows);
    const own = parts.map((part, i) =>
      starts.map((t) => {
        const v = means[i].get(t);
        // A quiet source writes no five minutes: 0. A reading not to be had is a gap (DF-22).
        if (v === undefined) return 0;
        if (v === null) return t >= live ? null : 0;
        return part.invert ? -v : v;
      }),
    );
    const watts = (v: number) => formatSignedPower(v, hass, state.config.power);
    const grey = this._paint("var(--secondary-text-color)");
    const chart = this._chartFor("_chart", "power");
    chart.options = {
      xAxis: { type: "time", min: range.from, max: range.to },
      yAxis: {
        type: "value",
        minInterval: axisStepW(state.config.power),
        axisLabel: { formatter: watts },
      },
      legend: { show: false },
      grid: { left: 64, right: 16, top: 16, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        confine: true,
        // In its sign: a source's standby below zero shows as such; "reading" at the live end.
        formatter: (raw: unknown) => plainTip(raw, live, hass, watts),
      },
    };
    chart.data = [
      ...plan.series.map((side, i) => {
        const color = this._paint(side.color);
        return {
          id: side.entity,
          name: side.name,
          type: "line",
          stack: "pv",
          showSymbol: false,
          lineStyle: { width: 0 },
          itemStyle: { color },
          areaStyle: { color, opacity: 0.85 },
          data: starts.map((t, k) => [t, own[i][k]]),
        };
      }),
      {
        id: "sum",
        name: plan.title,
        type: "line",
        showSymbol: false,
        z: 10,
        lineStyle: { width: 0.8, color: grey },
        itemStyle: { color: grey },
        data: starts.map((t, k) => [
          t,
          own.some((v) => v[k] === null) ? null : own.reduce((sum, v) => sum + (v[k] as number), 0),
        ]),
      },
    ];
    this.requestUpdate();
  }

  /**
   * A figure the card adds up, as one line: each five minutes the parts'
   * means, turned as the card turns them, a quiet part 0 - as the node counts
   * it (DF-14, DF-17). No band: the span of a sum cannot be told from the
   * spans of its parts.
   */
  private _drawTotal(
    plan: Plan,
    parts: Part[],
    range: { from: number; to: number },
    rows: Record<string, StatRow5[]>,
  ): void {
    const hass = this._hass;
    const state = this._params?.card.detailState();
    const own = plan.series[0];
    if (!hass || !state || !own) return;
    const means = parts.map(
      (part) => new Map((rows[part.entity] ?? []).map((r) => [r.start, r.mean])),
    );
    const starts = [...new Set(means.flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
    const live = liveFrom(rows);
    const data = starts.map((t): [number, number | null] => [t, sumAt(parts, means, t)]);
    const watts = (v: number) => formatSignedPower(v, hass, state.config.power);
    const color = this._paint(own.color);
    const chart = this._chartFor("_chart", "power");
    chart.options = {
      xAxis: { type: "time", min: range.from, max: range.to },
      yAxis: {
        type: "value",
        minInterval: axisStepW(state.config.power),
        axisLabel: { formatter: watts },
      },
      legend: { show: false },
      grid: { left: 64, right: 16, top: 16, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        confine: true,
        // In its sign: a source's standby below zero shows as such; "reading" at the live end.
        formatter: (raw: unknown) => plainTip(raw, live, hass, watts),
      },
    };
    chart.data = [
      {
        id: own.entity,
        name: own.name,
        type: "line",
        showSymbol: false,
        // A line in the node's colour, as grid and battery draw their means
        // (Markus 27.10.2026: "keine Füllung unter der Kurve").
        lineStyle: { width: 1.5 },
        itemStyle: { color },
        data,
      },
    ];
    this.requestUpdate();
  }

  /**
   * A value in a chart of its own below, on the same axis (DF-5): the state of
   * charge on 0..100 %, any other extra value on an axis of its own data, in
   * its own unit (DF-15, L-20).
   */
  private _drawSoc(index: number, data: SocData, min: number, max: number): void {
    const hass = this._hass;
    if (!hass) return;
    const params = this._params;
    const state = params?.card.detailState();
    const own = params && state ? planOf(params.node, state.config, hass, this._shown) : undefined;
    const extra = own ? extrasShown(own, !this._power)[index] : undefined;
    if (!extra) return;
    // In the tooltip under its own name, where it has one (issue #31).
    const name = extra.label || localize("detail.soc", hass);
    const line = this._paint("var(--secondary-text-color)");
    const fill = this._paint("var(--divider-color)");
    const unit = extra.percent ? "%" : unitOf(hass, extra.entity);
    const number = new Intl.NumberFormat(localeFor(hass), { maximumFractionDigits: 1 });
    const percent = (v: number) =>
      extra.percent
        ? `${Math.round(v)} %`
        : `${number.format(noNegativeZero(v, 1))}${unit ? ` ${unit}` : ""}`;
    const series: Record<string, unknown>[] = [];
    if (data.band.length > 0) {
      // Lower edge, then the span above it, stacked: the area between is the
      // hour's range - measured extremes, never a mean (ENT-13).
      // Ids as in the power chart (DF-22): kept at every growth, not swept in
      // anew. Tied to the entity: another value in this place is new.
      series.push(
        {
          id: `${extra.entity}|min`,
          name: "min",
          // Under the line even when the band comes on a later load: a kept
          // series keeps its place, a new one goes on top (review).
          z: 1,
          type: "line",
          stack: "band",
          step: "end",
          showSymbol: false,
          lineStyle: { opacity: 0 },
          data: data.band.map((b) => [b.start, b.min]),
        },
        {
          id: `${extra.entity}|max`,
          name: "max",
          z: 1,
          type: "line",
          stack: "band",
          step: "end",
          showSymbol: false,
          lineStyle: { opacity: 0 },
          areaStyle: { color: line, opacity: 0.25 },
          data: data.band.map((b) => [b.start, b.max - b.min]),
        },
      );
    }
    series.push({
      id: extra.entity,
      name,
      type: "line",
      step: "end",
      showSymbol: false,
      lineStyle: { width: 1.5, color: line },
      itemStyle: { color: line },
      areaStyle: { color: fill, opacity: 0.6 },
      data: data.line,
    });
    const chart = this._extraChart(index);
    // The charge tapped: it first and large, the power small below (I-2).
    chart.height = index === 0 && this._socFirst ? "300px" : "160px";
    if (index === 0 && this._socFirst && this._chart) this._chart.height = "160px";
    chart.options = {
      xAxis: { type: "time", min, max },
      yAxis: extra.percent
        ? {
            type: "value",
            min: 0,
            max: 100,
            // Large on top, the charge tapped: steps of 10; small below: 25
            // (Markus 01.11.2026).
            interval: index === 0 && this._socFirst ? 10 : 25,
            axisLabel: { formatter: percent },
          }
        : {
            type: "value",
            scale: true,
            splitNumber: 2,
            // No line finer than the one decimal the labels show (DF-23).
            minInterval: 0.1,
            axisLabel: { formatter: percent },
          },
      legend: { show: false },
      grid: { left: this._power ? 64 : 48, right: 16, top: 12, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        // Inside the chart: the dialog's edge cuts off what reaches past it.
        confine: true,
        // The band reads as its range, not as the stacked span (DF-5).
        formatter: (raw: unknown) => {
          const points = (Array.isArray(raw) ? raw : [raw]) as {
            seriesId?: string;
            value: [number, number | null];
            axisValueLabel?: string;
          }[];
          // By id, not by name: a value labelled "min" or "max" is its own.
          const at = (id: string) => points.find((p) => p.seriesId === id)?.value[1];
          const low = at(`${extra.entity}|min`);
          const span = at(`${extra.entity}|max`);
          const own = at(extra.entity);
          const value =
            own !== undefined && own !== null
              ? percent(own)
              : low !== undefined && low !== null && span !== undefined && span !== null
                ? `${percent(low)} – ${percent(low + span)}`
                : "—";
          return tipLines([points[0]?.axisValueLabel ?? "", `${name}: ${value}`]);
        },
      },
    };
    chart.data = series;
    this.requestUpdate();
  }

  /** Set while the window passes a zoom on, so the echo it raises is ignored. */
  private _zoomFollowing = false;

  /**
   * Zoom one chart, zoom them all: the power and the values below share the
   * time axis (DF-5), so a zoom in one moves the others to the same times. By
   * time, not percent - with bars the axes differ by half a bar. HA's chart
   * announces a window set from outside as well (its "silent" does not reach
   * ECharts); that echo is ignored, and a chart already there is left alone.
   */
  private _onZoom = (ev: Event): void => {
    if (this._zoomFollowing) return;
    const source = ev.target as ChartElement;
    const span = zoomOf(source);
    if (!span) return;
    const whole = isWhole(span);
    const others = [this._chart, ...this._extraCharts].filter(
      (c): c is ChartElement => c !== undefined && c !== source,
    );
    this._zoomFollowing = true;
    try {
      for (const chart of others) {
        const own = zoomOf(chart);
        if (whole) {
          if (!own || !isWhole(own))
            chartOf(chart)?.dispatchAction({ type: "dataZoom", start: 0, end: 100, ...AT_ONCE });
        } else if (
          span.startValue !== undefined &&
          span.endValue !== undefined &&
          !(
            own?.startValue !== undefined &&
            own.endValue !== undefined &&
            Math.abs(own.startValue - span.startValue) < ZOOM_SAME_MS &&
            Math.abs(own.endValue - span.endValue) < ZOOM_SAME_MS
          )
        ) {
          chartOf(chart)?.dispatchAction({
            type: "dataZoom",
            startValue: span.startValue,
            endValue: span.endValue,
            ...AT_ONCE,
          });
        }
      }
    } finally {
      this._zoomFollowing = false;
    }
  };

  /** The chart of the index-th value below the power, made once like the others. */
  private _extraChart(index: number): ChartElement {
    const slot = `_extra${index}`;
    if (this._renew && !this._renewed.has(slot)) {
      this._renewed.add(slot);
      this._extraCharts[index] = undefined;
    }
    const chart =
      this._extraCharts[index] ?? (document.createElement(detailSetup.chartTag) as ChartElement);
    chart.className = "chart soc";
    chart.hass = this._hass;
    this._extraCharts[index] = chart;
    return chart;
  }

  /** The chart element of a slot, made once and then only given new figures. */
  private _chartFor(slot: "_chart", kind: string): ChartElement {
    if (this._renew && !this._renewed.has(slot)) {
      this._renewed.add(slot);
      this[slot] = undefined;
    }
    const chart = this[slot] ?? (document.createElement(detailSetup.chartTag) as ChartElement);
    chart.className = `chart ${kind}`;
    chart.hass = this._hass;
    // Small below the charge - large while there is no charge chart (review).
    chart.height = this._socFirst && this._extraCharts[0] ? "160px" : "300px";
    this[slot] = chart;
    return chart;
  }

  /** A colour as the canvas needs it - the browser resolves the theme (DF-6). */
  private _paint(value: string): string {
    const probe = document.createElement("span");
    probe.style.color = value;
    this.renderRoot.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    if (resolved && !resolved.includes("var(")) return resolved;
    return swatchHex(value) ?? value;
  }

  private _drawEnergy(view: EnergyView): void {
    const params = this._params;
    const hass = this._hass;
    const state = params?.card.detailState();
    const detail = view.detail;
    if (!params || !hass || !state || !detail) return;
    const tz = timeZoneOf(hass);
    const plan = planOf(params.node, state.config, hass, this._shown);
    const sides = plan.series;
    // The card's own sum, bucket by bucket: the house's bars and those of the
    // sources past its meter, already turned (DF-14, DF-17).
    const barsOf = (side: Series): EnergyBar[] => {
      if (side.roles) {
        // A main sensor: the card's own bars, a signed one's balance (DF-20).
        const [plus, less] = side.roles;
        const out = new Map<number, EnergyBar>(
          (detail.bars[plus] ?? []).map((b) => [b.start, { ...b }]),
        );
        for (const bar of less ? (detail.bars[less] ?? []) : []) {
          const was = out.get(bar.start);
          out.set(bar.start, {
            start: bar.start,
            wh: (was?.wh ?? 0) - bar.wh,
            filledShare: Math.max(was?.filledShare ?? 0, bar.filledShare),
          });
        }
        return [...out.values()];
      }
      if (plan.layout === "stacked" || plan.layout === "single") {
        return detail.entityBars[side.entity] ?? [];
      }
      if (plan.layout !== "total" || !plan.parts) return detail.bars[side.role] ?? [];
      const sum = new Map<number, EnergyBar>();
      // Buckets the house has a bar for: elsewhere a gap, never a bar of the
      // other parts alone (DF-8, DF-18).
      let held: Set<number> | undefined;
      for (const part of plan.parts) {
        const found =
          part.entity === side.entity ? detail.bars[side.role] : detail.entityBars[part.entity];
        // The house without statistics: no bars, as its figure is "—" (DF-8).
        if (!found && !part.quiet) return [];
        const own = found ?? [];
        if (!part.quiet) held = new Set(own.map((bar) => bar.start));
        for (const bar of own) {
          const was = sum.get(bar.start);
          sum.set(bar.start, {
            start: bar.start,
            wh: (was?.wh ?? 0) + (part.minus ? -bar.wh : bar.wh),
            filledShare: Math.max(was?.filledShare ?? 0, bar.filledShare),
          });
        }
      }
      return [...sum.values()].filter((bar) => !held || held.has(bar.start));
    };
    // Every bucket of the axis, the ones without figures empty: a single bar
    // would otherwise make the chart widen its axis around it.
    const starts: number[] = [];
    for (let t = detail.axisFrom; t < detail.axisTo; ) {
      starts.push(t);
      t =
        detail.step === "hour"
          ? t + HOUR
          : detail.step === "month"
            ? bucketStart(t + 32 * 24 * HOUR, "month", tz)
            : bucketStart(t + 36 * HOUR, "day", tz);
    }
    const series = sides.map((side) => {
      const bars = new Map<number, EnergyBar>(barsOf(side).map((b) => [b.start, b]));
      return {
        id: side.entity,
        name: side.name,
        type: "bar",
        stack: "pair",
        barMaxWidth: 28,
        itemStyle: { color: this._paint(side.color), borderRadius: 2 },
        data: starts.map((t, i) => {
          const bar = bars.get(t);
          const middle = t + ((starts[i + 1] ?? detail.axisTo) - t) / 2;
          if (!bar) return [middle, null];
          // A pair's halves never below zero, as the card shows them (model,
          // A-2); anything else as it is, or the bars would no longer add up
          // to the figure above them (DF-17).
          const wh = plan.layout === "mirrored" ? Math.max(0, bar.wh) : bar.wh;
          const point: [number, number] = [middle, (side.sign * wh) / 1000];
          // Below zero in its own colour: export or charging (DF-20).
          const below = side.downColor && wh < 0 ? { color: this._paint(side.downColor) } : {};
          // Filled in from neighbouring values: paler, as the node's warning (EM-11).
          const pale = warnTier(bar.filledShare) > 0 ? { opacity: 0.45 } : {};
          return Object.keys(below).length || Object.keys(pale).length
            ? { value: point, itemStyle: { ...below, ...pale } }
            : point;
        }),
      };
    });
    // Each sensor's own bars before the card's start: grey, measured but not
    // in the card's figure (DF-3). Stacked on the side's, so a bucket the
    // start falls in shows both parts.
    const grey = this._paint("var(--disabled-text-color, #bdbdbd)");
    for (const side of sides) {
      const own = earlyOf(side, plan.layout, view);
      if (!own) continue;
      const bars = new Map<number, EnergyBar>(own.bars.map((b) => [b.start, b]));
      series.push({
        id: `${side.entity}#early`,
        name: `${side.name} · ${localize("detail.early_bar", hass)}`,
        type: "bar",
        stack: "pair",
        barMaxWidth: 28,
        itemStyle: { color: grey, borderRadius: 2 },
        data: starts.map((t, i) => {
          const bar = bars.get(t);
          const middle = t + ((starts[i + 1] ?? detail.axisTo) - t) / 2;
          if (!bar) return [middle, null];
          const wh = plan.layout === "mirrored" ? Math.max(0, bar.wh) : bar.wh;
          const point: [number, number] = [middle, (side.sign * wh) / 1000];
          // Filled in from neighbouring values: paler, as the coloured bars (EM-11).
          return warnTier(bar.filledShare) > 0
            ? { value: point, itemStyle: { opacity: 0.45 } }
            : point;
        }),
      });
    }
    // HA's number format, as the totals above (DF-12).
    const format = new Intl.NumberFormat(localeFor(hass), { maximumFractionDigits: 1 });
    const mirrored = plan.layout === "mirrored";
    // Rounded to zero without a minus (K-7, DF-23).
    const number = (v: number) => format.format(noNegativeZero(mirrored ? Math.abs(v) : v, 1));
    const chart = this._chartFor("_chart", "energy");
    chart.options = {
      xAxis: { type: "time", min: detail.axisFrom, max: detail.axisTo },
      // No line finer than the one decimal the labels show (DF-23).
      yAxis: { type: "value", name: "kWh", minInterval: 0.1, axisLabel: { formatter: number } },
      legend: { show: false },
      grid: { left: 48, right: 16, top: 32, bottom: 28, containLabel: false },
      tooltip: {
        trigger: "axis",
        // Inside the chart: the dialog's edge cuts off what reaches past it.
        confine: true,
        valueFormatter: (v: unknown) =>
          typeof v === "number"
            ? `${!mirrored && v < 0 ? "−" : ""}${formatEnergy(Math.abs(v) * 1000, hass)}`
            : "",
      },
    };
    chart.data = series;
    this.requestUpdate();
  }

  /** Another theme while open: the same figures in its colours (DF-6). */
  protected updated(changed: PropertyValues): void {
    if (!changed.has("hass")) return;
    const dark = (this.hass?.themes as { darkMode?: boolean } | undefined)?.darkMode;
    const before = this._dark;
    this._dark = dark;
    if (before === undefined || before === dark || !this._drawn) {
      this._liveTick();
      return;
    }
    const drawn = this._drawn;
    if (drawn.power) this._drawPower(drawn.power.range, drawn.power.rows);
    else if (this._view) this._drawEnergy(this._view);
    drawn.extras?.forEach((e, i) => {
      if (e) this._drawSoc(i, e.data, e.min, e.max);
    });
  }

  /** When the live end grew last (DF-22). */
  private _grownAt = 0;

  /** Set while figures load: the live end waits for them (review). */
  private _loading = false;

  /**
   * The live end grows while the window is open (DF-22, Markus 02.11.2026),
   * at most every ten seconds: a reading that changed since goes on the end
   * at the time HA took it, every sensor with its state then - so sums line
   * up - and the last reading is held up to now. The axes move along, today
   * stays at midnight. The means stay with the five-minute load (DF-10).
   */
  private _liveTick(): void {
    const hass = this._hass;
    const power = this._drawn?.power;
    if (!hass || !power || !this._power || this._loading || document.hidden) return;
    const now = Date.now();
    if (now - this._grownAt < LIVE_STEP_MS) return;
    const growing = Object.entries(power.rows).filter(([, list]) => list.at(-1)?.live);
    if (growing.length === 0) return;
    this._grownAt = now;
    const rows = { ...power.rows };
    const kept = growing.map(([entity, list]) => {
      const own = list.at(-1)?.held ? list.slice(0, -1) : list;
      return [entity, own] as const;
    });
    const last = Math.max(...kept.map(([, own]) => own.at(-1)?.start ?? 0));
    const changed = Math.min(
      now,
      Math.max(
        ...growing.map(([entity]) => {
          const at = Date.parse(hass.states?.[entity]?.last_updated ?? "");
          return Number.isFinite(at) ? at : 0;
        }),
      ),
    );
    for (const [entity, own] of kept) {
      const value = readPowerW(hass, entity);
      const tail: StatRow5[] = [];
      if (changed > last)
        tail.push({ start: changed, mean: value, min: null, max: null, live: true });
      if (now > Math.max(changed, last)) {
        tail.push({ start: now, mean: value, min: null, max: null, live: true, held: true });
      }
      rows[entity] = [...own, ...tail];
    }
    // Today ends at midnight; a range back from now moves its end along.
    const to = this._range === "today" ? power.range.to : Math.max(power.range.to, now);
    const range = { from: power.range.from, to };
    const drawn = this._drawn as NonNullable<typeof this._drawn>;
    drawn.power = { range, rows };
    this._drawPower(range, rows);
    // The values below grow as well, their axis with the power's (DF-5).
    const params = this._params;
    const state = params?.card.detailState();
    const extras =
      params && state
        ? extrasShown(planOf(params.node, state.config, hass, this._shown), false)
        : [];
    drawn.extras = drawn.extras?.map((e, i) => {
      const entity = extras[i]?.entity;
      if (!e || !entity) return e;
      const data = grown(e.data, hass.states?.[entity], now);
      const moved = { ...e, data, max: to };
      this._drawSoc(i, moved.data, moved.min, moved.max);
      return moved;
    });
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    return changed.has("_params") || changed.has("_open") || this._params !== undefined;
  }

  private _chips<T extends string>(
    keys: T[],
    chosen: T | null,
    label: (key: T) => string,
    pick: (key: T) => void,
  ) {
    const hass = this._hass;
    if (keys.length < 2) return nothing;
    // A radio group like the quick buttons: one tab stop, arrows, Home/End (QB-14).
    const step = (ev: KeyboardEvent, index: number) => {
      const to = radioStep(ev.key, index, keys.length);
      if (to < 0) return;
      ev.preventDefault();
      const group = (ev.currentTarget as HTMLElement).parentElement;
      pick(keys[to]);
      setTimeout(() => group?.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus(), 0);
    };
    const checked = Math.max(0, chosen === null ? 0 : keys.indexOf(chosen));
    return html`<div class="chips" role="radiogroup" aria-label=${localize("detail.periods", hass)}>
      ${keys.map(
        (key, i) => html`<button
          class="chip"
          role="radio"
          aria-checked=${key === chosen ? "true" : "false"}
          tabindex=${i === checked ? 0 : -1}
          @click=${() => pick(key)}
          @keydown=${(ev: KeyboardEvent) => step(ev, i)}
        >${label(key)}</button>`,
      )}
    </div>`;
  }

  /**
   * Why the card counts less than the window shows (DF-3): its start, the
   * sensor that set it, and the card's own figures - both directions of a
   * grid or battery.
   */
  private _earlyNote(view: EnergyView, plan: Plan, sides: Series[], config: Config): string {
    const hass = this._hass;
    if (!hass) return "";
    const card = (mean: number | null | undefined) =>
      mean === null || mean === undefined ? "—" : formatEnergy(Math.abs(mean * view.hours), hass);
    /** A half of a signed sensor: the card's figure of that role (EM-3). */
    const half = (role: EnergyRole) => {
      const bars = view.detail?.bars[role];
      return bars ? bars.reduce((sum, b) => sum + b.wh, 0) / view.hours : null;
    };
    let values: string[];
    const side = sides[0];
    if (plan.layout === "stacked" && plan.parts) values = [card(totalMean(plan.parts, view))];
    else if (plan.layout === "mirrored") {
      // Both directions, also one that began with the card (DF-3).
      values = sides.map((s) => `${s.name} ${card(view.meanW(s.entity))}`);
    } else if (side?.roles) {
      // One signed sensor: both of its halves, never the balance (DF-3).
      values = side.roles
        .filter((role): role is EnergyRole => role !== undefined)
        .map((role) => `${localize(`detail.${role}`, hass)} ${card(half(role))}`);
    } else {
      values = [
        card(
          side?.invert
            ? turned(side.entity, [{ entity: side.entity, invert: true, quiet: true }], view)
            : view.meanW(side?.entity ?? ""),
        ),
      ];
    }
    // The node's name; a direction's where the node has a sensor for each (EM-9).
    const lateBy = view.lateBy;
    let sensor = "—";
    if (lateBy) {
      const split =
        ((lateBy === "import" || lateBy === "export") && config.sources.grid.kind === "split") ||
        ((lateBy === "discharge" || lateBy === "charge") &&
          config.sources.battery.kind === "split");
      const node: Record<EnergyRole, string> = {
        solar: "node.solar",
        import: "node.grid",
        export: "node.grid",
        discharge: "node.battery",
        charge: "node.battery",
        house: "node.house",
      };
      sensor = localize(split ? `detail.${lateBy}` : node[lateBy], hass);
    }
    // Never "(there —)": without a known figure the note leaves it out.
    const known = values.filter((v) => !v.endsWith("—"));
    return localize(known.length > 0 ? "energy.early" : "energy.early_plain", hass, {
      date: formatDay(view.from, hass, view.detail?.step === "hour"),
      sensor,
      values: known.join(", "),
    });
  }

  private _renderContent(state: NonNullable<ReturnType<DetailCard["detailState"]>>) {
    const params = this._params;
    const hass = this._hass;
    if (!params || !hass) return nothing;
    const view = this._power ? undefined : this._view;
    const plan = planOf(params.node, state.config, hass, this._shown);
    const sides = plan.series;
    const marks = view?.marks.roles;
    const extras = extrasShown(plan, !this._power);
    const more = (entity: string) => (ev: Event) =>
      openMoreInfo(ev.currentTarget as EventTarget, entity);
    // Before a late card start, each sensor's own values come on top (DF-3).
    const earlies = sides.map((side) => earlyOf(side, plan.layout, view));
    const earlyWh = earlies.reduce((sum, e) => sum + (e?.wh ?? 0), 0);
    const withEarly = (mean: number | null | undefined) =>
      view && mean !== null && mean !== undefined && earlies.some(Boolean)
        ? mean + earlyWh / view.hours
        : mean;
    /** The whole shown span's warning (DF-3): filled time, or a start of its own. */
    const earlyMark = (side: Series, own: EarlySeries): EnergyMark => {
      if (own.since !== undefined) {
        return {
          tier: 2,
          note: localize("energy.since", hass, {
            date: formatDay(own.since, hass, view?.detail?.step === "hour"),
          }),
        };
      }
      const shareOf = (bars: EnergyBar[], before?: { filledMs: number; countedMs: number }) => {
        const card = counted(bars);
        const all = card.countedMs + (before?.countedMs ?? 0);
        return all > 0 ? (card.filledMs + (before?.filledMs ?? 0)) / all : 0;
      };
      // A signed sensor: each half on its own, the worse counts - as the node (EM-11).
      const early = view?.detail?.early;
      const share = side.roles
        ? Math.max(
            0,
            ...side.roles.map((role) =>
              role ? shareOf(view?.detail?.bars[role] ?? [], early?.roles[role]) : 0,
            ),
          )
        : shareOf(
            plan.layout === "mirrored"
              ? (view?.detail?.bars[side.role] ?? [])
              : (view?.detail?.entityBars[side.entity] ?? []),
            own,
          );
      const tier = warnTier(share);
      return {
        tier,
        note:
          tier > 0
            ? localize("energy.filled", hass, {
                percent: new Intl.NumberFormat(localeFor(hass), {
                  style: "percent",
                  maximumFractionDigits: 0,
                }).format(Math.max(share, 0.01)),
              })
            : "",
      };
    };
    // The sum of stacked PV sources: the worst of its sources over the whole span.
    let stackedMark: EnergyMark | undefined = marks?.solar;
    sides.forEach((side, i) => {
      const own = earlies[i];
      if (!own) return;
      const m = earlyMark(side, own);
      if (!stackedMark || m.tier > stackedMark.tier) stackedMark = m;
    });
    // The values below the power - or above it, the charge tapped (I-2).
    const below = extras.map((extra, i) => {
      const chart = this._extraCharts[i];
      const name = extra.label || localize("detail.soc", hass);
      return chart
        ? html`<button
            class="sum soc-name"
            aria-label=${localize("detail.open", hass, { name })}
            @click=${more(extra.entity)}
          >${name}</button>
          ${chart}`
        : nothing;
    });
    return html`
      ${
        this._power
          ? html`<div class="bar">
              ${this._chips(
                Object.keys(POWER_RANGES) as PowerRange[],
                this._range,
                (r) => localize(RANGE_LABELS[r], hass),
                (r) => this._pickRange(r),
              )}${this._renderToggles(state.config)}
            </div>`
          : this._chips(
              state.periods,
              this._period,
              (p) => localize(`energy.${p}`, hass),
              (p) => this._pick(p),
            )
      }
      <div class="sums ${this._busy ? "busy" : ""}">
        ${
          // The parts' sum first: the node's figure (DF-16).
          plan.layout === "stacked" && plan.parts
            ? html`<span class="sum total ${
                stackedMark && stackedMark.tier > 0 ? `warn${stackedMark.tier}` : ""
              }"
                title=${stackedMark?.note ?? ""}
                >${plan.title}${
                  view
                    ? html` <b>${energyOf(withEarly(totalMean(plan.parts, view)), view, hass)}</b>`
                    : nothing
                }</span
              >`
            : nothing
        }
        ${sides.map((side, index) => {
          const own = earlies[index];
          // The power view names the sides; a period adds its totals (DF-3, DF-9).
          const cardMean =
            plan.layout === "total" && plan.parts
              ? totalMean(plan.parts, view)
              : plan.layout === "stacked"
                ? turned(side.entity, plan.parts, view)
                : side.invert
                  ? turned(side.entity, [{ entity: side.entity, invert: true, quiet: true }], view)
                  : view?.meanW(side.entity);
          // Its own values before the card's start on top: the full sum (DF-3).
          const mean =
            own && view && cardMean !== null && cardMean !== undefined
              ? cardMean + own.wh / view.hours
              : cardMean;
          // A signed grid's balance carries the node's arrow, not a minus (EM-3).
          const signedArrow =
            side.arrows && !this._power && view && mean !== null && mean !== undefined
              ? mean < 0
                ? { text: side.arrows.down, color: side.arrows.downColor }
                : { text: side.arrows.up, color: side.arrows.upColor }
              : undefined;
          const figure =
            this._power || side.noFigure
              ? undefined
              : view && mean !== null && mean !== undefined
                ? side.arrows
                  ? formatEnergy(Math.abs(mean * view.hours), hass)
                  : side.roles
                    ? // A node's figure exactly as the node writes it (DF-20).
                      formatEnergy(mean * view.hours, hass)
                    : // A row is not clamped: its window's figure neither (DF-19).
                      plan.layout === "single"
                      ? `${mean < 0 ? "−" : ""}${formatEnergy(Math.abs(mean * view.hours), hass)}`
                      : formatEnergy(Math.max(0, mean * view.hours), hass)
                : "—";
          // A source's own warning, not the sum's (EM-11); with values before
          // the card's start, over the whole shown span (DF-3).
          const mark = own
            ? earlyMark(side, own)
            : side.roles
              ? // The worse of the two halves, as the node takes it (EM-11).
                [marks?.[side.roles[0]], side.roles[1] ? marks?.[side.roles[1]] : undefined].reduce(
                  (a, b) => (b && (!a || b.tier > a.tier) ? b : a),
                  undefined as EnergyMark | undefined,
                )
              : plan.layout === "stacked" || plan.layout === "single"
                ? view?.marks.consumers[side.entity]
                : // The rest's own warning, as its row shows it (EM-11).
                  params.node === "rest"
                  ? view?.marks.rest
                  : marks?.[side.role];
          // The card's own sum: no entity carries it, so no link - the raw
          // sensor's would show another figure (DF-14, Markus 27.10.2026).
          if (plan.layout === "total") {
            return html`<span
              class="sum total ${mark && mark.tier > 0 ? `warn${mark.tier}` : ""}"
              title=${mark?.note ?? ""}
              >${side.name}${figure ? html` <b>${figure}</b>` : nothing}</span
            >`;
          }
          return html`<button
            class="sum ${mark && mark.tier > 0 ? `warn${mark.tier}` : ""}"
            title=${mark?.note ?? ""}
            aria-label=${localize("detail.open", hass, {
              name: figure ? `${side.name} ${figure}` : side.name,
            })}
            @click=${more(side.entity)}
          >${
            signedArrow
              ? html`<span style="color:${signedArrow.color}">${signedArrow.text}</span> `
              : side.arrow
                ? html`<span style="color:${side.arrowColor}">${side.arrow}</span> `
                : plan.layout === "stacked"
                  ? html`<span class="swatch" style="background:${side.color}"></span>`
                  : nothing
          }${side.name}${figure ? html` <b>${figure}</b>` : nothing}</button>`;
        })}
      </div>
      ${
        // Says what the line is: a mean, its band the readings around it (DF-4).
        this._power && sides.length > 0
          ? html`<div class="note">${localize(
              (plan.layout === "mirrored" || plan.layout === "single") &&
                // The house among its consumers has no band (DF-21).
                !this._houseWithConsumers(state.config)
                ? "detail.aggregation"
                : "detail.mean",
              hass,
            )}</div>`
          : nothing
      }
      ${
        view?.lateStart
          ? html`<div class="late">
            ${
              earlies.some(Boolean)
                ? this._earlyNote(view, plan, sides, state.config)
                : localize("energy.late", hass, {
                    date: formatDay(view.from, hass, view.detail?.step === "hour"),
                  })
            }
          </div>`
          : nothing
      }
      <div class="charts ${this._busy ? "busy" : ""}" @chart-zoom=${this._onZoom}>
        ${this._socFirst ? below : nothing}
        ${
          // Until the first chart is there: something is coming (DF-10). A
          // rest without a line of its own has only its extra values (L-21).
          sides.length === 0
            ? nothing
            : // The charge first: the power waits for it, so nothing jumps (I-2).
              this._chart && !(this._socFirst && !this._extraCharts[0] && !this._socGone)
              ? this._chart
              : html`<div class="loading" role="progressbar" aria-busy="true"></div>`
        }
        ${this._renderPicks(state.config)}
        ${this._socFirst ? nothing : below}
      </div>
    `;
  }

  render() {
    if (!this._params) return html``;
    const hass = this._hass;
    const state = this._params.card.detailState();
    const title = state
      ? planOf(this._params.node, state.config, hass, this._shown).title
      : localize(`node.${this._params.node}`, hass);
    return html`
      <ha-adaptive-dialog
        .hass=${hass}
        .open=${this._open}
        .headerTitle=${title}
        width="medium"
        flexcontent
        @closed=${this._closed}
      >
        <span slot="headerTitle" id="title">${title}</span>
        <div class="content">${state ? this._renderContent(state) : nothing}</div>
      </ha-adaptive-dialog>
    `;
  }
}

if (!customElements.get(DETAIL_NAME)) {
  customElements.define(DETAIL_NAME, EnerLensDetail);
}
