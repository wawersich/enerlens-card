/**
 * Geometry of the fans and of the lists beside the drawing, kept apart from
 * the DOM so it can be tested on its own (REQ L-16, L-17, PV-7).
 *
 * Everything is in the overlay's CSS pixels, y downwards.
 */

export interface Point {
  x: number;
  y: number;
}

/** A circle the lines keep clear of; `r` already holds the clearance. */
export interface Obstacle extends Point {
  r: number;
}

/** Steepest exit against the horizontal, in degrees (L-16). */
const MAX_EXIT_DEG = 80;

/**
 * Where a fan leaves its node (L-16): perpendicular to the circle, towards
 * the middle of its rows - unweighted, since a strong first row pulled the
 * exit too far up (Markus, 24.10.2026). `side` is 1 for rows to the right,
 * -1 for rows to the left (mirrored, AN-3); `rowX` is where the rows start.
 * No rows, or rows level with the node: three (or nine) o'clock.
 */
export function exitDirection(
  centre: Point,
  rowYs: readonly number[],
  side: 1 | -1,
  rowX = centre.x + side * 200,
): Point {
  if (rowYs.length === 0) return { x: side, y: 0 };
  const y = rowYs.reduce((sum, value) => sum + value, 0) / rowYs.length;
  const dx = Math.max(1, side * (rowX - centre.x));
  const limit = (MAX_EXIT_DEG * Math.PI) / 180;
  const angle = Math.max(-limit, Math.min(limit, Math.atan2(y - centre.y, dx)));
  // A level exit stays exactly level: no hairline tilt from rounding.
  if (Math.abs(angle) < 1e-9) return { x: side, y: 0 };
  return { x: side * Math.cos(angle), y: Math.sin(angle) };
}

const f = (v: number) => v.toFixed(1);

/**
 * One fan line: out of the node along `dir` - a short straight piece first
 * when the exit is not level, so it leaves perpendicular to the circle -
 * then bending to the row's height over 60 % of the way (40 to 160 px) and
 * running straight into the row (L-13). Rows to the left are mirrored.
 */
export function fanPath(origin: Point, dir: Point, row: Point, lead = 10): string {
  const straight = dir.y === 0 ? 0 : lead;
  const p = { x: origin.x + dir.x * straight, y: origin.y + dir.y * straight };
  const side = row.x < p.x ? -1 : 1;
  const span = Math.abs(row.x - p.x);
  const knee = Math.min(160, Math.max(40, span * 0.6));
  const kx = p.x + side * Math.min(knee, span);
  const c = knee / 2;
  const head =
    straight > 0
      ? `M${f(origin.x)},${f(origin.y)} L${f(p.x)},${f(p.y)}`
      : `M${f(origin.x)},${f(origin.y)}`;
  return `${head} C${f(p.x + Math.abs(dir.x) * side * c)},${f(p.y + dir.y * c)} ${f(kx - side * c)},${f(row.y)} ${f(kx)},${f(row.y)} L${f(row.x)},${f(row.y)}`;
}

/**
 * Points along a path of M, L and C commands as this module writes them -
 * enough to tell whether a line comes near something.
 */
export function samplePath(d: string, steps = 24): Point[] {
  const out: Point[] = [];
  const tokens = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? [];
  let at: Point = { x: 0, y: 0 };
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const command = tokens[i++];
    if (command === "M") {
      at = { x: num(), y: num() };
      out.push(at);
    } else if (command === "L") {
      const to = { x: num(), y: num() };
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        out.push({ x: at.x + (to.x - at.x) * t, y: at.y + (to.y - at.y) * t });
      }
      at = to;
    } else if (command === "C") {
      const c1 = { x: num(), y: num() };
      const c2 = { x: num(), y: num() };
      const to = { x: num(), y: num() };
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        out.push({
          x: u * u * u * at.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * to.x,
          y: u * u * u * at.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * to.y,
        });
      }
      at = to;
    }
  }
  return out;
}

export interface Block {
  /** Where the layout put it. */
  top: number;
  height: number;
  /** Centre height of its node. */
  node: number;
}

/**
 * One list alone on its side of the drawing (AN-3, L-17): taller than the
 * drawing it stays where the layout put it, otherwise as near the middle of
 * its node as it can, never past the drawing's top or bottom. Returns how far
 * to move it.
 */
