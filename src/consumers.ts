/**
 * Filter, limit, rest entry, sorting, ring shares.
 * Owner: agent 3. REQ 4.4, L-3 - L-6, R-2, R-3.
 */
import { dotParams } from "./flow";
import {
  type Breakdown,
  type Config,
  type ConsumerPosition,
  type ConsumerReading,
  type ListEntry,
  type Model,
  REST_KEY,
  type Segment,
} from "./types";

/**
 * One selection: filter by threshold, fill the limit, add the rest, sort
 * (REQ 4.4, L-3 to L-6), then place pinned rows (L-18).
 *
 * `showAll` lifts threshold and limit (REQ L-12): a consumer that was busy a
 * minute ago is otherwise gone from the list before one can tap its history.
 */
function select(model: Model, config: Config, showAll: boolean): ListEntry[] {
  // 1. Candidates: available and at or above the threshold - the consumer's
  // own if it has one, else the global one (REQ L-3). A standby draw that is
  // real but uninteresting (a heat pump idling at 25 W) is hidden this way.
  const candidates: ListEntry[] = [];
  // Rows that stay whatever they draw: `show: always` or a condition met
  // (REQ L-18) - a car plugged in, above all when it stands full.
  const held: ListEntry[] = [];
  // A period's consumer without statistics, in the full list or held: listed
  // last with a dash, so it is seen to be missing (EM-12).
  const unknown: ListEntry[] = [];
  const order = new Map<string, number>();
  const position = new Map<string, ConsumerPosition>();
  model.consumers.forEach((consumer, i) => {
    order.set(consumer.key, i);
    if (consumer.position) position.set(consumer.key, consumer.position);
  });
  // The rest stands where its entry stands among the pinned rows (L-21).
  order.set(REST_KEY, config.rest?.order ?? model.consumers.length);
  if (config.rest?.position) position.set(REST_KEY, config.rest.position);
  for (const consumer of model.consumers) {
    const keep = consumer.held === true;
    // Nothing known is nothing to list: the filter drops it whatever the
    // threshold, as it does in the power view (L-3, #50).
    if (!consumer.reading.available && !keep && !showAll) continue;
    if (!consumer.reading.available && config.energy?.consumers[consumer.entity] !== undefined) {
      unknown.push({
        key: consumer.key,
        name: consumer.name,
        w: 0,
        color: consumer.color,
        entity: consumer.entity,
        icon: consumer.icon,
        threshold: consumer.minW ?? config.minConsumerW,
        isRest: false,
        powerUnknown: true,
        highlight: consumer.highlight,
        frame: consumer.frame,
        indicators: consumer.indicators,
      });
      continue;
    }
    if (!consumer.reading.available && !keep) continue;
    const w = consumer.reading.available ? consumer.reading.w : 0;
    const threshold = consumer.minW ?? config.minConsumerW;
    if (!showAll && !keep && w < threshold) continue;
    const entry: ListEntry = {
      key: consumer.key,
      name: consumer.name,
      w,
      color: consumer.color,
      entity: consumer.entity,
      icon: consumer.icon,
      threshold,
      isRest: false,
      indicators: consumer.indicators,
      idle: idleOf(consumer, w, threshold, config) || undefined,
      powerUnknown: consumer.reading.available ? undefined : true,
      highlight: consumer.highlight,
      frame: consumer.frame,
    };
    (keep ? held : candidates).push(entry);
  }

  // 2. The limit bounds the height of the card, so held rows count and take
  // their places first; the strongest fill what is left (REQ L-4, changed
  // 29.10.2026). More held rows than places are all shown - "always" is an
  // explicit wish, the editor warns about it. Array.sort is stable, so
  // consumers of equal power keep their configured order.
  const room = showAll ? Number.POSITIVE_INFINITY : Math.max(0, config.maxConsumers - held.length);
  const shown = held.concat(sortDescending(candidates).slice(0, room));

  // 3. Rest, only with an available house value and at or above its threshold
  // (REQ L-5) - its own `min_w`, which the filter button leaves alone (L-12,
  // L-21). A negative rest - sum of shown > house - fails that test too. It
  // comes on top of the limit, held or not (L-4).
  const rest = restEntry(model, config, shown);
  if (rest) shown.push(rest);
  const sorted: ListEntry[] = [];
  const top: ListEntry[] = [];
  const bottom: ListEntry[] = [];
  for (const entry of shown) {
    const place = position.get(entry.key);
    (place === "top" ? top : place === "bottom" ? bottom : sorted).push(entry);
  }

  // 4. The rest is sorted in like any other entry (REQ L-6). It was appended
  // last, so on a tie it lands behind consumers of equal power. Pinned rows
  // stand before and after that block in the order of the configuration
  // (L-18); a pinned consumer without statistics keeps its place too.
  const byConfig = (a: ListEntry, b: ListEntry) =>
    (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0);
  const loose = unknown.filter((entry) => !position.has(entry.key));
  for (const entry of unknown) {
    const place = position.get(entry.key);
    if (place === "top") top.push(entry);
    else if (place === "bottom") bottom.push(entry);
  }
  return top.sort(byConfig).concat(sortDescending(sorted), bottom.sort(byConfig), loose);
}

