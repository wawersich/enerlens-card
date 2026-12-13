/**
 * A long period from its days (REQ EM-18, EM-19): the sum of cached days and
 * live parts must be exactly what one computation over the whole period
 * gives. Random invented rows with gaps, outages over midnight, outages of
 * several days, PV without rows at night, late sensors, clock changes and a
 * zone off the full hour (N-9: no real data).
 */
import { describe, expect, it } from "vitest";
import { type EnergyResult, type StatRow, bucketStart, integrateEnergy } from "../src/energy";
import {
  type Part,
  type SpanQuery,
  balanceDay,
  cacheDays,
  combine,
  dayEdge,
  entityDays,
  livePart,
} from "../src/energy-days";

const H = 3_600_000;
const DAY = 24 * H;
const M5 = 300_000;
const iso = (s: string) => Date.parse(s);

/** A small deterministic generator (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface World {
  q: SpanQuery;
  consumers: string[];
  since: Record<string, number>;
  hourly: Record<string, StatRow[]>;
  fiveMin: Record<string, StatRow[]>;
}

/**
 * Rows from `start` to `now`: sun by day (no PV rows at night for the
 * balcony), a house, a grid that balances, a battery; holes at random, an
 * outage of everything over a midnight, a PV source dead for three days, a
 * consumer starting late, a main sensor starting late when asked.
 */
function world(
  seed: number,
  start: number,
  now: number,
  tz: string,
  opts: { lateMain?: number; derivedHouse?: boolean } = {},
): World {
  const rnd = random(seed);
  const hourly: Record<string, StatRow[]> = {};
  const fiveMin: Record<string, StatRow[]> = {};
  const ids = ["roof", "balcony", "imp", "exp", "dis", "chg", "house", "heat", "car"];
  for (const id of ids) {
    hourly[id] = [];
    fiveMin[id] = [];
  }
  const outageFrom = start + 20 * DAY - 3 * H;
  const outageTo = start + 21 * DAY + 5 * H;
  const deadFrom = start + 33 * DAY + 10 * H;
  const deadTo = start + 36 * DAY + 14 * H;
  const carFrom = start + 15 * DAY + 7 * H;
  const lastHour = Math.floor(now / H) * H;
  const push = (id: string, t: number, w: number, step: number) => {
    if (t >= outageFrom && t < outageTo) return;
    if (opts.lateMain !== undefined && id === "imp" && t < opts.lateMain) return;
    if (id === "car" && t < carFrom) return;
    if (id === "balcony" && t >= deadFrom && t < deadTo) return;
    if (rnd() < 0.03) return; // a hole
    (step === H ? hourly : fiveMin)[id].push({ start: t, mean: w });
  };
  for (let t = start - 2 * DAY; t + H <= lastHour; t += H) {
    const hour = new Date(t).getUTCHours();
    const sun = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI)) * 3000 * (0.5 + rnd());
    const balcony = sun > 50 ? sun / 6 : 0;
    const house = 300 + rnd() * 900;
    const heat = rnd() < 0.3 ? 2000 * rnd() : 0;
    const charge = Math.min(Math.max(sun + balcony - house, 0), 1500) * rnd();
    const discharge = sun < 100 ? Math.min(house, 800) * rnd() : 0;
    const net = house + charge - sun - balcony - discharge;
    push("roof", t, sun, H);
    if (balcony > 0) push("balcony", t, balcony, H);
    push("imp", t, Math.max(net, 0), H);
    push("exp", t, Math.max(-net, 0), H);
    push("dis", t, discharge, H);
    push("chg", t, charge, H);
    push("house", t, house, H);
    push("heat", t, heat, H);
    push("car", t, rnd() < 0.2 ? 7000 : 0, H);
  }
  // The running hour from five-minute rows.
  for (let t = lastHour; t + M5 <= now; t += M5) {
    for (const id of ids) push(id, t, 500 + rnd() * 100, M5);
  }
  const roles = {
    solar: "#pv-sum",
    import: "imp",
    export: "exp",
    discharge: "dis",
    charge: "chg",
    ...(opts.derivedHouse ? {} : { house: "house" }),
  };
  // Statistics start of every sensor for the whole span: older ones begin
  // long before; the late ones where their first row is.
  const since: Record<string, number> = {};
  for (const id of ids) {
    const first = Math.min(...hourly[id].map((r) => r.start));
    since[id] = first <= start - 2 * DAY + 2 * H ? start - 40 * DAY : first;
  }
  if (opts.lateMain !== undefined) since.imp = opts.lateMain;
  since.car = carFrom;
  const dataEnd = Math.max(
    ...Object.values(fiveMin).flatMap((r) => r.map((x) => x.start + M5)),
    ...Object.values(hourly).flatMap((r) => r.map((x) => x.start + H)),
  );
  const hourlyEnd = Math.max(...Object.values(hourly).flatMap((r) => r.map((x) => x.start + H)));
  return {
    q: {
      roles,
      hourly,
      fiveMin,
      pvZeroBelowW: 10,
      tz,
      since,
      solarSources: ["roof", "balcony"],
      houseExcluded: ["balcony"],
      batteryTask: "zero_grid",
      neighbourTo: now,
      dataEnd,
      hourlyEnd,
    },
    consumers: ["heat", "car"],
    since,
    hourly,
    fiveMin,
  };
}