export function placeBlock(drawing: { top: number; bottom: number }, block: Block): number {
  if (block.height > drawing.bottom - drawing.top) return 0;
  const top = Math.min(
    drawing.bottom - block.height,
    Math.max(drawing.top, block.node - block.height / 2),
  );
  return Math.round(top - block.top);
}

/**
 * Two lists on one side of the drawing (L-17): together taller than the
 * drawing they stay where the layout put them - the drawing stands in their
 * middle. Otherwise each one as near the middle of its node as it can, never
 * past the drawing's top or bottom, parting where they meet only as far as
 * they must. Returns how far to move each.
 */
export function placeBlocks(p: {
  drawing: { top: number; bottom: number };
  pv: Block;
  consumers: Block;
  gap: number;
}): { pv: number; consumers: number } {
  const { drawing, pv, consumers, gap } = p;
  if (pv.height + gap + consumers.height > drawing.bottom - drawing.top) {
    return { pv: 0, consumers: 0 };
  }
  let pvTop = pv.node - pv.height / 2;
  let consumersTop = consumers.node - consumers.height / 2;
  const overlap = pvTop + pv.height + gap - consumersTop;
  if (overlap > 0) {
    pvTop -= overlap / 2;
    consumersTop += overlap / 2;
  }
  if (pvTop < drawing.top) {
    consumersTop = Math.max(consumersTop, drawing.top + pv.height + gap);
    pvTop = drawing.top;
  }
  if (consumersTop + consumers.height > drawing.bottom) {
    consumersTop = drawing.bottom - consumers.height;
    pvTop = Math.min(pvTop, consumersTop - gap - pv.height);
  }
  return { pv: Math.round(pvTop - pv.top), consumers: Math.round(consumersTop - consumers.top) };
}

/** A box a line must not run through - a node's label (L-16). */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** One row a radial line runs to. */
export interface RadialRow extends Point {
  key: string;
}

/** Room around a label a line keeps clear of. */
const BOX_MARGIN = 3;
/** Steps from the line's own angle to the horizontal when it has to turn. */
const TURN_STEPS = 40;

/** How far a radial line holds its direction: 0.4 of its reach, 6-80 px. */
function radialHandle(reach: number): number {
  return Math.min(80, Math.max(6, reach * 0.4));
}

/** Where a radial line leaves its lead and turns towards its row. */
function radialBend(
  centre: Point,
  radius: number,
  side: 1 | -1,
  angle: number,
  row: Point,
  lead: number,
): Point {
  const dir = { x: side * Math.cos(angle), y: Math.sin(angle) };
  const s = { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius };
  const straight =
    Math.abs(angle) < 1e-9 ? 0 : Math.min(lead, Math.max(0, side * (row.x - s.x) - 4));
  return { x: s.x + dir.x * straight, y: s.y + dir.y * straight };
}

/**
 * One radial line (L-16, 13.11.2026): out of the circle on its own radius at
 * `angle` - 0 towards the rows, positive downwards, mirrored for rows on the
 * left - a short straight piece along it, then a curve that runs level into
 * the row.
 */
export function radialPath(
  centre: Point,
  radius: number,
  side: 1 | -1,
  angle: number,
  row: Point,
  lead = 10,
  reachOut?: number,
): string {
  const dir = { x: side * Math.cos(angle), y: Math.sin(angle) };
  const s = { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius };
  const p = radialBend(centre, radius, side, angle, row, lead);
  const straight = Math.hypot(p.x - s.x, p.y - s.y);
  const span = Math.max(1, side * (row.x - p.x));
  const reach = Math.hypot(row.x - p.x, row.y - p.y);
  // Lines bundled on one exit share one handle (L-16, step (3) of the fallback).
  const out = reachOut ?? radialHandle(reach);
  const into = Math.min(80, Math.max(6, span * 0.45));
  const head = straight > 0 ? `M${f(s.x)},${f(s.y)} L${f(p.x)},${f(p.y)}` : `M${f(s.x)},${f(s.y)}`;
  return `${head} C${f(p.x + dir.x * out)},${f(p.y + dir.y * out)} ${f(row.x - side * into)},${f(row.y)} ${f(row.x)},${f(row.y)}`;
}

