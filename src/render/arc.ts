/**
 * The arched list (REQ LZ-17): all rows of a list - PV rows and consumers -
 * stand on one arc around the middle of the list ("G", 21./22./26.11.2026);
 * the row nearest the middle stays out, the others move in towards the
 * drawing the further they are from it, into the room the fan lines run in.
 * `arcGeometry`/`arcShift` are the circle itself; `listArc`/`listShift` lay
 * it over a list.
 *
 * Pure geometry in the card's CSS pixels, apart from the DOM so it can be
 * tested; the card measures the layout without the arc and writes the shift.
 */

export interface ArcBlock {
  /** 1: rows right of the node, -1: left of it (AN-3). */
  side: 1 | -1;
  /** Centre height of the node. */
  nodeY: number;
  /** The node's edge towards the rows - for PV rows the neighbour's too. */
  nodeEdge: number;
  /** Where the rows begin on the node's side, without the arc. */
  rowsEdge: number;
  /** Centre heights of the rows. */
  rows: readonly number[];
  /** The tightest circle allowed, grown with the card (K-12). */
  minRadius: number;
}

/**
 * The arc: the farthest any row moves in, the radius of its circle, and -
 * for one arc over a whole list (LZ-17 "G") - the height it is centred on.
 */
export interface Arc {
  M: number;
  R: number;
  cy?: number;
  /**
   * What the row nearest the middle would move in, taken off every row so it
   * stays out (LZ-17, 26.11.2026) - part of the arc, so it glides with it
   * when rows come or go instead of stepping in one frame.
   */
  lift?: number;
}

/** A block of one list as the shared arc sees it (LZ-17 "G"). */
export interface ListBlock {
  /** Centre heights of the block's visible rows, at rest. */
  rows: readonly number[];
  /** The room the block's rows may move into, without the arc. */
  free: number;
}

/**
 * One arc over all rows of a list - PV rows and consumers alike (LZ-17 "G",
 * Markus 21./22.11.2026): centred halfway between the outermost row centres,
 * at most half the smaller free room of the blocks, the circle as wide as the
 * farthest row needs. A block without room keeps the whole list straight;
 * one row in all has no arc. Blocks without rows do not count.
 */
export function listArc(blocks: readonly ListBlock[], minRadius: number): Arc {
  const used = blocks.filter((b) => b.rows.length > 0);
  const rows = used.flatMap((b) => b.rows);
  if (rows.length === 0) return { M: 0, R: minRadius, cy: 0 };
  const cy = (Math.min(...rows) + Math.max(...rows)) / 2;
  const free = Math.min(...used.map((b) => b.free));
  const arc = arcGeometry({ side: 1, nodeY: cy, nodeEdge: 0, rowsEdge: free, rows, minRadius });
  const lift = arc.M > 0 ? Math.min(...rows.map((r) => arcShift(r - cy, arc))) : 0;
  return { ...arc, cy, lift };
}

/**
 * How far a row at height `y` moves in on a list's arc: by how much more it
 * would than the row nearest the middle, which stays out (LZ-17, 26.11.2026) -
 * so a few rows far apart, or a middle in a gap, never move the whole list in.
 */
export function listShift(y: number, arc: Arc): number {
  if (arc.M <= 0) return 0;
  return Math.max(0, arcShift(y - (arc.cy ?? 0), arc) - (arc.lift ?? 0));
}

/**
 * The arc for a block: at most half the free room, reached by the outermost
 * row unless the circle would be tighter than allowed - so long lists bend
 * gently and short ones close to the node hardly at all, never with a kink.
 * One row, or no room: no arc.
 */
export function arcGeometry(block: ArcBlock): Arc {
  const free = block.side * (block.rowsEdge - block.nodeEdge);
  if (block.rows.length < 2 || !(free > 0)) return { M: 0, R: block.minRadius };
  const M = free / 2;
  const far = Math.max(...block.rows.map((y) => Math.abs(y - block.nodeY)));
  return { M, R: Math.max(block.minRadius, (far * far + M * M) / (2 * M)) };
}

/** How far a row `d` above or below the node's centre moves in. */
export function arcShift(d: number, arc: Arc): number {
  if (arc.M <= 0) return 0;
  const dd = Math.min(Math.abs(d), arc.R);
  return Math.min(arc.M, arc.R - Math.sqrt(arc.R * arc.R - dd * dd));
}

/** The glide's curve, cubic-bezier(0.4, 0, 0.2, 1) (L-8), at time `t` in 0..1. */
export function glideCurve(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const bez = (a: number, b: number, s: number) =>
    3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (bez(0.4, 0.2, mid) < t) lo = mid;
    else hi = mid;
  }
  return bez(0, 1, (lo + hi) / 2);
}

/** The arc on its way from one shape to the next, `t` from 0 to 1. */
export function arcEase(from: Arc, to: Arc, t: number): Arc {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const k = glideCurve(t);
  const eased: Arc = { M: from.M + (to.M - from.M) * k, R: from.R + (to.R - from.R) * k };
  // The middle and the lift glide with the arc, so no row jumps when one
  // comes or goes.
  for (const key of ["cy", "lift"] as const) {
    const a = from[key];
    const b = to[key];
    if (a !== undefined && b !== undefined) eased[key] = a + (b - a) * k;
    else if (b !== undefined) eased[key] = b;
  }
  return eased;
}