/**
 * The rest row of one tick, or none (REQ L-5, L-21). With `show: always` it
 * stays below its threshold too; negative, or with the house unavailable, it
 * then shows a dash - never an invented 0 W, never the negative figure - and
 * counts as 0 W for sorting (rule 8).
 */
function restEntry(model: Model, config: Config, shown: ListEntry[]): ListEntry | undefined {
  const threshold = config.rest?.minW ?? config.minConsumerW;
  const w = model.house.available
    ? model.house.w - shown.reduce((sum, entry) => sum + entry.w, 0)
    : undefined;
  const listed = w !== undefined && w >= threshold;
  if (!listed && !config.rest?.always) return undefined;
  const known = w !== undefined && w >= 0;
  return {
    key: REST_KEY,
    // Empty when unconfigured; the renderer localizes it (REQ L-5).
    name: config.list.restLabel ?? "",
    w: known ? w : 0,
    color: config.colors.rest,
    // Unset the list falls back to the plain dot, as it always did.
    icon: config.icons.rest,
    threshold,
    isRest: true,
    powerUnknown: known ? undefined : true,
    highlight: config.rest?.highlight,
    frame: config.rest?.frame,
    indicators: model.rest?.indicators,
  };
}

/**
 * Whether the value column shows an extra value instead of the power
 * (REQ L-20): below the row's own threshold - the one that says "it runs" -
 * or with the power unavailable, and never for a period, which shows energy
 * (EM-5). Decided on the tick and kept until the next one (L-7).
 */
function idleOf(consumer: ConsumerReading, w: number, threshold: number, config: Config): boolean {
  const indicators = consumer.indicators;
  if (!indicators || indicators.idleValue === "power" || config.energy) return false;
  return !consumer.reading.available || w < threshold;
}

/**
 * Does this row carry something - is its line drawn in its own colour?
 *
 * Two ways to earn that, and either is enough (REQ P-9, R-2, 20.09.2026):
 *
 *  - **It earned its place in the list.** A row shown at 15 W with a grey
 *    line beside it contradicted itself; whatever put it in the list said
 *    there is something here.
 *  - **Or it flows**, even below the power that would list it. A heat pump
 *    idling at 25 W under its own 40 W threshold is hidden - but once the
 *    filter reveals it, dots do run on its line, and a grey line under
 *    running dots would be the same contradiction the other way round.
 *
 * Only what fails both is grey: the genuinely quiet rows that appear when the
 * filter is lifted. Whether dots run is a different question and stays with
 * `flow.min_w` alone.
 */
