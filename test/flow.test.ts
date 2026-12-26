import { describe, expect, it } from "vitest";
import { defaultExtraColors, defaultNodes, normalizeConfig } from "../src/config";
import { computeFlows, dotParams, lineFactor, planDots } from "../src/flow";
import type { Config, ConnectionId, Flows, Model, Reading, Signed } from "../src/types";

// Test data is built by hand: config.ts and model.ts are implemented in
// parallel and only their types are imported here.

const unavailable: Reading = { available: false, derived: false };

function reading(w: number): Reading {
  return { available: true, w, derived: false };
}

function signed(net: number): Signed {
  return {
    available: true,
    positive: Math.max(0, net),
    negative: Math.max(0, -net),
    net,
    derived: false,
  };
}

const unavailableSigned: Signed = { available: false, derived: false };

function model(over: Partial<Model> = {}): Model {
  return {
    solar: reading(0),
    solarSources: [],
    grid: signed(0),
    battery: signed(0),
    soc: unavailable,
    house: reading(0),
    consumers: [],
    ...over,
  };
}

/** REQ P-3 defaults: S1 500, S2 2000, S3 6000, max_dots 5, slow 5 s, fast 1.8 s. */
function config(over: Partial<Config["flow"]> = {}): Config {
  return {
    layout: "cross",
    debug: { cacheReset: false },
    solarSources: [],
    sources: {
      solar: { kind: "absent" },
      grid: { kind: "absent" },
      battery: { kind: "absent" },
      house: { kind: "absent" },
    },
    consumers: [],
    minConsumerW: 10,
    rest: { always: false },
    maxConsumers: Number.POSITIVE_INFINITY,
    updateIntervalS: 5,
    list: {
      enabled: true,
      alwaysBelow: false,
      consumerFrame: false,
      solarFrame: false,
      arc: false,
      history: { consumers: false, solar: false, place: "auto", hours: 12 },
      solar: false,
      solarAlways: false,
      scope: ["filtered", "full"],
      defaultScope: "filtered",
    },
    ring: { enabled: true, animation: "overtake", solar: true },
    view: {
      modes: ["current", "avg_short", "avg_long"],
      defaultMode: "current",
      avgShortMinutes: 5,
      avgLongMinutes: 15,
      remember: true,
      energyHighlight: true,
      power: true,
      energyPeriods: [],
      energyDefault: false,
      defaultEnergy: "power",
      pvScales: [],
      defaultPvScale: "share",
      quickStyle: "segment",
      expanded: [],
    },
    flow: {
      minW: 10,
      slowBelowW: 500,
      fullSpeedW: 2000,
      moreDotsAboveW: 2000,
      maxDotsAtW: 6000,
      maxDots: 5,
      slowS: 5,
      fastS: 1.8,
      animation: "auto",
      inactiveLines: "show" as const,
      batteryTask: "zero_grid" as const,
      lines: "curved",
      radial: false,
      design: "none",
      dotSize: 100,
      lineWidth: 100,
      lineScale: 1,
      ...over,
    },
    appearance: "auto" as const,
    colors: {
      solar: "solar",
      house: "house",
      grid_import: "grid_import",
      grid_export: "grid_export",
      battery_charge: "battery_charge",
      battery_discharge: "battery_discharge",
      rest: "rest",
      socStops: [
        { at: 0, color: "#e53935" },
        { at: 100, color: "#43a047" },
      ],
      consumerPalette: ["#7e57c2"],
      arrows: "red_green" as const,
    },
    icons: {},
    power: { unit: "kW", decimals: 2, digits: 3 },
    nodes: defaultNodes(),
    extraColors: defaultExtraColors(),
  };
}

/** Runs one connection at `w` through the dot rule. */
function plan(w: number, over: Partial<Config["flow"]> = {}) {
  return planDots({ solar_house: w }, config(over))[0];
}

