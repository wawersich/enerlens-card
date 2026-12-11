import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type FieldFan,
  crosses,
  exitDirection,
  fanPath,
  fieldFan,
  fieldPath,
  fieldTightness,
  samplePath,
} from "../src/render/fan-path";

/*
 * Lines from one point, as field lines (REQ L-23, 10.12.2026): with
 * flow.radial false all lines of a fan leave one point while there is room;
 * the tighter it gets, the further the exits move apart. Where something is
 * in the way the whole fan deforms alike - first all lines bend later, then
 * the exits spread further. Consumers and PV alike.
 */

const centre = { x: 100, y: 200 };
const radius = 40;
const lead = 10;
const start = (d: string) => {
  const [x, y] = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return { x, y };
};
const angleOf = (d: string, side = 1) => {
  const s = start(d);
  return Math.atan2(s.y - centre.y, side * (s.x - centre.x));
};
const deg = (rad: number) => (rad * 180) / Math.PI;
/** Rows from `top` to `bottom`, `n` of them, their line ends at x. */
const column = (n: number, top: number, bottom: number, x: number, prefix = "r") =>
  Array.from({ length: n }, (_, i) => ({
    key: `${prefix}${i}`,
    x,
    y: n === 1 ? top : top + ((bottom - top) * i) / (n - 1),
  }));
const fan = (rows: FieldFan["rows"], more: Partial<FieldFan> = {}): FieldFan => ({
  centre,
  radius,
  side: 1,
  rows,
  obstacles: [],
  lead,
  ...more,
});
const commonExit = (rows: FieldFan["rows"], side: 1 | -1 = 1) => {
  const rowX = side === 1 ? Math.min(...rows.map((r) => r.x)) : Math.max(...rows.map((r) => r.x));
  const dir = exitDirection(
    centre,
    rows.map((r) => r.y),
    side,
    rowX,
  );
  return { dir, at: { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius } };
};
const noCrossing = (paths: string[]) => {
  const pts = paths.map((d) => samplePath(d));
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) expect(crosses(pts[i], pts[j])).toBe(false);
};

describe("how tight a fan is (L-23)", () => {
  // The rows reach 100 px above and below the node's middle.
  const rows = (x: number) => column(5, 100, 300, x);
  it("reach over room: 2 or less is one point, 6 or more all apart, linear between", () => {
    // Room from the circle's edge (x = 140) to the nearest row.
    expect(fieldTightness(fan(rows(190)))).toEqual({ e: 2, s0: 0 });
    expect(fieldTightness(fan(rows(165)))).toEqual({ e: 4, s0: 0.5 });
    expect(fieldTightness(fan(rows(155))).s0).toBeCloseTo(1);
    expect(fieldTightness(fan(rows(400))).s0).toBe(0);
  });
  it("the nearest row counts for the room, the farthest one for the reach", () => {
    const r = rows(190).map((row, i) => (i === 2 ? { ...row, x: 165 } : row));
    expect(fieldTightness(fan(r)).e).toBeCloseTo(4);
  });
  it("a list touching the circle is as tight as it gets", () => {
    expect(fieldTightness(fan(rows(130))).s0).toBe(1);
  });
});

describe("one line of the fan (L-23)", () => {
  it("bending as early as ever: exactly the common exit's line", () => {
    const { dir, at } = commonExit([{ key: "a", x: 300, y: 320 }]);
    const a = Math.atan2(dir.y, dir.x);
    expect(fieldPath(centre, radius, 1, a, { x: 300, y: 320 }, lead, 0)).toBe(
      fanPath(at, dir, { x: 300, y: 320 }, lead),
    );
  });
  it("bending later holds the exit's height further towards the row", () => {
    const row = { x: 300, y: 320 };
    const early = samplePath(fieldPath(centre, radius, 1, 0, row, lead, 0));
    const late = samplePath(fieldPath(centre, radius, 1, 0, row, lead, 1));
    const yAt = (pts: { x: number; y: number }[], x: number) =>
      pts.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best)).y;
    expect(yAt(late, 200)).toBeLessThan(yAt(early, 200) - 10);
    expect(late.at(-1)).toEqual(row);
  });
  it("rows on the left: mirrored", () => {
    const d = fieldPath(centre, radius, -1, 0.3, { x: -100, y: 260 }, lead, 0.5);
    expect(start(d).x).toBeLessThan(centre.x);
    expect(samplePath(d).at(-1)).toEqual({ x: -100, y: 260 });
  });
});