/** Whether two polylines cross - touching or running together does not count. */
export function crosses(a: readonly Point[], b: readonly Point[]): boolean {
  const turn = (p: Point, q: Point, r: Point) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  for (let i = 1; i < a.length; i++) {
    const p1 = a[i - 1];
    const p2 = a[i];
    for (let j = 1; j < b.length; j++) {
      const q1 = b[j - 1];
      const q2 = b[j];
      if (
        Math.max(p1.x, p2.x) < Math.min(q1.x, q2.x) ||
        Math.max(q1.x, q2.x) < Math.min(p1.x, p2.x)
      )
        continue;
      if (
        Math.max(p1.y, p2.y) < Math.min(q1.y, q2.y) ||
        Math.max(q1.y, q2.y) < Math.min(p1.y, p2.y)
      )
        continue;
      const d1 = turn(q1, q2, p1);
      const d2 = turn(q1, q2, p2);
      const d3 = turn(p1, p2, q1);
      const d4 = turn(p1, p2, q2);
      if (
        ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
        ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6))
      )
        return true;
    }
  }
  return false;
}

export interface RadialFan {
  centre: Point;
  radius: number;
  /** 1: rows to the right of the node, -1: to the left (AN-3). */
  side: 1 | -1;
  rows: readonly RadialRow[];
  /** Other nodes, `r` already holding the clearance (radius + 14 px). */
  obstacles: readonly Obstacle[];
  /** Node labels the lines must not run through. */
  boxes?: readonly Box[];
  /** Where no line may go (the strip the other fan starts in, PV-7). */
  noGo?: (x: number, y: number) => boolean;
  /** Lines already drawn by the other fan; none may be crossed. */
  others?: readonly string[];
  lead?: number;
  /**
   * Draw radially even where the checks fail - while rows glide, after the
   * fan was found clear at rest, so a line does not flip between two looks
   * mid-move (L-16).
   */
  force?: boolean;
  /** With `force`: the step found at rest, drawn again (L-16, 09.12.2026). */
  tier?: number;
}

/** The steps of the fallback (L-16, 09.12.2026): plain, three gaps, bundled. */
const GAPS_PX = [3, 2, 1.6];
const BUNDLE_TIER = GAPS_PX.length + 1;

/**
 * A whole fan of radial lines (L-16): each line leaves on its own radius
 * towards its row, at most 80 degrees from the horizontal. A line that would
 * come near another node or run through a label turns towards the rows, step
 * by step, until it is clear; the lines then keep the order of their rows -
 * a turned line takes along every line between it and the horizontal - so
 * none crosses another. Returns one path per row key (L-23: with no free
 * step the one with the fewest crossings).
 */
export function radialFan(fan: RadialFan): Map<string, string> | undefined {
  return radialFanTier(fan)?.lines;
}

/**
 * The fan and the step of the fallback it took (L-16, 09.12.2026). Lines
 * turned to the same angle used to share one exit and "cross" there by
 * fractions of a pixel, and the whole fan fell back. In steps now (tiers),
 * each checked as before: tier 0 as it was; tiers 1-3 the order kept with a
 * small gap on the circle, rows moved towards the horizontal only, never past
 * it; tier 4 lines on one exit share one handle, the longest - they then run
 * nested where the check confirms it. A step is free with no line through a
 * node or a label, into the no-go area, across another line or the other
 * fan; with none free the one with the fewest crossings is drawn, said not
 * free (L-23, 10.12.2026). With `force` the given step is drawn unchecked.
 */
