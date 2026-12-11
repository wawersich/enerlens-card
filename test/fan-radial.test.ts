import { describe, expect, it } from "vitest";
import { crosses, radialFan, radialFanTier, radialPath, samplePath } from "../src/render/fan-path";

/*
 * Radial fan lines (REQ L-16 as changed on 13.11.2026): each line leaves the
 * node on its own radius, turns aside for other nodes and labels, and no two
 * lines cross.
 */

const centre = { x: 100, y: 200 };
const radius = 40;
const start = (d: string) => {
  const [x, y] = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return { x, y };
};
const angleOf = (d: string, side = 1) => {
  const s = start(d);
  return Math.atan2(s.y - centre.y, side * (s.x - centre.x));
};
const deg = (rad: number) => (rad * 180) / Math.PI;

describe("one radial line", () => {
  it("level row: straight out at three o'clock and into the row", () => {
    const d = radialPath(centre, radius, 1, 0, { x: 300, y: 200 });
    expect(start(d)).toEqual({ x: 140, y: 200 });
    const pts = samplePath(d);
    expect(pts.at(-1)).toEqual({ x: 300, y: 200 });
    expect(pts.every((p) => Math.abs(p.y - 200) < 1e-6)).toBe(true);
  });

  it("leaves on the circle at its angle and runs level into the row", () => {
    const a = -Math.PI / 6;
    const d = radialPath(centre, radius, 1, a, { x: 300, y: 100 });
    const s = start(d);
    expect(Math.hypot(s.x - centre.x, s.y - centre.y)).toBeCloseTo(radius, 1);
    expect(angleOf(d)).toBeCloseTo(a, 2);
    const pts = samplePath(d);
    const [a1, a2] = pts.slice(-2);
    expect(Math.abs(a2.y - a1.y)).toBeLessThan(Math.abs(a2.x - a1.x));
  });

  it("rows on the left: mirrored", () => {
    const right = start(radialPath(centre, radius, 1, 0.4, { x: 300, y: 300 }));
    const left = start(radialPath(centre, radius, -1, 0.4, { x: -100, y: 300 }));
    expect(left.x - centre.x).toBeCloseTo(-(right.x - centre.x), 1);
    expect(left.y).toBeCloseTo(right.y, 1);
  });
});

