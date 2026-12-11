import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import { arcEase, arcGeometry, arcShift, listArc, listShift } from "../src/render/arc";
import type { RawConfig } from "../src/types";

/*
 * The arched list (REQ LZ-17): rows beside the drawing stand on an arc around
 * their node. Geometry only - the card measures and writes.
 */

const base = {
  type: "custom:enerlens-card",
  entities: { solar: "sensor.solar", grid: "sensor.grid" },
} as RawConfig;

describe("list.arc in the configuration", () => {
  it("is off by default and reads on", () => {
    expect(normalizeConfig(base).list.arc).toBe(false);
    expect(normalizeConfig({ ...base, list: { arc: true } } as RawConfig).list.arc).toBe(true);
  });

  it("an invalid value is an error, like every switch", () => {
    expect(() =>
      normalizeConfig({ ...base, list: { arc: "yes" } } as unknown as RawConfig),
    ).toThrow();
  });
});

describe("flow.radial in the configuration (L-16, 13.11.2026)", () => {
  it("is on by default (since 09.12.2026) and reads off", () => {
    expect(normalizeConfig(base).flow.radial).toBe(true);
    expect(normalizeConfig({ ...base, flow: { radial: true } } as RawConfig).flow.radial).toBe(
      true,
    );
    expect(normalizeConfig({ ...base, flow: { radial: false } } as RawConfig).flow.radial).toBe(
      false,
    );
  });

  it("an invalid value is an error, like every switch", () => {
    expect(() =>
      normalizeConfig({ ...base, flow: { radial: 1 } } as unknown as RawConfig),
    ).toThrow();
  });
});

describe("how far the rows move in", () => {
  const block = (rows: number[], over: Partial<Parameters<typeof arcGeometry>[0]> = {}) => ({
    side: 1 as const,
    nodeY: 200,
    nodeEdge: 140,
    rowsEdge: 240,
    rows,
    minRadius: 160,
    ...over,
  });

  it("at most half the free room, reached by the outermost row of a long list", () => {
    const g = arcGeometry(block([0, 100, 200, 300, 400]));
    expect(g.M).toBe(50);
    expect(arcShift(200, g)).toBeCloseTo(50, 5);
    expect(arcShift(0, g)).toBe(0);
  });

  it("the row level with the node stays out, the others move in the further they are", () => {
    const g = arcGeometry(block([120, 160, 200, 240, 280]));
    const shifts = [0, 40, 80].map((d) => arcShift(d, g));
    expect(shifts[0]).toBe(0);
    expect(shifts[1]).toBeGreaterThan(0);
    expect(shifts[2]).toBeGreaterThan(shifts[1]);
    for (const s of shifts) expect(s).toBeLessThanOrEqual(g.M + 1e-9);
  });

  it("a short list near the node bends little: the circle is never tighter than the minimum", () => {
    const g = arcGeometry(block([180, 220], { rowsEdge: 260 }));
    expect(g.M).toBe(60);
    expect(g.R).toBe(160);
    expect(arcShift(20, g)).toBeLessThan(2);
  });

  it("one row, or no room: nothing moves", () => {
    expect(arcGeometry(block([120])).M).toBe(0);
    expect(arcGeometry(block([0, 400], { rowsEdge: 130 })).M).toBe(0);
    expect(arcShift(150, arcGeometry(block([120])))).toBe(0);
  });

  it("rows on the left: the room is measured the other way round", () => {
    const g = arcGeometry(block([0, 400], { side: -1, nodeEdge: 300, rowsEdge: 200 }));
    expect(g.M).toBe(50);
  });

  it("the minimum circle grows with the card (K-12)", () => {
    const small = arcGeometry(block([180, 220], { rowsEdge: 260, minRadius: 160 * 0.8 }));
    expect(small.R).toBeCloseTo(128);
  });
});

describe("the arc changing", () => {
  it("glides from the old arc to the new with the glide's curve", () => {
    const from = { M: 10, R: 300 };
    const to = { M: 50, R: 200 };
    expect(arcEase(from, to, 0)).toEqual(from);
    expect(arcEase(from, to, 1)).toEqual(to);
    const half = arcEase(from, to, 0.5);
    expect(half.M).toBeGreaterThan(30);
    expect(half.M).toBeLessThan(50);
  });
});