export function radialFanTier(
  fan: RadialFan,
): { lines: Map<string, string>; tier: number; free: boolean } | undefined {
  const { centre, radius, side, obstacles, boxes = [], noGo, others = [], lead = 10 } = fan;
  const limit = (MAX_EXIT_DEG * Math.PI) / 180;
  const rows = [...fan.rows].sort((a, b) => a.y - b.y);
  const hits = (pts: readonly Point[]) =>
    pts.some(
      (pt) =>
        obstacles.some((o) => Math.hypot(pt.x - o.x, pt.y - o.y) < o.r) ||
        boxes.some(
          (b) =>
            pt.x > b.left - BOX_MARGIN &&
            pt.x < b.right + BOX_MARGIN &&
            pt.y > b.top - BOX_MARGIN &&
            pt.y < b.bottom + BOX_MARGIN,
        ) ||
        (noGo?.(pt.x, pt.y) ?? false),
    );
  const blocked = (d: string) => hits(samplePath(d));
  const path = (row: RadialRow, angle: number, out?: number) =>
    radialPath(centre, radius, side, angle, row, lead, out);
  const turned = rows.map((row) => {
    const own = Math.max(
      -limit,
      Math.min(limit, Math.atan2(row.y - centre.y, Math.max(1, side * (row.x - centre.x)))),
    );
    for (let i = 0; i <= TURN_STEPS; i++) {
      const angle = own * (1 - i / TURN_STEPS);
      if (!blocked(path(row, angle))) return angle;
    }
    return 0;
  });
  // Keep the order: below the node from the bottom up, above it from the top
  // down - with a gap on the circle where one is asked for.
  // A gap only ever moves a row towards the horizontal and never past it, so
  // a row keeps its side and the order holds (review 09.12.2026).
  const ordered = (gap: number) => {
    const a = [...turned];
    for (let i = a.length - 2; i >= 0; i--) {
      if (a[i] > 0)
        a[i] = Math.max(gap > 0 ? 0 : Number.NEGATIVE_INFINITY, Math.min(a[i], a[i + 1] - gap));
    }
    for (let i = 1; i < a.length; i++) {
      if (a[i] < 0)
        a[i] = Math.min(gap > 0 ? 0 : Number.POSITIVE_INFINITY, Math.max(a[i], a[i - 1] + gap));
    }
    return a;
  };
  // Rows whose exits lie within half a pixel share one: they get the longest
  // handle among them (tier 4); a row alone keeps its own.
  const bundled = new Map<number, number>();
  {
    const a = ordered(0);
    const near = 0.5 / radius;
    let from = 0;
    for (let i = 1; i <= a.length; i++) {
      if (i < a.length && Math.abs(a[i] - a[i - 1]) < near) continue;
      if (i - from >= 2) {
        const reach = (k: number) => {
          const p = radialBend(centre, radius, side, a[k], rows[k], lead);
          return radialHandle(Math.hypot(rows[k].x - p.x, rows[k].y - p.y));
        };
        const longest = Math.max(...Array.from({ length: i - from }, (_, k) => reach(from + k)));
        for (let k = from; k < i; k++) bundled.set(k, longest);
      }
      from = i;
    }
  }
  const build = (tier: number): string[] => {
    if (tier >= 1 && tier <= GAPS_PX.length) {
      const a = ordered(GAPS_PX[tier - 1] / radius);
      return rows.map((row, i) => path(row, a[i]));
    }
    const a = ordered(0);
    if (tier !== BUNDLE_TIER) return rows.map((row, i) => path(row, a[i]));
    return rows.map((row, i) => path(row, a[i], bundled.get(i)));
  };
  const lines = (paths: string[]) => new Map(rows.map((row, i) => [row.key, paths[i]]));
  if (fan.force) {
    const tier = fan.tier ?? 0;
    return { lines: lines(build(tier)), tier, free: true };
  }
  const theirs = others.map((d) => {
    const pts = samplePath(d);
    return { pts, box: boundsOf(pts) };
  });
  // What goes wrong with a step: crossings first - across each other or the
  // other fan - then lines over a node, a label or into the no-go area. Only
  // counted as far as it can still beat the best step so far.
  const faults = (paths: string[], best?: { crossings: number; hits: number }) => {
    const sampled = paths.map((d) => samplePath(d));
    const hitCount = sampled.filter(hits).length;
    if (best && best.crossings === 0 && hitCount >= best.hits)
      return { crossings: Number.POSITIVE_INFINITY, hits: hitCount };
    const cap = best ? best.crossings : Number.POSITIVE_INFINITY;
    let crossings = 0;
    for (let i = 0; i < sampled.length && crossings <= cap; i++) {
      // The exits keep the order of the rows: two lines can only cross
      // where neighbours do.
      if (i + 1 < sampled.length && crosses(sampled[i], sampled[i + 1])) crossings++;
      const box = boundsOf(sampled[i]);
      for (const t of theirs) if (overlap(box, t.box) && crosses(sampled[i], t.pts)) crossings++;
    }
    return { crossings, hits: hitCount };
  };
  // The first free step. None free: the step with the fewest crossings, then
  // the fewest hits, then the lower step - radial all the same; falling back
  // to one common point would only make it tighter (L-23, 10.12.2026).
  let best: { tier: number; paths: string[]; crossings: number; hits: number } | undefined;
  let last = "";
  for (let tier = 0; tier <= BUNDLE_TIER; tier++) {
    if (tier === BUNDLE_TIER && bundled.size === 0) break;
    const paths = build(tier);
    const key = paths.join("|");
    if (key === last) continue;
    last = key;
    const f = faults(paths, best);
    if (f.crossings === 0 && f.hits === 0) return { lines: lines(paths), tier, free: true };
    if (
      !best ||
      f.crossings < best.crossings ||
      (f.crossings === best.crossings && f.hits < best.hits)
    )
      best = { tier, paths, ...f };
  }
  return best && { lines: lines(best.paths), tier: best.tier, free: false };
}

