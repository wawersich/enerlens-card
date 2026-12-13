/**
 * Past periods - yesterday, last week, last month (REQ EM-17) - and the rules
 * they share with the day cache to come: the next day for gap filling past
 * the period's end, the PV dark rule from the last measured value (EM-10),
 * and the fetch window. Invented figures only (N-9).
 */
import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import {
  type EnergyQuery,
  type StatRow,
  integrateEnergy,
  isClosed,
  periodEnd,
  periodStart,
} from "../src/energy";
import { barStep, fetchEnergy } from "../src/energy-view";
import { localize } from "../src/localize";
import type { HomeAssistant, RawConfig } from "../src/types";

const H = 3_600_000;
const DAY = 24 * H;
const M5 = 300_000;
const iso = (s: string) => Date.parse(s);

describe("past periods: start and end (EM-17)", () => {
  // Monday 19 October 2026, 21:00 in Berlin (CEST).
  const now = iso("2026-10-19T19:00:00Z");

  it("yesterday is the whole day before today", () => {
    const start = periodStart("yesterday", now, "Europe/Berlin", 1);
    expect(start).toBe(iso("2026-10-17T22:00:00Z"));
    expect(periodEnd("yesterday", start, now, "Europe/Berlin")).toBe(iso("2026-10-18T22:00:00Z"));
  });

  it("last week is the whole week before the running one, from HA's first weekday", () => {
    const monday = periodStart("last_week", now, "Europe/Berlin", 1);
    expect(monday).toBe(iso("2026-10-11T22:00:00Z"));
    expect(periodEnd("last_week", monday, now, "Europe/Berlin")).toBe(iso("2026-10-18T22:00:00Z"));
    const sunday = periodStart("last_week", now, "Europe/Berlin", 0);
    expect(sunday).toBe(iso("2026-10-10T22:00:00Z"));
    expect(periodEnd("last_week", sunday, now, "Europe/Berlin")).toBe(iso("2026-10-17T22:00:00Z"));
  });

  it("last month is the whole month before, across the year change", () => {
    const start = periodStart("last_month", now, "Europe/Berlin", 1);
    expect(start).toBe(iso("2026-08-31T22:00:00Z"));
    expect(periodEnd("last_month", start, now, "Europe/Berlin")).toBe(iso("2026-09-30T22:00:00Z"));
    const january = iso("2027-01-10T12:00:00Z");
    const december = periodStart("last_month", january, "Europe/Berlin", 1);
    expect(december).toBe(iso("2026-11-30T23:00:00Z"));
    expect(periodEnd("last_month", december, january, "Europe/Berlin")).toBe(
      iso("2026-12-31T23:00:00Z"),
    );
  });

  it("yesterday may have 25 hours when the clocks went back", () => {
    const monday = iso("2026-10-26T10:00:00Z");
    const start = periodStart("yesterday", monday, "Europe/Berlin", 1);
    expect(start).toBe(iso("2026-10-24T22:00:00Z"));
    expect(periodEnd("yesterday", start, monday, "Europe/Berlin") - start).toBe(25 * H);
  });

  it("is a calendar period that is over, in half-hour time zones too", () => {
    expect(isClosed("yesterday")).toBe(true);
    expect(isClosed("last_week")).toBe(true);
    expect(isClosed("last_month")).toBe(true);
    expect(isClosed("today")).toBe(false);
    expect(isClosed("30d")).toBe(false);
    expect(periodStart("yesterday", now, "Asia/Kolkata", 1)).toBe(iso("2026-10-18T18:30:00Z"));
  });

  it("draws yesterday in hourly bars, the others in daily ones (DF-3)", () => {
    expect(barStep("yesterday")).toBe("hour");
    expect(barStep("last_week")).toBe("day");
    expect(barStep("last_month")).toBe("day");
  });
});

/** Hourly rows from `start`; null = no row. */
function hours(start: number, means: (number | null)[]): StatRow[] {
  return means.flatMap((mean, i) => (mean === null ? [] : [{ start: start + i * H, mean }]));
}

const T0 = iso("2026-10-19T00:00:00Z");

