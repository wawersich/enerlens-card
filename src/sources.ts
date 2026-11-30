/**
 * The source ring at the house (REQ R-7): where the house's power comes from,
 * as shares of PV, battery and grid - the three connections that end at the
 * house, taken from the same split that moves the dots (REQ 4.5).
 *
 * A source in its own node colour, in a fixed order, so a segment keeps its
 * place and only grows or shrinks. A connection below `flow.min_w` carries no
 * dots and gets no segment either: the ring and the lines tell the same story.
 */
import type { ColorKey, Config, ConnectionId, Flows, Segment } from "./types";

const HOUSE_SOURCES: ReadonlyArray<[ConnectionId, ColorKey]> = [
  ["solar_house", "solar"],
  ["battery_house", "battery_discharge"],
  ["grid_house", "grid_import"],
];

/** Keys apart from any consumer's, so a switch between the modes shares no circle. */
export const SOURCE_KEY_PREFIX = "__source_";

export function sourceSegments(flows: Flows, config: Config): Segment[] {
  const parts = HOUSE_SOURCES.map(([connection, colorKey]) => ({
    connection,
    colorKey,
    w: flows[connection] ?? 0,
  })).filter((part) => part.w > 0 && part.w >= config.flow.minW);
  const sum = parts.reduce((total, part) => total + part.w, 0);
  return parts.map((part) => ({
    key: `${SOURCE_KEY_PREFIX}${part.connection}`,
    share: sum > 0 ? part.w / sum : 0,
    color: config.colors[part.colorKey],
    isRest: false,
  }));
}