/*
 * Lines from one point, as field lines (L-23, 10.12.2026): with
 * flow.radial false every line of a fan leaves one point while there is
 * room; the tighter it gets, the further the exits move apart, towards each
 * line's own direction. Where something is in the way the whole fan deforms
 * alike - first every line bends later, then the exits spread further.
 */

/** How a fan of field lines lies: the spread beyond what the room asks, and how late it bends. */
export interface FieldLay {
  /** Share of the spread left over by the room, 0 to 1, in tenths. */
  k: number;
  /** 0: bend as early as the common exit's line; 1: as late as it can. */
  late: number;
  /**
   * While a lay glides (L-23): the share and the common direction as drawn,
   * so rows coming or going move no exit at once.
   */
  share?: number;
  a0?: number;
}

export interface FieldFan {
  centre: Point;
  radius: number;
  /** 1: rows to the right of the node, -1: to the left (AN-3). */
  side: 1 | -1;
  rows: readonly RadialRow[];
  /** Other nodes, `r` already holding the clearance (radius + 14 px). */
  obstacles: readonly Obstacle[];
  /** Node labels the lines keep out of - the node's own included. */
  boxes?: readonly Box[];
  /** Where no line may go (the strip the consumers' lines start in). */
  noGo?: (x: number, y: number) => boolean;
  /** Lines already drawn by the other fan. */
  others?: readonly string[];
  lead?: number;
  /** Drawn as it is, without a search - while it glides (L-23). */
  lay?: FieldLay;
}

export interface FieldResult {
  lines: Map<string, string>;
  lay: FieldLay;
  /** How far the exits are apart: 0 one point, 1 each towards its row. */
  share: number;
  /** The common exit's direction the exits spread from. */
  a0: number;
  /** Crossings and hits of the lay found; 0 when a given lay was drawn unchecked. */
  crossings: number;
  hits: number;
}

/** Up to this reach over room all lines leave one point; from TIGHT on each its own way. */
const FIELD_LOOSE = 2;
const FIELD_TIGHT = 6;
/** Points per path piece while searching: enough to see a crossing, cheap enough per frame. */
const FIELD_STEPS = 12;

/**
 * How tight a fan is (L-23): the farthest row's height off the node's
 * middle over the room from the circle to the nearest row. `s0` is how far
 * apart the exits go for it: 0 up to 2, 1 from 6 on, linear between.
 */
export function fieldTightness(fan: Pick<FieldFan, "centre" | "radius" | "side" | "rows">): {
  e: number;
  s0: number;
} {
  const { centre, radius, side, rows } = fan;
  if (rows.length === 0) return { e: 0, s0: 0 };
  const rowX = side === 1 ? Math.min(...rows.map((r) => r.x)) : Math.max(...rows.map((r) => r.x));
  const room = Math.max(1, side * (rowX - centre.x) - radius);
  const reach = Math.max(...rows.map((r) => Math.abs(r.y - centre.y)));
  const e = reach / room;
  const s0 = Math.max(0, Math.min(1, (e - FIELD_LOOSE) / (FIELD_TIGHT - FIELD_LOOSE)));
  return { e, s0 };
}

/**
 * One field line (L-23): out of the circle at `angle` - 0 towards the rows,
 * positive downwards, mirrored for rows on the left - a short straight piece
 * along it, then the bend to the row's height and level into the row. With
 * `late` 0 exactly the common exit's line (`fanPath`); the larger `late`, the
 * further it holds its direction before it bends.
 */