describe("a radial fan", () => {
  const rows = [
    { key: "a", x: 300, y: 120 },
    { key: "b", x: 300, y: 170 },
    { key: "c", x: 300, y: 220 },
    { key: "d", x: 300, y: 270 },
  ];

  it("each line on its own radius, towards its row", () => {
    const fan = radialFan({ centre, radius, side: 1, rows, obstacles: [] });
    expect(fan).toBeDefined();
    for (const row of rows) {
      const own = Math.atan2(row.y - centre.y, row.x - centre.x);
      expect(angleOf(fan?.get(row.key) as string)).toBeCloseTo(own, 2);
    }
  });

  it("never steeper than 80 degrees", () => {
    const fan = radialFan({
      centre,
      radius,
      side: 1,
      rows: [{ key: "a", x: 110, y: -400 }],
      obstacles: [],
    });
    expect(deg(angleOf(fan?.get("a") as string))).toBeCloseTo(-80, 0);
  });

  it("rows on the left: mirrored", () => {
    const left = rows.map((r) => ({ ...r, x: 2 * centre.x - r.x }));
    const fan = radialFan({ centre, radius, side: -1, rows: left, obstacles: [] });
    for (const row of left) {
      const own = Math.atan2(row.y - centre.y, centre.x - row.x);
      expect(angleOf(fan?.get(row.key) as string, -1)).toBeCloseTo(own, 2);
    }
  });

  // The battery under the house in the square (Markus 13.11.2026).
  const battery = { x: 130, y: 330, r: 40 + 14 };
  const low = [
    { key: "a", x: 260, y: 200 },
    { key: "b", x: 260, y: 260 },
    { key: "c", x: 260, y: 320 },
    { key: "d", x: 260, y: 380 },
  ];

  it("a line that would touch another node turns towards the rows until clear", () => {
    const fan = radialFan({ centre, radius, side: 1, rows: low, obstacles: [battery] });
    expect(fan).toBeDefined();
    const d = fan?.get("d") as string;
    const own = Math.atan2(380 - centre.y, 260 - centre.x);
    expect(angleOf(d)).toBeLessThan(own);
    for (const p of samplePath(d)) {
      expect(Math.hypot(p.x - battery.x, p.y - battery.y)).toBeGreaterThanOrEqual(battery.r);
    }
  });

  it("a turned line takes the lines between it and the horizontal along: none crosses", () => {
    const fan = radialFan({ centre, radius, side: 1, rows: low, obstacles: [battery] });
    const angles = low.map((r) => angleOf(fan?.get(r.key) as string));
    for (let i = 1; i < angles.length; i++)
      expect(angles[i]).toBeGreaterThanOrEqual(angles[i - 1] - 1e-3);
    const lines = low.map((r) => samplePath(fan?.get(r.key) as string));
    for (let i = 0; i < lines.length; i++)
      for (let j = i + 1; j < lines.length; j++) expect(crosses(lines[i], lines[j])).toBe(false);
  });

  it("above the node too: a turned line takes the lines below it along, none crosses", () => {
    // A node above the house on the rows' side, as PV in the square.
    const above = { x: 130, y: 70, r: 40 + 14 };
    const high = [
      { key: "a", x: 260, y: 20 },
      { key: "b", x: 260, y: 80 },
      { key: "c", x: 260, y: 140 },
      { key: "d", x: 260, y: 200 },
    ];
    const fan = radialFan({ centre, radius, side: 1, rows: high, obstacles: [above] });
    expect(fan).toBeDefined();
    const angles = high.map((r) => angleOf(fan?.get(r.key) as string));
    expect(angles[0]).toBeGreaterThan(Math.atan2(20 - centre.y, 260 - centre.x));
    for (let i = 1; i < angles.length; i++)
      expect(angles[i]).toBeGreaterThanOrEqual(angles[i - 1] - 1e-3);
    const lines = high.map((r) => samplePath(fan?.get(r.key) as string));
    for (let i = 0; i < lines.length; i++)
      for (let j = i + 1; j < lines.length; j++) expect(crosses(lines[i], lines[j])).toBe(false);
    for (const pts of lines)
      for (const p of pts)
        expect(Math.hypot(p.x - above.x, p.y - above.y)).toBeGreaterThanOrEqual(above.r);
  });

  it("keeps out of a node's label", () => {
    // "Haus" below the house, as in the cross and the triangle.
    const label = { left: 85, top: 245, right: 145, bottom: 262 };
    const fan = radialFan({
      centre,
      radius,
      side: 1,
      rows: [{ key: "a", x: 180, y: 420 }],
      obstacles: [],
      boxes: [label],
    });
    expect(fan).toBeDefined();
    for (const p of samplePath(fan?.get("a") as string)) {
      const inside = p.x > label.left && p.x < label.right && p.y > label.top && p.y < label.bottom;
      expect(inside).toBe(false);
    }
  });

  it("no clear way: still radial, the step with the fewest crossings, said not free (L-23)", () => {
    const wall = { x: 200, y: 200, r: 60 };
    const found = radialFanTier({ centre, radius, side: 1, rows, obstacles: [wall] });
    expect(found?.lines.size).toBe(rows.length);
    expect(found?.free).toBe(false);
    const pts = rows.map((r) => samplePath(found?.lines.get(r.key) as string));
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) expect(crosses(pts[i], pts[j])).toBe(false);
  });

  it("while rows glide it draws anyway, once found clear at rest", () => {
    const wall = { x: 200, y: 200, r: 60 };
    const fan = radialFan({ centre, radius, side: 1, rows, obstacles: [wall], force: true });
    expect(fan?.size).toBe(rows.length);
  });

  it("would it cross the other fan: still radial, said not free (L-23)", () => {
    const other = "M150,100 L150,400";
    const found = radialFanTier({ centre, radius, side: 1, rows, obstacles: [], others: [other] });
    expect(found?.lines.size).toBe(rows.length);
    expect(found?.free).toBe(false);
  });

  it("keeps out of a no-go area", () => {
    const noGo = (x: number, y: number) => x < 200 && y > 230;
    const fan = radialFan({ centre, radius, side: 1, rows, obstacles: [], noGo });
    expect(fan).toBeDefined();
    for (const r of rows) {
      for (const p of samplePath(fan?.get(r.key) as string)) expect(noGo(p.x, p.y)).toBe(false);
    }
  });
});

describe("crossing lines", () => {
  it("an X crosses, parallel lines and a shared end do not", () => {
    const a = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(
      crosses(a, [
        { x: 0, y: 10 },
        { x: 10, y: 0 },
      ]),
    ).toBe(true);
    expect(
      crosses(a, [
        { x: 0, y: 1 },
        { x: 10, y: 11 },
      ]),
    ).toBe(false);
    expect(
      crosses(a, [
        { x: 10, y: 10 },
        { x: 20, y: 0 },
      ]),
    ).toBe(false);
  });
});

/*
 * The fallback in steps (L-16, 09.12.2026): a narrow card with many rows,
 * the lowest lines turned off the node's label - before, they met on one
 * exit, "crossed" by fractions of a pixel, and the whole fan fell back to the
 * common exit. Geometry of the reported card, with neutral keys.
 */