/**
 * The period composed as the card will: cache days wholly inside the span
 * and old enough (their day after written), the rest live.
 */
function composed(
  w: World,
  from: number,
  now: number,
  tz: string,
  tamper?: (q: SpanQuery, i: number) => SpanQuery,
): EnergyResult {
  const bucketOf = (t: number) => monthOf(t, tz);
  const days = cacheDays(from, now, tz).filter((d) => d.end + DAY <= (w.q.hourlyEnd ?? 0));
  const parts: Part[] = [];
  const first = days[0]?.start ?? now;
  if (from < first) parts.push(livePart(w.q, from, first, w.consumers, bucketOf));
  days.forEach((d, i) => {
    const q = tamper ? tamper(w.q, i) : w.q;
    const balance = balanceDay(q, d);
    parts.push({ ...balance, consumers: entityDays(q, d, w.consumers), dataEnd: d.end });
  });
  const last = days.at(-1)?.end;
  if (last !== undefined && last < now) parts.push(livePart(w.q, last, now, w.consumers, bucketOf));
  lastDays = days.length;
  return combine(parts, from, w.since, bucketOf);
}

/** How many cache days the last composition used - the test must not pass on live parts alone. */
let lastDays = 0;

const months = new Map<string, number>();

/** Local midnight of the first of the month `t` lies in (memoised per hour). */
function monthOf(t: number, tz: string): number {
  const key = `${tz}|${Math.floor(t / (H / 4))}`;
  let hit = months.get(key);
  if (hit === undefined) {
    hit = monthOfSlow(t, tz);
    months.set(key, hit);
  }
  return hit;
}

function monthOfSlow(t: number, tz: string): number {
  const day = bucketStart(t, "day", tz);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(day);
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  // Local midnight of the first: walk back day by day (few steps).
  let t0 = day;
  for (;;) {
    const prev = bucketStart(t0 - H, "day", tz);
    const p = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
    }).formatToParts(prev);
    if (
      Number(p.find((x) => x.type === "year")?.value) !== y ||
      Number(p.find((x) => x.type === "month")?.value) !== m
    )
      break;
    t0 = prev;
  }
  return t0;
}

function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
}

function expectSame(got: EnergyResult, want: EnergyResult) {
  expect(got.from).toBe(want.from);
  expect(got.to).toBe(want.to);
  expect(got.lateStart).toBe(want.lateStart);
  for (const role of Object.keys(want.main) as (keyof typeof want.main)[]) {
    const a = got.main[role];
    const b = want.main[role];
    if (b === null) {
      expect(a ?? null, role).toBeNull();
      continue;
    }
    expect(a, role).toBeTruthy();
    expect(close(a?.wh ?? Number.NaN, b.wh), `${role} wh ${a?.wh} vs ${b.wh}`).toBe(true);
    expect(
      close(a?.filledShare ?? Number.NaN, b.filledShare),
      `${role} filled ${a?.filledShare} vs ${b.filledShare}`,
    ).toBe(true);
  }
  for (const [id, b] of Object.entries({ ...want.consumers, ...(want.sources ?? {}) })) {
    const a = got.consumers[id] ?? got.sources?.[id] ?? null;
    if (b === null) {
      expect(a, id).toBeNull();
      continue;
    }
    expect(close(a?.wh ?? Number.NaN, b.wh), `${id} wh ${a?.wh} vs ${b.wh}`).toBe(true);
    expect(close(a?.filledShare ?? Number.NaN, b.filledShare), `${id} filled`).toBe(true);
    expect(a?.since, `${id} since`).toBe(b.since);
  }
  for (const [id, b] of Object.entries(want.flows)) {
    expect(close((got.flows as Record<string, number>)[id] ?? 0, b as number), `flow ${id}`).toBe(
      true,
    );
  }
  for (const [role, bars] of Object.entries(want.bars ?? {})) {
    const mine = got.bars?.[role as keyof typeof got.bars] ?? [];
    expect(
      mine.map((b) => b.start),
      `${role} bar starts`,
    ).toEqual(bars.map((b) => b.start));
    bars.forEach((b, i) => {
      expect(close(mine[i].wh, b.wh), `${role} bar ${i}`).toBe(true);
      expect(close(mine[i].filledShare, b.filledShare), `${role} bar ${i} filled`).toBe(true);
    });
  }
  for (const [id, bars] of Object.entries(want.entityBars ?? {})) {
    const mine = got.entityBars?.[id] ?? [];
    expect(
      mine.map((b) => b.start),
      `${id} bar starts`,
    ).toEqual(bars.map((b) => b.start));
    bars.forEach((b, i) => expect(close(mine[i].wh, b.wh), `${id} bar ${i}`).toBe(true));
  }
}