export function fieldPath(
  centre: Point,
  radius: number,
  side: 1 | -1,
  angle: number,
  row: Point,
  lead = 10,
  late = 0,
): string {
  const dir =
    Math.abs(angle) < 1e-9 ? { x: side, y: 0 } : { x: side * Math.cos(angle), y: Math.sin(angle) };
  return bentPath(
    { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius },
    dir,
    row,
    lead,
    late,
  );
}

/** `fanPath` with the bend moved later by `late`. */
function bentPath(origin: Point, dir: Point, row: Point, lead: number, late: number): string {
  if (late === 0) return fanPath(origin, dir, row, lead);
  const straight = dir.y === 0 ? 0 : lead;
  const p = { x: origin.x + dir.x * straight, y: origin.y + dir.y * straight };
  const side = row.x < p.x ? -1 : 1;
  const span = Math.abs(row.x - p.x);
  const knee0 = Math.min(160, Math.max(40, span * 0.6));
  const knee = knee0 + (Math.max(knee0, span) - knee0) * late;
  const kx = p.x + side * Math.min(knee, span);
  const out = knee * (0.5 + 0.4 * late);
  const into = knee * (0.5 - 0.4 * late);
  const head =
    straight > 0
      ? `M${f(origin.x)},${f(origin.y)} L${f(p.x)},${f(p.y)}`
      : `M${f(origin.x)},${f(origin.y)}`;
  return `${head} C${f(p.x + Math.abs(dir.x) * side * out)},${f(p.y + dir.y * out)} ${f(kx - side * into)},${f(row.y)} ${f(kx)},${f(row.y)} L${f(row.x)},${f(row.y)}`;
}

/**
 * A fan of field lines (L-23). The exits lie at c + s·(βᵢ − c) with
 * c = α₀·(1 − s): α₀ the common exit of old, βᵢ each line's own direction
 * (towards its row, at most 80 degrees, turned towards level just as far as
 * it must to clear nodes, labels and the no-go area on its own, in the order
 * of the rows), s the share. The room gives s₀; with something in the way
 * the whole fan bends later in tenths, then spreads further in tenths of what
 * is left, each with every bend - the first lay with no crossing and no hit.
 * None free: the fewest crossings, then the fewest hits, then the smallest
 * change. With `lay` given that lay is drawn unchecked.
 */