function query(patch: Partial<EnergyQuery> = {}): EnergyQuery {
  const steady = (w: number) => hours(T0 - DAY, Array(27).fill(w));
  return {
    from: T0,
    to: T0 + 3 * H,
    roles: { solar: "pv", import: "imp", export: "exp", house: "house" },
    consumers: [],
    hourly: { pv: steady(0), imp: steady(500), exp: steady(0), house: steady(500) },
    fiveMin: {},
    pvZeroBelowW: 10,
    tz: "UTC",
    ...patch,
  };
}

describe("the day after counts past the end of a closed period (EM-10 (2), EM-17)", () => {
  it("fills the last hour of a period from the next day, once that is written", () => {
    // The period is 19 October 00:00-03:00; its 02:00 hour is missing in house
    // and import, the day before has a hole there too, the day after has 800 W.
    const rows = (w: number) =>
      Array.from({ length: 72 }, (_, i) => (i === 2 || i === 26 ? null : i === 50 ? 800 : w));
    const start = T0 - DAY;
    const q = query({
      hourly: {
        pv: hours(start, Array(72).fill(0)),
        exp: hours(start, Array(72).fill(0)),
        imp: hours(start, rows(500)),
        house: hours(start, rows(500)),
      },
    });
    // Without a limit past `to` the day after is the future: zero.
    expect(integrateEnergy(q).main.house?.wh).toBe(1000);
    // A closed period: the next day counts as far as it is written.
    const r = integrateEnergy({ ...q, neighbourTo: T0 + 2 * DAY });
    expect(r.to).toBe(T0 + 3 * H);
    expect(r.main.house?.wh).toBe(1000 + 800);
  });
});

describe("PV dark rule: the last measured value back to the start of the day before (EM-10 (3))", () => {
  it("takes a night without rows for dark from the evening before, also over midnight", () => {
    // Dark at 20:00 the day before, no rows from 21:00 on - also not in the
    // first hour of the period. Before, only the hour before counted: filled.
    const q = query();
    q.hourly.pv = hours(T0 - DAY, [...Array(21).fill(0), null, null, null, null, null, null]);
    const r = integrateEnergy(q);
    expect(r.main.solar?.wh).toBe(0);
    expect(r.main.solar?.filledShare).toBe(0);
  });

  it("warns once no row was measured since the start of the day before", () => {
    // PV rows end at 23:00 on the 17th (dark). The period starts on the 18th:
    // its hours still see that row; those of the 19th look back only to the
    // 18th, 00:00, find nothing and count as filled.
    const start = T0 - 2 * DAY;
    const q = query({
      from: T0 - DAY,
      hourly: {
        pv: hours(start, Array(24).fill(0)),
        imp: hours(start, Array(51).fill(500)),
        exp: hours(start, Array(51).fill(0)),
        house: hours(start, Array(51).fill(500)),
      },
    });
    const r = integrateEnergy(q);
    expect(r.main.solar?.wh).toBe(0);
    // Filled: one PV series alone is missing, so the balance gives it (EM-10 (1)).
    expect(r.main.solar?.filledShare).toBeCloseTo(3 / 27);
  });

  it("decides an hourly slot from hourly rows only, whatever five-minute rows were fetched", () => {
    // 23:00 the day before: an hour of 40 W whose last five minutes read 2 W.
    const q = query();
    // Sunny the day before at that hour: a gap, not the night.
    q.hourly.pv = hours(T0 - DAY, [900, ...Array(22).fill(0), 40, null, 0, 0]);
    q.hourly.exp = hours(T0 - DAY, [900, ...Array(22).fill(0), 40, 0, 0, 0]);
    const without = integrateEnergy(q);
    q.fiveMin = { pv: [{ start: T0 - M5, mean: 2 }] };
    const withRows = integrateEnergy(q);
    expect(withRows.main.solar?.filledShare).toBe(without.main.solar?.filledShare);
    expect(without.main.solar?.filledShare).toBeCloseTo(1 / 3);
  });

  it("applies per PV source as well (PV-2)", () => {
    const q = query({
      roles: { solar: "#pv-sum", import: "imp", export: "exp", house: "house" },
      solarSources: ["roof", "balcony"],
      hourly: {
        ...query().hourly,
        roof: hours(T0 - DAY, Array(27).fill(0)),
        // The balcony switches off at 20:00 and stays off over midnight.
        balcony: hours(T0 - DAY, [...Array(21).fill(0)]),
      },
    });
    const r = integrateEnergy(q);
    expect(r.sources?.balcony?.filledShare).toBe(0);
  });
});