/*
 * One arc over the whole list (LZ-17 "G", 21./22./26.11.2026): PV rows and
 * consumers of one list on a single arc around the middle of the list; the
 * row nearest that middle stays out.
 */
describe("one arc over the whole list (G)", () => {
  const pv = (rows: number[], free = 100) => ({ rows, free });
  const consumers = (rows: number[], free = 100) => ({ rows, free });

  it("its middle is halfway between the outermost row centres of both blocks", () => {
    const arc = listArc([pv([0, 34]), consumers([184, 218, 252])], 160);
    expect(arc.cy).toBe(126);
  });

  it("the smaller free room of the two blocks sets the reach", () => {
    const arc = listArc([pv([0, 100], 60), consumers([300, 400], 200)], 160);
    expect(arc.M).toBe(30);
  });

  it("a block without room keeps the whole list straight", () => {
    expect(listArc([pv([0, 100], 0), consumers([300, 400])], 160).M).toBe(0);
  });

  it("a block without rows does not count", () => {
    const arc = listArc([pv([], 10), consumers([0, 100, 200, 300, 400], 100)], 160);
    expect(arc.M).toBe(50);
    expect(arc.cy).toBe(200);
  });

  it("one row in all: no arc", () => {
    expect(listArc([pv([120]), consumers([])], 160).M).toBe(0);
  });

  it("the topmost and the bottommost row move in alike", () => {
    const rows = [0, 30, 60, 250, 290, 330, 370];
    const arc = listArc([pv(rows.slice(0, 3)), consumers(rows.slice(3))], 160);
    expect(listShift(0, arc)).toBeCloseTo(listShift(370, arc), 6);
    expect(listShift(0, arc)).toBeGreaterThan(0);
  });

  it("the row nearest the middle stays out, even with the middle in a gap", () => {
    const rows = [0, 34, 184, 218, 252];
    const arc = listArc([pv(rows.slice(0, 2), 60), consumers(rows.slice(2), 60)], 160);
    expect(listShift(184, arc)).toBe(0);
    expect(listShift(0, arc)).toBeGreaterThan(listShift(34, arc));
    expect(listShift(34, arc)).toBeGreaterThan(0);
  });

  it("two rows stay straight", () => {
    const arc = listArc([pv([0]), consumers([200])], 160);
    expect(listShift(0, arc)).toBe(0);
    expect(listShift(200, arc)).toBe(0);
  });

  it("the middle glides with the arc when rows come or go (L-8)", () => {
    const from = { M: 30, R: 300, cy: 100 };
    const to = { M: 30, R: 300, cy: 140 };
    const half = arcEase(from, to, 0.5);
    expect(half.cy).toBeGreaterThan(100);
    expect(half.cy).toBeLessThan(140);
    expect(arcEase(from, to, 1).cy).toBe(140);
  });

  it("a row gone does not make the others step: the lift glides with the arc", () => {
    const before = [0, 34, 184, 218, 252];
    const after = [0, 34, 218, 252]; // the row nearest the middle went
    const from = listArc([pv(before.slice(0, 2), 60), consumers(before.slice(2), 60)], 160);
    const to = listArc([pv(after.slice(0, 2), 60), consumers(after.slice(2), 60)], 160);
    // On the first frame of the glide every row stands where it stood.
    const first = arcEase(from, to, 0);
    for (const y of after) expect(listShift(y, first)).toBeCloseTo(listShift(y, from), 6);
    // Half way, between the two.
    const half = arcEase(from, to, 0.5);
    expect(half.lift).toBeGreaterThan(Math.min(from.lift ?? 0, to.lift ?? 0) - 1e-9);
    expect(half.lift).toBeLessThan(Math.max(from.lift ?? 0, to.lift ?? 0) + 1e-9);
  });

  it("an arc without a middle takes the new one at once", () => {
    expect(arcEase({ M: 0, R: 160 }, { M: 30, R: 300, cy: 120 }, 0.5).cy).toBe(120);
  });
});