describe("a fan of field lines (L-23)", () => {
  it("with room: every line from the common exit, as before", () => {
    const rows = column(6, 120, 380, 400);
    const got = fieldFan(fan(rows));
    expect(got.share).toBe(0);
    expect(got.lay).toEqual({ k: 0, late: 0 });
    const { dir, at } = commonExit(rows);
    for (const r of rows) expect(got.lines.get(r.key)).toBe(fanPath(at, dir, r, lead));
  });

  it("tight: every line leaves towards its own row", () => {
    const rows = column(6, 60, 340, 160);
    const got = fieldFan(fan(rows));
    expect(got.share).toBe(1);
    for (const r of rows) {
      const own = Math.atan2(r.y - centre.y, r.x - centre.x);
      const clamped = Math.max(-80, Math.min(80, deg(own)));
      expect(deg(angleOf(got.lines.get(r.key) as string))).toBeCloseTo(clamped, 0);
    }
  });

  it("half tight: the exits halfway between the common exit and their own", () => {
    const rows = column(5, 100, 300, 165);
    const got = fieldFan(fan(rows));
    expect(got.share).toBeCloseTo(0.5);
    const angles = rows.map((r) => angleOf(got.lines.get(r.key) as string));
    // In the order of the rows, apart from each other.
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
    // c + s·(β − c) with c = α0·(1 − s).
    const { dir } = commonExit(rows);
    const a0 = Math.atan2(dir.y, dir.x);
    const c = a0 * 0.5;
    rows.forEach((r, i) => {
      const own = Math.atan2(r.y - centre.y, r.x - centre.x);
      expect(angles[i]).toBeCloseTo(c + 0.5 * (own - c), 1);
    });
  });

  it("the exits move apart steadily as it gets tighter: no jump", () => {
    let last: number[] | undefined;
    for (let x = 200; x >= 150; x -= 1) {
      const rows = column(5, 100, 300, x);
      const got = fieldFan(fan(rows));
      const angles = rows.map((r) => angleOf(got.lines.get(r.key) as string));
      if (last) {
        const before = last;
        angles.forEach((a, i) => expect(Math.abs(deg(a - before[i]))).toBeLessThan(6));
      }
      last = angles;
    }
  });

  it("one row: its exit is the common exit, however tight", () => {
    const rows = [{ key: "a", x: 150, y: 330 }];
    const got = fieldFan(fan(rows));
    const { dir } = commonExit(rows);
    // The path's start is written to a tenth of a pixel.
    expect(angleOf(got.lines.get("a") as string)).toBeCloseTo(Math.atan2(dir.y, dir.x), 2);
  });

  it("rows level with the node: straight out at three o'clock", () => {
    const rows = [{ key: "a", x: 300, y: 200 }];
    const got = fieldFan(fan(rows));
    expect(start(got.lines.get("a") as string)).toEqual({ x: 140, y: 200 });
  });

  it("no two lines of a fan cross, tight or not", () => {
    for (const x of [400, 200, 170, 150]) {
      const rows = column(9, 40, 380, x);
      const got = fieldFan(fan(rows));
      noCrossing(rows.map((r) => got.lines.get(r.key) as string));
    }
  });

  it("rows on the left: mirrored", () => {
    const rows = column(5, 100, 300, 35);
    const got = fieldFan(fan(rows, { side: -1 }));
    expect(got.share).toBeCloseTo(0.5);
    for (const r of rows) expect(start(got.lines.get(r.key) as string).x).toBeLessThan(centre.x);
    noCrossing(rows.map((r) => got.lines.get(r.key) as string));
  });

  it("a line turned for a label takes the lines between it and level along (L-16 rule)", () => {
    // Tight, all rows below; a label right where the lowest line would leave.
    const rows = column(5, 210, 330, 160);
    const label = { left: 115, top: 245, right: 150, bottom: 262 };
    const got = fieldFan(fan(rows, { boxes: [label] }));
    const angles = rows.map((r) => angleOf(got.lines.get(r.key) as string));
    for (let i = 1; i < angles.length; i++)
      expect(angles[i]).toBeGreaterThanOrEqual(angles[i - 1] - 1e-9);
    for (const r of rows) {
      for (const p of samplePath(got.lines.get(r.key) as string)) {
        const inside =
          p.x > label.left && p.x < label.right && p.y > label.top && p.y < label.bottom;
        expect(inside).toBe(false);
      }
    }
  });

  it("something in the way: the whole fan bends later, all lines alike, before it spreads", () => {
    // Rows far down beside a node the lines would cut through when they bend early.
    const rows = column(4, 120, 330, 330);
    const block = { x: 210, y: 300, r: 40 };
    const got = fieldFan(fan(rows, { obstacles: [block] }));
    expect(got.share).toBe(0);
    expect(got.lay.late).toBeGreaterThan(0);
    expect(got.crossings + got.hits).toBe(0);
    // Every line from the same point.
    const starts = rows.map((r) => start(got.lines.get(r.key) as string));
    for (const s of starts) expect(s).toEqual(starts[0]);
  });

  it("no free lay: rather over a circle than across another line, then the smallest change", () => {
    const rows = column(5, 100, 300, 400);
    // A node over the whole list: every lay runs into it.
    const wall = { x: 330, y: 200, r: 150 };
    const got = fieldFan(fan(rows, { obstacles: [wall] }));
    expect(got.hits).toBeGreaterThan(0);
    expect(got.crossings).toBe(0);
    expect(got.lay).toEqual({ k: 0, late: 0 });
  });

  it("no free lay: a lay over a circle wins against one across another line", () => {
    const rows = column(3, 200, 300, 400);
    // The other fan's line crosses the early bend; a small node sits where
    // the late bend runs.
    const other = "M220,223 L220,247";
    const block = { x: 330, y: 235, r: 10 };
    const early = fieldFan(
      fan(rows, { obstacles: [block], others: [other], lay: { k: 0, late: 0 } }),
    );
    const across = [...early.lines.values()].filter((d) =>
      crosses(samplePath(d), samplePath(other)),
    );
    expect(across.length).toBeGreaterThan(0);
    const got = fieldFan(fan(rows, { obstacles: [block], others: [other] }));
    expect(got.crossings).toBe(0);
    expect(got.hits).toBeGreaterThan(0);
  });

  it("a given lay is drawn as it is, without a search (while gliding)", () => {
    const rows = column(5, 100, 300, 165);
    const got = fieldFan(fan(rows, { lay: { k: 0.4, late: 0.3 } }));
    expect(got.lay).toEqual({ k: 0.4, late: 0.3 });
    expect(got.share).toBeCloseTo(0.5 + 0.4 * 0.5);
  });
});

