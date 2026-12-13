// Seating people as electrons in the orbit language (docs/design/components/AtomicOrbitLanguage.md):
// evenly along an orbit (a circle or an ellipse), or in rows inside Middle Ground's bowl.
// When there's no room for everyone, the last seat is a "+N" electron standing in for the rest.

export interface Point {
  x: number;
  y: number;
}

export interface Seating {
  /** One seat per person shown, in the order given. */
  seats: Point[];
  /** How many people have no seat, shown as one "+N" electron. */
  overflow: number;
  /** Where the "+N" electron sits, when there is one. */
  extra: Point | null;
}

/** Electrons are drawn with an ink outline: seats keep this much clear between their edges. */
const GAP = 3;

/** Fits `count` people into `capacity` seats, the last one becoming "+N" when they don't fit. */
function fit(points: Point[], count: number): Seating {
  if (count <= points.length) return { seats: points.slice(0, count), overflow: 0, extra: null };
  const shown = points.length - 1;
  return { seats: points.slice(0, shown), overflow: count - shown, extra: points[shown] };
}

/**
 * Seats on an ellipse centred on `center`, spaced evenly by distance along it (so an
 * ellipse's flat sides aren't crowded), starting at `start` radians (0 is to the right,
 * angles turn clockwise as SVG's y points down) and going all the way round; or, given a
 * `sweep` under a full turn, only along that arc, leaving the rest of the orbit clear.
 */
export function seatsOnOrbit(
  center: Point,
  rx: number,
  ry: number,
  count: number,
  radius: number,
  start = Math.PI / 2,
  sweep = 2 * Math.PI,
): Seating {
  if (count === 0) return { seats: [], overflow: 0, extra: null };
  const STEPS = 720;
  const closed = sweep >= 2 * Math.PI;
  const at = (i: number) => {
    const a = start + (i / STEPS) * sweep;
    return { x: center.x + Math.cos(a) * rx, y: center.y + Math.sin(a) * ry };
  };
  const lengths = [0];
  for (let i = 1; i <= STEPS; i++) {
    const a = at(i - 1);
    const b = at(i);
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[STEPS];
  // Arc length overstates the straight-line gap a little: aim wider than the chord needs.
  // An open arc seats one more than its length holds, from end to end.
  const step = 2 * radius + GAP + 2;
  const capacity = Math.max(1, Math.floor(total / step) + (closed ? 0 : 1));
  const n = Math.min(count, capacity);
  const points: Point[] = [];
  // Round a closed orbit, evenly from the start. On an arc, as far apart as a closed orbit
  // would put them (closer once it fills), the group centred along the arc.
  const loop = (total * 2 * Math.PI) / sweep;
  const spacing = closed ? total / n : Math.min(loop / n, total / Math.max(1, n - 1));
  const offset = closed ? 0 : (total - (n - 1) * spacing) / 2;
  let i = 0;
  for (let k = 0; k < n; k++) {
    const target = offset + k * spacing;
    while (i < STEPS && lengths[i] < target) i++;
    points.push(at(i));
  }
  return fit(points, count);
}

/**
 * Seats in rows, each row centred on `centerX`: `rows` gives each row's y and how wide
 * it is, top first. Fills a row before starting the next.
 */
export function seatsInRows(
  centerX: number,
  rows: { y: number; width: number }[],
  count: number,
  radius: number,
): Seating {
  const step = 2 * radius + GAP;
  const points: Point[] = [];
  for (const row of rows) {
    const fits = Math.max(0, Math.floor((row.width - 2 * radius) / step) + 1);
    const n = Math.min(fits, count - points.length);
    if (n <= 0) break;
    const span = (n - 1) * step;
    for (let k = 0; k < n; k++) points.push({ x: centerX - span / 2 + k * step, y: row.y });
  }
  return fit(points, count);
}

/**
 * The rows inside a bowl (a half-disc hanging from its rim, centred on `bowl`) that keep
 * every electron wholly inside it: below the rim and clear of the curve, for seatsInRows.
 */
export function bowlRows(
  bowl: Point & { radius: number },
  radius: number,
  /** How far below the rim the first row sits, at least clear of it. */
  from = radius + GAP,
): { y: number; width: number }[] {
  const reach = bowl.radius - radius - GAP;
  const rows: { y: number; width: number }[] = [];
  for (let depth = Math.max(from, radius + GAP); depth < reach; depth += 2 * radius + GAP) {
    const half = Math.sqrt(reach ** 2 - depth ** 2);
    rows.push({ y: bowl.y + depth, width: 2 * half + 2 * radius });
  }
  return rows;
}

/**
 * Middle Ground's bowl seating: rows from about 40% down the bowl, or from just under the rim
 * when they don't all fit there; every electron wholly inside it.
 */
export function seatsInBowl(
  bowl: Point & { radius: number },
  count: number,
  radius: number,
): Seating {
  const low = seatsInRows(bowl.x, bowlRows(bowl, radius, bowl.radius * 0.4), count, radius);
  return low.extra ? seatsInRows(bowl.x, bowlRows(bowl, radius), count, radius) : low;
}

/** Where SHAPES.bowl (a half-disc of radius 48 hanging from (0, -12)) sits for a bowl. */
export function bowlTransform(bowl: Point & { radius: number }): string {
  const scale = bowl.radius / 48;
  return `translate(${bowl.x} ${bowl.y + 12 * scale}) scale(${scale})`;
}

/** The direction (radians) from a cluster's centre to a seat: the free side for its marks. */
export function awayFrom(center: Point, seat: Point): number {
  return Math.atan2(seat.y - center.y, seat.x - center.x);
}