const MANY = {
  centre: { x: 100, y: 200 },
  radius: 40,
  side: 1 as const,
  lead: 7.9,
  rows: [
    [165, 17],
    [168, 78],
    [169, 125],
    [170, 164],
    [170, 203],
    [170, 242],
    [169, 289],
    [167, 343],
    [165, 389],
    [163, 428],
    [159, 475],
    [155, 521],
  ].map(([x, y], i) => ({ key: `r${i}`, x, y })),
  obstacles: [
    { x: 12.5, y: 112.5, r: 54 },
    { x: -75, y: 200, r: 54 },
    { x: 12.5, y: 287.5, r: 54 },
  ],
  boxes: [
    { left: 5, top: 50, right: 20, bottom: 64 },
    { left: -87, top: 248, right: -63, bottom: 263 },
    { left: 86, top: 248, right: 114, bottom: 263 },
    { left: -8, top: 335, right: 33, bottom: 350 },
  ],
};

describe("the fallback in steps (L-16, 09.12.2026)", () => {
  const starts = (lines: Map<string, string>) =>
    MANY.rows.map((r) => start(lines.get(r.key) as string));

  it("many rows under the node's label: still radial", () => {
    expect(radialFan(MANY)).toBeDefined();
  });

  it("each line on its own exit, in the order of the rows, none crossing", () => {
    const lines = radialFan(MANY) as Map<string, string>;
    const s = starts(lines);
    for (let i = 1; i < s.length; i++) {
      const gap = Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
      expect(gap).toBeGreaterThan(1);
    }
    const sampled = MANY.rows.map((r) => samplePath(lines.get(r.key) as string));
    for (let i = 0; i < sampled.length; i++)
      for (let j = i + 1; j < sampled.length; j++)
        expect(crosses(sampled[i], sampled[j])).toBe(false);
  });

  it("the plain fan is kept where it works: the first step comes first", () => {
    const rows = [
      { key: "a", x: 300, y: 100 },
      { key: "b", x: 300, y: 300 },
    ];
    expect(radialFanTier({ centre, radius, side: 1, rows, obstacles: [] })?.tier).toBe(0);
  });

  it("too many rows for a gap: the lowest share one exit and fan out nested", () => {
    // Eight more rows below, the lowest crowding the label.
    const rows = [
      ...MANY.rows,
      ...Array.from({ length: 8 }, (_, i) => ({ key: `x${i}`, x: 152 - 3 * i, y: 568 + 47 * i })),
    ];
    const found = radialFanTier({ ...MANY, rows });
    expect(found?.tier).toBe(4);
    // The lowest rows share one exit.
    const exits = rows.map((r) => start(found?.lines.get(r.key) as string));
    const shared = exits.filter(
      (e, i) => i > 0 && e.x === exits[i - 1].x && e.y === exits[i - 1].y,
    );
    expect(shared.length).toBeGreaterThan(0);
    const sampled = rows.map((r) => samplePath(found?.lines.get(r.key) as string));
    for (let i = 0; i < sampled.length; i++)
      for (let j = i + 1; j < sampled.length; j++)
        expect(crosses(sampled[i], sampled[j])).toBe(false);
  });

  it("while rows glide the step found at rest is drawn again", () => {
    const rest = radialFanTier(MANY);
    expect(rest).toBeDefined();
    const again = radialFan({ ...MANY, force: true, tier: rest?.tier });
    for (const r of MANY.rows) expect(again?.get(r.key)).toBe(rest?.lines.get(r.key));
  });

  it("a gap never moves a line past the horizontal or beyond 80 degrees (review 09.12.2026)", () => {
    // All rows above the node, a label pushing the lowest ones down.
    const fan = {
      centre: { x: 0, y: 0 },
      radius: 12,
      side: 1 as const,
      lead: 6,
      obstacles: [],
      rows: [
        [187, -132],
        [180, -119],
        [179, -117],
        [186, -90],
        [179, -74],
        [185, -54],
        [186, -43],
        [186, -26],
        [186, -8],
      ].map(([x, y], i) => ({ key: `u${i}`, x, y })),
      boxes: [{ left: 83, top: -95, right: 97, bottom: -81 }],
    };
    const found = radialFanTier(fan);
    if (!found) return;
    let previous = Number.NEGATIVE_INFINITY;
    for (const r of fan.rows) {
      const e = start(found.lines.get(r.key) as string);
      const a = Math.atan2(e.y - fan.centre.y, e.x - fan.centre.x);
      expect(Math.abs(deg(a))).toBeLessThanOrEqual(80.5);
      // A row above the node leaves level or upwards.
      expect(a).toBeLessThanOrEqual(1e-6);
      expect(a).toBeGreaterThanOrEqual(previous - 1e-6);
      previous = a;
    }
  });

  it("a line with no clear way of its own: radial all the same, said not free (L-23)", () => {
    const rows = [
      { key: "a", x: 300, y: 100 },
      { key: "b", x: 300, y: 300 },
    ];
    // A node right in front of the rows, level with the house.
    const found = radialFanTier({
      centre,
      radius,
      side: 1,
      rows,
      obstacles: [{ x: 220, y: 200, r: 200 }],
    });
    expect(found?.lines.size).toBe(2);
    expect(found?.free).toBe(false);
  });
});