function onePiece(w: World, from: number, now: number, tz: string): EnergyResult {
  return integrateEnergy({
    ...w.q,
    from,
    to: now,
    consumers: w.consumers,
    bucketOf: (t) => monthOf(t, tz),
  });
}

describe("cache days (EM-19)", () => {
  it("begin at local midnight on the hourly grid, 23 and 25 hours when the clocks change", () => {
    const days = cacheDays(
      iso("2026-03-27T23:00:00Z"),
      iso("2026-03-31T00:00:00Z"),
      "Europe/Berlin",
    );
    expect(days.map((d) => d.name)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
    expect(days.map((d) => (d.end - d.start) / H)).toEqual([24, 23, 24]);
    const fall = cacheDays(
      iso("2026-10-24T22:00:00Z"),
      iso("2026-10-26T23:00:00Z"),
      "Europe/Berlin",
    );
    expect(fall.map((d) => (d.end - d.start) / H)).toEqual([25, 24]);
  });

  it("move to the next full hour in zones off the full hour", () => {
    const midnight = iso("2026-10-18T18:30:00Z"); // 19 October, 00:00 in Kolkata
    expect(dayEdge(midnight)).toBe(iso("2026-10-18T19:00:00Z"));
    const days = cacheDays(midnight, midnight + 3 * DAY, "Asia/Kolkata");
    expect(days[0].start).toBe(iso("2026-10-18T19:00:00Z"));
    expect(days[0].name).toBe("2026-10-19");
  });
});

describe(
  "a long period from its days equals one piece (EM-18, mandatory)",
  { timeout: 180_000 },
  () => {
    const cases: {
      name: string;
      tz: string;
      from: string;
      now: string;
      seed: number;
      late?: string;
      derived?: boolean;
    }[] = [
      {
        name: "Berlin over the autumn clock change",
        tz: "Europe/Berlin",
        from: "2026-09-30T22:00:00Z",
        now: "2026-11-20T10:37:00Z",
        seed: 1,
      },
      {
        name: "Berlin over the spring clock change",
        tz: "Europe/Berlin",
        from: "2026-02-28T23:00:00Z",
        now: "2026-04-18T23:52:00Z",
        seed: 2,
      },
      {
        name: "Kolkata, half-hour zone",
        tz: "Asia/Kolkata",
        from: "2026-08-31T18:30:00Z",
        now: "2026-10-21T05:12:00Z",
        seed: 3,
      },
      {
        name: "New York, a derived house",
        tz: "America/New_York",
        from: "2026-10-01T04:00:00Z",
        now: "2026-11-25T15:05:00Z",
        seed: 4,
        derived: true,
      },
      {
        name: "a main sensor starting late",
        tz: "Europe/Berlin",
        from: "2026-09-30T22:00:00Z",
        now: "2026-11-20T10:37:00Z",
        seed: 5,
        late: "2026-10-12T09:00:00Z",
      },
      {
        name: "rolling start on the full hour",
        tz: "Europe/Berlin",
        from: "2026-10-03T14:00:00Z",
        now: "2026-11-20T00:03:00Z",
        seed: 6,
      },
    ];
    for (const c of cases) {
      it(c.name, () => {
        const from = iso(c.from);
        const now = iso(c.now);
        const late = c.late ? iso(c.late) : undefined;
        const w = world(c.seed, from, now, c.tz, { lateMain: late, derivedHouse: c.derived });
        let start = from;
        if (late !== undefined && late > from) {
          // The late-start day and anything before the youngest main sensor are
          // left to the live part and to EM-9: compose from the late start on.
          start = late;
        }
        const want = onePiece(w, from, now, c.tz);
        const got = composed(w, start, now, c.tz);
        expect(lastDays).toBeGreaterThan(30);
        if (late !== undefined) {
          // One piece reports the late start; the composition began there.
          expect(want.from).toBe(late);
          expectSame({ ...got, lateStart: true }, want);
        } else {
          expectSame(got, want);
        }
      });
    }
  },
);

describe("the mandatory test can fail", { timeout: 180_000 }, () => {
  it("tells days computed from their own rows alone from one piece", () => {
    const tz = "Europe/Berlin";
    const from = iso("2026-09-30T22:00:00Z");
    const now = iso("2026-11-20T10:37:00Z");
    const w = world(1, from, now, tz);
    const want = onePiece(w, from, now, tz);
    // Each day with its own data end and no day after - as a cache that
    // computed each day on its own would.
    const got = composed(w, from, now, tz, (q) => ({
      ...q,
      neighbourTo: undefined,
      dataEnd: undefined,
      hourlyEnd: undefined,
      since: undefined,
    }));
    const roles = ["house", "import", "export", "solar", "charge", "discharge"] as const;
    const differs = roles.some(
      (r) =>
        !close(got.main[r]?.filledShare ?? 0, want.main[r]?.filledShare ?? 0) ||
        !close(got.main[r]?.wh ?? 0, want.main[r]?.wh ?? 0),
    );
    expect(differs).toBe(true);
  });
});
