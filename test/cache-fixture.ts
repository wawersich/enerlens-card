/**
 * A fake recorder for the day cache tests (REQ EM-18 - EM-21), with invented
 * figures (N-9) - shared by the review tests of 12.12.2026.
 */
import { normalizeConfig } from "../src/config";
import type { StatRow } from "../src/energy";

import type { HomeAssistant, RawConfig } from "../src/types";

export const H = 3_600_000;
export const DAY = 24 * H;
export const M5 = 300_000;
export const iso = (s: string) => Date.parse(s);

export const CONFIG = normalizeConfig({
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
export function mean(id: string, t: number): number {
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

export interface Recorder {
  hass: HomeAssistant;
  asked: Record<string, unknown>[];
  /** The most requests that were open at the same time. */
  maxOpen: () => number;
}

/** A deterministic hole: about one hour in 25 of a sensor has no row. */
export function hole(id: string, t: number): boolean {
  let h = 2166136261;
  for (const c of `${id}${t}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 25 === 0;
}

export function recorder(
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
export function expected(id: string, from: number, now: number): number {
  const lastHour = Math.floor((Math.floor(now / M5) * M5 - M5) / H) * H;
  let wh = 0;
  for (let t = from; t < lastHour; t += H) wh += mean(id, t);
  for (let t = lastHour; t + M5 <= Math.floor(now / M5) * M5; t += M5) wh += mean(id, t) / 12;
  return wh;
}