describe("computeFlows (REQ 4.5)", () => {
  it("sends surplus PV to the battery first, then the grid", () => {
    // PV 5000, house 1000, charging 3000 -> 1000 left for export.
    const flows = computeFlows(
      model({
        solar: reading(5000),
        house: reading(1000),
        battery: signed(-3000),
        grid: signed(-1000),
      }),
    );
    expect(flows).toEqual({ solar_battery: 3000, solar_grid: 1000, solar_house: 1000 });
  });

  it("covers the house from PV before battery before grid", () => {
    const flows = computeFlows(
      model({
        solar: reading(500),
        house: reading(2000),
        battery: signed(1000),
        grid: signed(500),
      }),
    );
    expect(flows).toEqual({ solar_house: 500, battery_house: 1000, grid_house: 500 });
  });

  it("charges the battery from the grid when PV is exhausted", () => {
    const flows = computeFlows(
      model({ solar: reading(0), house: reading(200), battery: signed(-800), grid: signed(1000) }),
    );
    expect(flows).toEqual({ grid_battery: 800, grid_house: 200 });
  });

  it("exports from the battery when PV cannot fill the export", () => {
    const flows = computeFlows(
      model({ solar: reading(0), house: reading(0), battery: signed(700), grid: signed(-700) }),
    );
    expect(flows).toEqual({ battery_grid: 700 });
  });

  it("prefers PV over the battery for export", () => {
    const flows = computeFlows(
      model({ solar: reading(400), house: reading(0), battery: signed(600), grid: signed(-1000) }),
    );
    expect(flows).toEqual({ solar_grid: 400, battery_grid: 600 });
  });

  it("treats unavailable quantities as 0", () => {
    const flows = computeFlows(
      model({
        solar: unavailable,
        house: reading(1500),
        battery: unavailableSigned,
        grid: signed(1500),
      }),
    );
    expect(flows).toEqual({ grid_house: 1500 });
  });

  it("works without a battery", () => {
    const flows = computeFlows(
      model({ solar: reading(2000), house: reading(1200), battery: null, grid: signed(-800) }),
    );
    expect(flows).toEqual({ solar_grid: 800, solar_house: 1200 });
  });

  it("omits connections carrying 0 W", () => {
    expect(computeFlows(model())).toEqual({});
  });

  it("never drives both directions of a connection (invariant of REQ P-2)", () => {
    const opposites: [ConnectionId, ConnectionId][] = [["grid_battery", "battery_grid"]];
    const values = [-4000, -1500, -300, 0, 300, 1500, 4000];
    for (const pv of [0, 500, 3000, 9000]) {
      for (const gridNet of values) {
        for (const batteryNet of values) {
          for (const house of [0, 800, 3500]) {
            const flows = computeFlows(
              model({
                solar: reading(pv),
                grid: signed(gridNet),
                battery: signed(batteryNet),
                house: reading(house),
              }),
            );
            for (const [a, b] of opposites) {
              expect(flows[a] === undefined || flows[b] === undefined).toBe(true);
            }
            for (const w of Object.values(flows)) expect(w).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("never routes more than a source holds", () => {
    const flows = computeFlows(
      model({
        solar: reading(1000),
        grid: signed(-5000),
        battery: signed(-5000),
        house: reading(5000),
      }),
    );
    const fromPv = (flows.solar_battery ?? 0) + (flows.solar_grid ?? 0) + (flows.solar_house ?? 0);
    expect(fromPv).toBeLessThanOrEqual(1000);
  });
});

describe("planDots - Abnahme P (REQ 4.6, P-3)", () => {
  it("5 W -> no dots, connection inactive", () => {
    expect(planDots({ solar_house: 5 }, config())).toEqual([]);
  });

  it("exactly 10 W -> 1 dot (boundary is inclusive)", () => {
    expect(plan(10).count).toBe(1);
  });

  it("300 W -> 1 dot, 5.20 s (slower below S1, REQ P-3 since 01.11.2026)", () => {
    expect(plan(300).count).toBe(1);
    expect(plan(300).durationS).toBeCloseTo(5.196, 2);
  });

  it("exactly 500 W -> 1 dot, 5.00 s", () => {
    expect(plan(500).count).toBe(1);
    expect(plan(500).durationS).toBeCloseTo(5.0, 2);
  });

  it("1200 W -> 1 dot, 3.51 s", () => {
    expect(plan(1200).count).toBe(1);
    expect(Math.abs(plan(1200).durationS - 3.51)).toBeLessThanOrEqual(0.05);
  });

  it("exactly 2000 W -> 2 dots, 1.80 s", () => {
    expect(plan(2000).count).toBe(2);
    expect(Math.abs(plan(2000).durationS - 1.8)).toBeLessThanOrEqual(0.05);
  });

  it("4000 W -> 3 dots, 1.80 s", () => {
    expect(plan(4000).count).toBe(3);
    expect(Math.abs(plan(4000).durationS - 1.8)).toBeLessThanOrEqual(0.05);
  });

  it("6000 W -> 5 dots", () => {
    expect(plan(6000).count).toBe(5);
  });

  it("9000 W -> 5 dots (capped by max_dots)", () => {
    expect(plan(9000).count).toBe(5);
  });
});

describe("planDots (REQ 4.6, P-4)", () => {
  it("drops connections below flow.minW", () => {
    const flows: Flows = { solar_house: 9, grid_house: 10 };
    expect(planDots(flows, config()).map((p) => p.connection)).toEqual(["grid_house"]);
  });

  it("assigns the colour of the flow state (REQ P-4)", () => {
    const flows: Flows = {
      solar_house: 100,
      solar_grid: 100,
      solar_battery: 100,
      grid_house: 100,
      grid_battery: 100,
      battery_house: 100,
      battery_grid: 100,
    };
    const byConnection = Object.fromEntries(
      planDots(flows, config()).map((p) => [p.connection, p.colorKey]),
    );
    expect(byConnection).toEqual({
      solar_house: "solar",
      solar_grid: "grid_export",
      battery_grid: "grid_export",
      solar_battery: "battery_charge",
      grid_house: "grid_import",
      grid_battery: "grid_import",
      battery_house: "battery_discharge",
    });
  });

  it("uses floor, not round, for the dot count", () => {
    // 3300 W -> 2 + floor(0.325 * 3) = 2 + floor(0.975) = 2; round would give 3.
    expect(plan(3300).count).toBe(2);
    // 4600 W -> 2 + floor(0.65 * 3) = 2 + floor(1.95) = 3; round would give 4.
    expect(plan(4600).count).toBe(3);
  });

  it("respects max_dots", () => {
    expect(plan(9000, { maxDots: 3 }).count).toBe(3);
  });

  it("interpolates the duration linearly between S1 and S2", () => {
    // Midpoint 1250 W -> 5 - 0.5 * 3.2 = 3.4 s.
    expect(plan(1250).durationS).toBeCloseTo(3.4, 6);
  });

  it("carries the watts through", () => {
    expect(plan(1234).w).toBe(1234);
  });

  it("keeps every connection at or above minW", () => {
    expect(planDots({ solar_house: 10 }, config({ minW: 0 })).length).toBe(1);
    expect(planDots({ solar_house: 0 }, config({ minW: 0 })).length).toBe(1);
  });
});

describe("dotParams - full speed and more dots as separate thresholds (REQ P-3)", () => {
  const withFlow = (flow: Record<string, number>): Config =>
    normalizeConfig({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.s", grid: "sensor.g" },
      flow,
    });

  it("reaches full speed before the second dot when full_speed_w is lower", () => {
    const config = withFlow({
      slow_below_w: 500,
      full_speed_w: 2000,
      more_dots_above_w: 3000,
      max_dots_at_w: 6000,
    });
    // 2500 W: at full speed, still one dot.
    expect(dotParams(2500, config)).toEqual({ count: 1, durationS: 1.8 });
    // 3000 W: the second dot joins.
    expect(dotParams(3000, config)?.count).toBe(2);
    // 1250 W: halfway up the speed ramp.
    expect(dotParams(1250, config)?.durationS).toBeCloseTo(3.4, 5);
  });

  it("adds dots while still speeding up when more_dots_above_w is lower", () => {
    const config = withFlow({
      slow_below_w: 500,
      full_speed_w: 4000,
      more_dots_above_w: 1000,
      max_dots_at_w: 6000,
    });
    const p = dotParams(2000, config);
    expect(p?.count).toBe(2);
    expect(p?.durationS).toBeGreaterThan(1.8);
  });

  it("keeps the old behaviour without full_speed_w", () => {
    const flow = withFlow({}).flow;
    expect(flow.fullSpeedW).toBe(flow.moreDotsAboveW);
  });
});

describe("dotParams - resting pace below S1 still follows the power (REQ P-3, 01.11.2026)", () => {
  const withFlow = (flow: Record<string, number>): Config =>
    normalizeConfig({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.s", grid: "sensor.g" },
      flow,
    });
  const lap = (w: number, config: Config = withFlow({})): number =>
    dotParams(w, config)?.durationS ?? Number.NaN;

  it("keeps slow_s exactly at S1, so the ramp above joins without a step", () => {
    expect(lap(500)).toBeCloseTo(5, 6);
    expect(lap(500.001)).toBeCloseTo(5, 3);
  });

  it("slows down by at most 30 %, reached at S1/50 and below", () => {
    expect(lap(10)).toBeCloseTo(6.5, 6);
    expect(lap(5, withFlow({ min_w: 0 }))).toBeCloseTo(6.5, 6);
    expect(lap(0, withFlow({ min_w: 0 }))).toBeCloseTo(6.5, 6);
  });

  it("separates the three small rows that used to run in lockstep", () => {
    // Three small sources side by side - before, all took exactly 5 s.
    expect(lap(46)).toBeCloseTo(5.915, 3);
    expect(lap(26)).toBeCloseTo(6.134, 3);
    expect(lap(24)).toBeCloseTo(6.164, 3);
  });

  it("adds the same step for every halving of the power", () => {
    const step = lap(100) - lap(200);
    expect(lap(50) - lap(100)).toBeCloseTo(step, 6);
    expect(step).toBeCloseTo((5 * 0.3 * Math.LN2) / Math.log(50), 6);
  });

  it("is never faster for less power", () => {
    let previous = lap(500);
    for (let w = 490; w >= 10; w -= 10) {
      const current = lap(w);
      expect(current).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
  });

  it("scales with slow_s and with S1", () => {
    expect(lap(10, withFlow({ slow_s: 8 }))).toBeCloseTo(10.4, 6);
    // S1 = 1000 W (peak 12 kW): 20 W is S1/50.
    expect(lap(20, withFlow({ peak_w: 12000 }))).toBeCloseTo(6.5, 6);
  });

  it("stays at slow_s when S1 is 0", () => {
    expect(lap(0, withFlow({ min_w: 0, slow_below_w: 0 }))).toBeCloseTo(5, 6);
  });
});

describe("line width by flow (REQ K-17)", () => {
  it("leaves every line at its base while the scale is 1, the default", () => {
    expect(lineFactor(0, 3000, 1)).toBe(1);
    expect(lineFactor(500, 3000, 1)).toBe(1);
    expect(lineFactor(3000, 3000, 1)).toBe(1);
  });

  it("gives the busiest line the whole scale and a line without flow the base", () => {
    expect(lineFactor(3000, 3000, 3)).toBe(3);
    expect(lineFactor(0, 3000, 3)).toBe(1);
    expect(lineFactor(100, 0, 3)).toBe(1);
  });

  it("follows the square root, so a quarter of the busiest is already halfway", () => {
    expect(lineFactor(750, 3000, 3)).toBeCloseTo(2);
    expect(lineFactor(30, 3000, 3)).toBeGreaterThan(1.1);
  });

  it("never grows past the scale, and rises with the flow", () => {
    expect(lineFactor(4000, 3000, 3)).toBe(3);
    const widths = [100, 400, 900, 1600, 2500].map((w) => lineFactor(w, 3000, 4));
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThan(widths[i - 1]);
  });
});