describe("PV dark rule after a sunset hour above the threshold (EM-10 (3), review)", () => {
  it("takes the night for dark when the day before had no light at that time either", () => {
    // The balcony's last hour before it switches off reads 40 W (min_w 10),
    // then no rows all night - as the night before.
    const start = T0 - 2 * DAY;
    const day = (w: number) => [
      ...Array(17)
        .fill(0)
        .map((_, h) => (h >= 8 ? w : null)),
      40,
      ...Array(6).fill(null),
    ];
    const pv = hours(start, [...day(800), ...day(800), null, null, null]);
    const q = query({
      from: T0 - DAY,
      hourly: {
        pv,
        imp: hours(start, Array(51).fill(500)),
        exp: hours(start, Array(51).fill(0)),
        house: hours(start, Array(51).fill(500)),
      },
    });
    const r = integrateEnergy(q);
    // Only the morning hours before the first row of the 18th have nothing
    // since the evening of the 17th... which was dark the day before: no gap.
    expect(r.main.solar?.filledShare).toBe(0);
  });

  it("still fills a daytime gap when the day before had sun at that hour", () => {
    const start = T0 - 2 * DAY;
    const pv = hours(start, [
      ...Array(48)
        .fill(0)
        .map((_, h) => (h % 24 >= 8 && h % 24 <= 16 ? 800 : 0)),
    ]);
    // The 18th from 12:00 on: nothing.
    const cut = pv.filter((r) => r.start < T0 - 12 * H);
    const q = query({
      from: T0 - DAY,
      to: T0 - 6 * H,
      hourly: {
        pv: cut,
        imp: hours(start, Array(51).fill(500)),
        exp: hours(start, Array(51).fill(0)),
        house: hours(start, Array(51).fill(500)),
      },
    });
    const r = integrateEnergy(q);
    // 12:00-17:00 (sun the day before) filled; from 17:00 dark the day before.
    expect(r.main.solar?.filledShare).toBeCloseTo(5 / 18);
  });
});

describe("the list of periods (EM-1, QB-2, QB-4)", () => {
  const all = [
    "365d",
    "year",
    "30d",
    "last_month",
    "month",
    "7d",
    "last_week",
    "week",
    "24h",
    "yesterday",
    "today",
    "power",
  ];

  it("takes the new values in one fixed order, also as the start value", () => {
    const c = normalizeConfig({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.pv", grid: { import: "sensor.i", export: "sensor.e" } },
      view: {
        energy_periods: all.filter((p) => p !== "year" && p !== "365d"),
        default_energy: "last_month",
      },
    } as RawConfig);
    expect(c.view.defaultEnergy).toBe("last_month");
    expect(c.view.energyPeriods).toEqual([
      "today",
      "yesterday",
      "24h",
      "week",
      "last_week",
      "7d",
      "month",
      "last_month",
      "30d",
    ]);
  });

  it("names them in both languages", () => {
    for (const language of ["de", "en"]) {
      const hass = { language, locale: { language } } as unknown as HomeAssistant;
      for (const p of ["yesterday", "last_week", "last_month"]) {
        expect(localize(`energy.${p}`, hass)).not.toBe(`energy.${p}`);
      }
    }
    const de = { language: "de", locale: { language: "de" } } as unknown as HomeAssistant;
    expect(localize("energy.last_month", de)).toBe("Letzter Monat");
  });
});