describe("the reported card: cross, 7 consumers, 13 PV sources, about 540 px (L-23)", () => {
  const F = JSON.parse(readFileSync(new URL("./field-fan.fixture.json", import.meta.url), "utf8"));
  const house = F.consumer.centre;
  const noGo = (x: number, y: number) => x < F.fanEdge && y > F.houseY - 6;
  const consumers = (): FieldFan => ({
    centre: F.consumer.centre,
    radius: F.consumer.radius,
    side: 1,
    rows: F.consumer.rows,
    obstacles: F.consumer.obstacles,
    boxes: F.consumer.boxes,
    lead: F.consumer.lead,
  });

  it("the consumers' fan is free", () => {
    const got = fieldFan(consumers());
    expect(got.crossings + got.hits).toBe(0);
  });

  it("the PV lines leave one point, bend later and pass the house, crossing no consumer line", () => {
    const own = fieldFan(consumers());
    const others = [...own.lines.values()];
    const got = fieldFan({
      centre: F.solar.centre,
      radius: F.solar.radius,
      side: 1,
      rows: F.solar.rows,
      obstacles: F.solar.obstacles,
      boxes: F.solar.boxes,
      noGo,
      others,
      lead: F.solar.lead,
    });
    expect(got.share).toBe(0);
    expect(got.lay.late).toBeGreaterThan(0);
    expect(got.crossings + got.hits).toBe(0);
    const theirs = others.map((d) => samplePath(d));
    for (const r of F.solar.rows) {
      const pts = samplePath(got.lines.get(r.key) as string);
      for (const p of pts)
        expect(Math.hypot(p.x - house.x, p.y - house.y)).toBeGreaterThan(F.consumer.radius);
      for (const t of theirs) expect(crosses(pts, t)).toBe(false);
    }
  });

  it("a search with no free lay stays fast", () => {
    // 13 rows into a wall, against eight lines of the other fan.
    const wall = { x: F.solar.rows[0].x, y: F.solar.centre.y, r: 400 };
    const t0 = performance.now();
    fieldFan({
      centre: F.solar.centre,
      radius: F.solar.radius,
      side: 1,
      rows: F.solar.rows,
      obstacles: [wall],
      others: F.solar.others,
      lead: F.solar.lead,
    });
    expect(performance.now() - t0).toBeLessThan(100);
  });
});