export function carries(
  entry: { w: number; threshold: number; powerUnknown?: boolean; isRest?: boolean },
  config: Config,
): boolean {
  // The rest's dash says nothing is known: no colour, no segment (R-2, L-21).
  // Only the rest's - a held consumer's dash stays as it always was (N-12).
  if (entry.isRest && entry.powerUnknown) return false;
  return entry.w >= entry.threshold || dotParams(entry.w, config) !== null;
}

/**
 * Segments for the rows that carry something.
 *
 * Exactly the rows whose line is coloured - `carries` is the single test, so
 * line and ring can never tell two different stories (REQ R-2, changed
 * 20.09.2026; before that the test was `dotParams` alone, which left a
 * consumer between min_consumer_w and flow.min_w listed with a value but
 * without a share).
 *
 * Shares are taken over the sum of the segments themselves - without a rest
 * that scales the ring to 100 % on its own (REQ R-3).
 */
function toSegments(entries: ListEntry[], config: Config): Segment[] {
  const active = entries.filter((entry) => carries(entry, config));
  const total = active.reduce((sum, entry) => sum + entry.w, 0);
  return active.map((entry) => ({
    key: entry.key,
    share: total > 0 ? entry.w / total : 0,
    color: entry.color,
    entity: entry.entity,
    isRest: entry.isRest,
  }));
}

/**
 * List rows and ring segments for one tick.
 *
 * One selection, two views of it: every row the filter lets through goes into
 * the list, and those of them that carry something also get a ring segment
 * (see `toSegments`).
 */
export function buildBreakdown(model: Model, config: Config, showAll = false): Breakdown {
  const entries = select(model, config, showAll);
  return { entries, segments: toSegments(entries, config) };
}

function sortDescending(entries: ListEntry[]): ListEntry[] {
  return entries.sort((a, b) => b.w - a.w);
}

/**
 * Keeps the order and the selection of an existing breakdown, but refreshes
 * every figure from a newer model.
 *
 * The list therefore shows live values while rows only move on the tick
 * (REQ L-7): a reading may change every second without the rows reshuffling,
 * and a consumer that drops below its threshold stays visible until the next
 * tick re-selects. Its segment does go, though, at the same moment its line
 * turns grey - list, line and ring always tell the same story.
 */
export function refreshBreakdownValues(
  breakdown: Breakdown,
  model: Model,
  config: Config,
): Breakdown {
  const live = new Map<string, number>();
  const extras = new Map<string, ListEntry["indicators"]>();
  for (const consumer of model.consumers) {
    if (consumer.reading.available) live.set(consumer.key, consumer.reading.w);
    if (consumer.indicators) extras.set(consumer.key, consumer.indicators);
  }

  const entries = breakdown.entries.map((entry) =>
    entry.isRest
      ? { ...entry, indicators: model.rest?.indicators ?? entry.indicators }
      : {
          ...entry,
          w: live.get(entry.key) ?? (entry.powerUnknown ? 0 : entry.w),
          powerUnknown: live.has(entry.key) ? undefined : entry.powerUnknown,
          // Values live; whether the column shows one stays with the tick (L-20).
          indicators: extras.has(entry.key) ? extras.get(entry.key) : entry.indicators,
        },
  );

  // The rest keeps absorbing whatever the shown consumers do not account for.
  const shown = entries.filter((e) => !e.isRest).reduce((sum, e) => sum + e.w, 0);
  const restIndex = entries.findIndex((e) => e.isRest);
  // A dash stays a dash until the next tick decides again (L-21); a value
  // does not go below 0 W in between (L-7, 30.10.2026).
  if (restIndex >= 0 && !entries[restIndex].powerUnknown) {
    const rest = model.house.available ? model.house.w - shown : entries[restIndex].w;
    entries[restIndex] = { ...entries[restIndex], w: Math.max(0, rest) };
  }

  return { entries, segments: toSegments(entries, config) };
}