describe("consumers whose statistics begin after the period (EM-17)", () => {
  it("show no value rather than 0 kWh", () => {
    const q = query({
      consumers: ["heat"],
      hourly: { ...query().hourly, heat: hours(T0 + 5 * H, [300, 300]) },
    });
    expect(integrateEnergy(q).consumers.heat).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Fetching a past period
// ---------------------------------------------------------------------------

const CONFIG = normalizeConfig({
  type: "custom:enerlens-card",
  entities: {
    solar: "sensor.pv",
    grid: { import: "sensor.imp", export: "sensor.exp" },
    house: "sensor.house",
  },
  consumers: [{ entity: "sensor.heat" }],
} as RawConfig);

/** A recorder with steady means up to `writtenTo`; honours start and end. */
function recorder(
  asked: Record<string, unknown>[],
  writtenTo: number,
  firstRow: Record<string, number> = {},
): HomeAssistant {
  const means: Record<string, number> = {
    "sensor.pv": 1000,
    "sensor.imp": 200,
    "sensor.exp": 0,
    "sensor.house": 1200,
    "sensor.heat": 300,
  };
  return {
    states: {},
    locale: { language: "de", number_format: "language", time_zone: "server" },
    language: "de",
    config: { time_zone: "UTC" },
    callWS: async (msg: Record<string, unknown>) => {
      asked.push(msg);
      if (msg.type !== "recorder/statistics_during_period") return {} as never;
      const step = msg.period === "hour" ? H : msg.period === "day" ? DAY : M5;
      const start = Date.parse(String(msg.start_time));
      const end = msg.end_time ? Date.parse(String(msg.end_time)) : Number.POSITIVE_INFINITY;
      const out: Record<string, StatRow[]> = {};
      for (const id of msg.statistic_ids as string[]) {
        out[id] = [];
        for (let t = Math.ceil(start / step) * step; t < end && t + step <= writtenTo; t += step) {
          if (t < (firstRow[id] ?? 0)) continue;
          out[id].push({ start: t, mean: means[id] });
        }
      }
      return out as never;
    },
  } as unknown as HomeAssistant;
}

const hourly = (asked: Record<string, unknown>[]) =>
  asked.filter((m) => m.type === "recorder/statistics_during_period" && m.period === "hour");
const fiveMin = (asked: Record<string, unknown>[]) =>
  asked.filter((m) => m.type === "recorder/statistics_during_period" && m.period === "5minute");

describe("fetching a past period (EM-17)", () => {
  // Tuesday 10 November 2026, 12:20 UTC.
  const now = iso("2026-11-10T12:20:00Z");

  it("counts last month to its end and asks for hours up to a day past it", async () => {
    const asked: Record<string, unknown>[] = [];
    const view = await fetchEnergy(
      recorder(asked, iso("2026-11-10T12:00:00Z")),
      CONFIG,
      "last_month",
      now,
    );
    expect(view.from).toBe(iso("2026-10-01T00:00:00Z"));
    expect(view.to).toBe(iso("2026-11-01T00:00:00Z"));
    expect(view.hours).toBe(31 * 24);
    expect(view.meanW("sensor.pv")).toBeCloseTo(1000);
    const [ask] = hourly(asked);
    expect(Date.parse(String(ask.start_time))).toBeLessThanOrEqual(iso("2026-09-30T00:00:00Z"));
    expect(Date.parse(String(ask.end_time))).toBe(iso("2026-11-02T00:00:00Z"));
    // Long past: no five-minute rows asked for.
    expect(fiveMin(asked)).toHaveLength(0);
  });

  it("is final once the statistics reach a day past its end, not before", async () => {
    const asked: Record<string, unknown>[] = [];
    const late = await fetchEnergy(
      recorder(asked, iso("2026-11-10T12:00:00Z")),
      CONFIG,
      "yesterday",
      now,
    );
    expect(late.final).toBe(false);
    const morning = iso("2026-11-11T00:10:00Z");
    const early = await fetchEnergy(
      recorder(asked, iso("2026-11-10T23:00:00Z")),
      CONFIG,
      "yesterday",
      morning,
    );
    // Just after midnight the last hour is not written yet: counted to there.
    expect(early.to).toBe(iso("2026-11-10T23:00:00Z"));
    expect(early.final).toBe(false);
    const next = iso("2026-11-12T01:00:00Z");
    const done = await fetchEnergy(
      recorder(asked, iso("2026-11-12T00:00:00Z")),
      CONFIG,
      "last_week",
      next,
    );
    expect(done.final).toBe(true);
  });

  it("asks for five-minute rows while the period reaches into the last day", async () => {
    const asked: Record<string, unknown>[] = [];
    await fetchEnergy(recorder(asked, iso("2026-11-10T12:15:00Z")), CONFIG, "yesterday", now);
    expect(fiveMin(asked).length).toBeGreaterThan(0);
  });

  it("shows no value at all for a period wholly before the youngest main sensor (EM-9)", async () => {
    const asked: Record<string, unknown>[] = [];
    const view = await fetchEnergy(
      recorder(asked, iso("2026-11-10T12:00:00Z"), { "sensor.imp": iso("2026-11-05T00:00:00Z") }),
      CONFIG,
      "last_month",
      now,
    );
    expect(view.meanW("sensor.pv")).toBeNull();
    expect(view.meanW("sensor.house")).toBeNull();
  });
});

describe("the state of charge of a past period (DF-5)", () => {
  it("asks the history for the period itself, not the last minutes before now", async () => {
    const { fetchHistory } = await import("../src/averaging");
    const asked: Record<string, unknown>[] = [];
    const hass = {
      callWS: async (msg: Record<string, unknown>) => {
        asked.push(msg);
        return {} as never;
      },
    } as unknown as HomeAssistant;
    const end = iso("2026-11-01T00:00:00Z");
    await fetchHistory(hass, ["sensor.soc"], 60, 1000, end);
    expect(asked[0].end_time).toBe(new Date(end).toISOString());
    expect(asked[0].start_time).toBe(new Date(end - H).toISOString());
  });
});

describe("past periods: review cases (EM-9, EM-17)", () => {
  const now = iso("2026-11-10T12:20:00Z");
  const written = iso("2026-11-10T12:00:00Z");

  it("shows no value for a period before all PV sources began, no late start either", async () => {
    const config = normalizeConfig({
      type: "custom:enerlens-card",
      entities: {
        solar: [{ entity: "sensor.roof" }, { entity: "sensor.balcony" }],
        grid: { import: "sensor.imp", export: "sensor.exp" },
        house: "sensor.house",
      },
    } as RawConfig);
    const asked: Record<string, unknown>[] = [];
    const late = iso("2026-11-01T06:00:00Z");
    const view = await fetchEnergy(
      recorder(asked, written, { "sensor.roof": late, "sensor.balcony": late }),
      config,
      "last_month",
      now,
    );
    expect(view.meanW("sensor.imp")).toBeNull();
    expect(view.lateStart).toBe(false);
  });

  it("is final exactly when the statistics reach a day past its end", async () => {
    // Last week: 2-9 November; the day after ends on 10 November, 00:00.
    const end = iso("2026-11-10T00:00:00Z");
    const asked: Record<string, unknown>[] = [];
    const almost = await fetchEnergy(recorder(asked, end - H), CONFIG, "last_week", end + 2 * H);
    expect(almost.final).toBe(false);
    const done = await fetchEnergy(recorder(asked, end), CONFIG, "last_week", end + 2 * H);
    expect(done.final).toBe(true);
    // Home Assistant was down at the end of that day: the clock ends it later.
    const gap = await fetchEnergy(recorder(asked, end - 3 * H), CONFIG, "last_week", end + 7 * H);
    expect(gap.final).toBe(true);
  });

  it("asks for no five-minute rows once the period ended more than a day ago", async () => {
    const asked: Record<string, unknown>[] = [];
    await fetchEnergy(recorder(asked, written), CONFIG, "last_week", iso("2026-11-12T12:20:00Z"));
    expect(fiveMin(asked)).toHaveLength(0);
  });

  it("reads the part-hours of a half-hour zone from five-minute rows", async () => {
    const kolkata = (asked: Record<string, unknown>[]) => {
      const hass = recorder(asked, iso("2026-11-10T12:00:00Z"));
      return { ...hass, config: { time_zone: "Asia/Kolkata" } } as HomeAssistant;
    };
    const asked: Record<string, unknown>[] = [];
    // Last week in Kolkata ends at 18:30 UTC: its last part-hour asks the
    // five-minute rows of 18:00-18:30.
    await fetchEnergy(kolkata(asked), CONFIG, "last_week", iso("2026-11-12T06:00:00Z"));
    const parts = fiveMin(asked).map((m) => [m.start_time, m.end_time]);
    expect(parts).toContainEqual(["2026-11-08T18:00:00.000Z", "2026-11-08T18:30:00.000Z"]);
  });

  it("shows a PV source whose statistics begin after the period without a value", () => {
    const q = query({
      roles: { solar: "#pv-sum", import: "imp", export: "exp", house: "house" },
      solarSources: ["roof", "balcony"],
      to: T0 + 3 * H,
      hourly: {
        ...query().hourly,
        roof: hours(T0 - DAY, Array(27).fill(0)),
        balcony: hours(T0 + 5 * H, [300]),
      },
    });
    expect(integrateEnergy(q).sources?.balcony).toBeNull();
  });
});