export function fieldFan(fan: FieldFan): FieldResult {
  const { centre, radius, side, obstacles, boxes = [], noGo, others = [], lead = 10 } = fan;
  const rows = [...fan.rows].sort((a, b) => a.y - b.y);
  const { s0 } = fieldTightness(fan);
  const rowX =
    rows.length === 0
      ? undefined
      : side === 1
        ? Math.min(...rows.map((r) => r.x))
        : Math.max(...rows.map((r) => r.x));
  const dir0 = exitDirection(
    centre,
    rows.map((r) => r.y),
    side,
    rowX,
  );
  const at0 = { x: centre.x + dir0.x * radius, y: centre.y + dir0.y * radius };
  const natural = Math.atan2(dir0.y, side * dir0.x);
  const hit = (pt: Point) =>
    obstacles.some((o) => Math.hypot(pt.x - o.x, pt.y - o.y) < o.r) ||
    boxes.some(
      (b) =>
        pt.x > b.left - BOX_MARGIN &&
        pt.x < b.right + BOX_MARGIN &&
        pt.y > b.top - BOX_MARGIN &&
        pt.y < b.bottom + BOX_MARGIN,
    ) ||
    (noGo?.(pt.x, pt.y) ?? false);
  const limit = (MAX_EXIT_DEG * Math.PI) / 180;
  // Each line's own direction, turned on its own until it is clear - only
  // worked out once a lay spreads the exits at all.
  let ownCache: number[] | undefined;
  const own = (): number[] => {
    if (ownCache) return ownCache;
    const a = rows.map((row) => {
      const toward = Math.max(
        -limit,
        Math.min(limit, Math.atan2(row.y - centre.y, Math.max(1, side * (row.x - centre.x)))),
      );
      for (let i = 0; i <= TURN_STEPS; i++) {
        const angle = toward * (1 - i / TURN_STEPS);
        const d = fieldPath(centre, radius, side, angle, row, lead, 0);
        if (!samplePath(d, FIELD_STEPS).some(hit)) return angle;
      }
      return 0;
    });
    // The order of the rows, as for radial lines (L-16): a turned line takes
    // along every line between it and the horizontal, never past it.
    for (let i = a.length - 2; i >= 0; i--) if (a[i] > 0) a[i] = Math.min(a[i], a[i + 1]);
    for (let i = 1; i < a.length; i++) if (a[i] < 0) a[i] = Math.max(a[i], a[i - 1]);
    ownCache = a;
    return a;
  };
  const shareOf = (lay: FieldLay) => lay.share ?? s0 + lay.k * (1 - s0);
  const build = (lay: FieldLay): string[] => {
    const share = shareOf(lay);
    const a0 = lay.a0 ?? natural;
    if (share === 0) {
      // All from one point: the common exit of old, or the one a glide holds.
      if (lay.a0 === undefined) return rows.map((row) => bentPath(at0, dir0, row, lead, lay.late));
      return rows.map((row) => fieldPath(centre, radius, side, a0, row, lead, lay.late));
    }
    const c = a0 * (1 - share);
    const betas = own();
    return rows.map((row, i) =>
      fieldPath(centre, radius, side, c + share * (betas[i] - c), row, lead, lay.late),
    );
  };
  const result = (lay: FieldLay, paths: string[], crossings: number, hits: number) => ({
    lines: new Map(rows.map((row, i) => [row.key, paths[i]])),
    lay,
    share: shareOf(lay),
    a0: lay.a0 ?? natural,
    crossings,
    hits,
  });
  if (fan.lay) return result(fan.lay, build(fan.lay), 0, 0);
  const theirs = others.map((d) => {
    const pts = samplePath(d, FIELD_STEPS);
    return { pts, box: boundsOf(pts) };
  });
  let best: { lay: FieldLay; paths: string[]; crossings: number; hits: number } | undefined;
  for (let si = 0; si <= 10; si++) {
    // Fully apart already: only the bend is left to change.
    if (s0 >= 1 && si > 0) break;
    for (let li = 0; li <= 10; li++) {
      const lay = { k: si / 10, late: li / 10 };
      const paths = build(lay);
      const sampled = paths.map((d) => samplePath(d, FIELD_STEPS));
      const hits = sampled.filter((pts) => pts.some(hit)).length;
      // Only a lay that can still beat the best is counted through.
      if (best && best.crossings === 0 && hits >= best.hits) continue;
      const cap = best ? best.crossings : Number.POSITIVE_INFINITY;
      let crossings = 0;
      count: for (let i = 0; i < sampled.length; i++) {
        // The exits keep the order of the rows and every line has the same
        // shape: two lines can only cross where neighbours do.
        if (i + 1 < sampled.length && crosses(sampled[i], sampled[i + 1]) && ++crossings > cap)
          break;
        const box = boundsOf(sampled[i]);
        for (const t of theirs) {
          if (!overlap(box, t.box)) continue;
          if (crosses(sampled[i], t.pts) && ++crossings > cap) break count;
        }
      }
      if (crossings === 0 && hits === 0) return result(lay, paths, 0, 0);
      if (!best || crossings < best.crossings || (crossings === best.crossings && hits < best.hits))
        best = { lay, paths, crossings, hits };
    }
  }
  if (!best) return result({ k: 0, late: 0 }, build({ k: 0, late: 0 }), 0, 0);
  return result(best.lay, best.paths, best.crossings, best.hits);
}

/** The box around a polyline. */
function boundsOf(pts: readonly Point[]): { l: number; t: number; r: number; b: number } {
  let l = Number.POSITIVE_INFINITY;
  let t = Number.POSITIVE_INFINITY;
  let r = Number.NEGATIVE_INFINITY;
  let b = Number.NEGATIVE_INFINITY;
  for (const p of pts) {
    if (p.x < l) l = p.x;
    if (p.x > r) r = p.x;
    if (p.y < t) t = p.y;
    if (p.y > b) b = p.y;
  }
  return { l, t, r, b };
}

function overlap(
  a: { l: number; t: number; r: number; b: number },
  b: { l: number; t: number; r: number; b: number },
): boolean {
  return a.l <= b.r && b.l <= a.r && a.t <= b.b && b.t <= a.b;
}
