// The Floor's atom: the face sits inside the kidney, clear of its edge (the Calm Centre Rule),
// the queue's electrons, numbers and you star sit on the face, and the kidney's fill never
// matches the Prompt's amoeba above it (the Varying Fill Rule).
import { describe, expect, it } from "vite-plus/test";
import {
  FLOOR_ATOM,
  FLOOR_KIDNEY,
  floorFill,
  KIDNEY_RIM,
  NUCLEUS_YOU,
  QUEUE_HAND,
  QUEUE_SEATS,
  QUEUE_YOU,
  queueSeats,
} from "./floorAtom";
import { promptFill } from "./promptAmoeba";

/** The kidney's outline as points in the drawing's px, through its transform. */
function kidneyOutline(): { x: number; y: number }[] {
  const numbers = FLOOR_KIDNEY.d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  const [sx, sy, tx, ty] = FLOOR_KIDNEY.transform.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  const pairs: [number, number][] = [];
  for (let i = 0; i < numbers.length; i += 2) pairs.push([numbers[i]!, numbers[i + 1]!]);
  const points: { x: number; y: number }[] = [];
  let [p0] = pairs;
  for (let i = 1; i + 2 < pairs.length + 1; i += 3) {
    const [p1, p2, p3] = [pairs[i]!, pairs[i + 1]!, pairs[i + 2]!];
    for (let step = 0; step < 40; step++) {
      const t = step / 40;
      const u = 1 - t;
      const x = u ** 3 * p0![0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0];
      const y = u ** 3 * p0![1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1];
      points.push({ x: (x + tx!) * sx!, y: (y + ty!) * sy! });
    }
    p0 = p3;
  }
  return points;
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const centre = { x: FLOOR_ATOM.cx, y: FLOOR_ATOM.cy };

/** The timer's ink keyline: its outer edge. */
const TIMER_EDGE = FLOOR_ATOM.timer + 4;

/** The gap between a circle and a queue's hand diamond, by sampling the diamond's outline. */
function gapToDiamond(
  circle: { x: number; y: number },
  r: number,
  hand: { x: number; y: number },
): number {
  const corners = [
    [0, -QUEUE_HAND.ry],
    [QUEUE_HAND.rx, 0],
    [0, QUEUE_HAND.ry],
    [-QUEUE_HAND.rx, 0],
  ] as const;
  let gap = Infinity;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % 4]!;
    for (let t = 0; t <= 1; t += 0.05) {
      const p = { x: hand.x + ax + (bx - ax) * t, y: hand.y + ay + (by - ay) * t };
      gap = Math.min(gap, distance(p, circle) - r);
    }
  });
  return gap;
}

const hands = Array.from({ length: 6 }, (_, i) => ({
  personId: `p${i + 1}`,
  nickname: `Person ${i + 1}`,
}));

describe("the Floor's atom", () => {
  it("fits its kidney, with the face clear of the edge everywhere", () => {
    const outline = kidneyOutline();
    for (const point of outline) {
      expect(point.x).toBeGreaterThanOrEqual(-0.5);
      expect(point.x).toBeLessThanOrEqual(FLOOR_ATOM.width + 0.5);
      expect(point.y).toBeGreaterThanOrEqual(-0.5);
      expect(point.y).toBeLessThanOrEqual(FLOOR_ATOM.height + 0.5);
      expect(distance(point, centre)).toBeGreaterThanOrEqual(FLOOR_ATOM.face + 1 + KIDNEY_RIM);
    }
  });

  it("rings the speaker inside the timer's arc", () => {
    expect(FLOOR_ATOM.ring + 1.5).toBeLessThan(FLOOR_ATOM.timer - 4);
    expect(FLOOR_ATOM.nucleus).toBeLessThan(FLOOR_ATOM.ring - 1.5);
  });

  it("seats the queue on the face, clear of the timer, each diamond in a slot of its own", () => {
    const seats = queueSeats(hands.slice(0, QUEUE_SEATS), "p2");
    expect(seats.map((s) => s.number)).toEqual([1, 2, 3, 4]);
    for (const seat of seats) {
      expect(distance(seat, centre) + FLOOR_ATOM.electron).toBeLessThanOrEqual(FLOOR_ATOM.face);
      expect(distance(seat, centre) - FLOOR_ATOM.electron).toBeGreaterThan(TIMER_EDGE);
      expect(distance(seat.hand, centre)).toBeCloseTo(FLOOR_ATOM.queue);
      expect(distance(seat.hand, centre) + QUEUE_HAND.ry).toBeLessThanOrEqual(FLOOR_ATOM.face);
      for (const other of seats) {
        // Every diamond at least 4px clear of every disc, its own included.
        expect(gapToDiamond(other, FLOOR_ATOM.electron, seat.hand)).toBeGreaterThanOrEqual(4);
        if (other !== seat) expect(distance(seat, other)).toBeGreaterThan(2 * FLOOR_ATOM.electron);
      }
    }
  });

  it("spreads the queue's eight slots over the whole orbit", () => {
    const seats = queueSeats(hands.slice(0, QUEUE_SEATS), "p2");
    const angles = seats
      .flatMap((s) => [s, s.hand])
      .map((p) => (Math.atan2(p.y - centre.y, p.x - centre.x) * 180) / Math.PI);
    const span = Math.max(...angles) - Math.min(...angles);
    expect(span).toBeGreaterThanOrEqual(270);
  });

  it("puts every you star on its own disc's upper-right rim, clear of the marks around it", () => {
    for (let mine = 1; mine <= QUEUE_SEATS; mine++) {
      const seats = queueSeats(hands.slice(0, QUEUE_SEATS), `p${mine}`);
      const you = seats.find((s) => s.you)!;
      expect(you.personId).toBe(`p${mine}`);
      const star = you.you!;
      const reach = QUEUE_YOU.size / 2;
      // Upper right of its own disc, biting its rim.
      expect(star.x).toBeGreaterThan(you.x);
      expect(star.y).toBeLessThan(you.y);
      expect(distance(star, you) - reach).toBeLessThan(FLOOR_ATOM.electron);
      // Clear of the timer's arc, the other discs and every diamond, and on the kidney.
      expect(distance(star, centre) - reach).toBeGreaterThan(TIMER_EDGE);
      expect(distance(star, centre) + reach).toBeLessThanOrEqual(FLOOR_ATOM.face + KIDNEY_RIM);
      for (const seat of seats) {
        expect(gapToDiamond(star, reach, seat.hand)).toBeGreaterThanOrEqual(2);
        if (seat !== you) {
          expect(distance(star, seat) - reach - FLOOR_ATOM.electron).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("puts the nucleus's you star on its upper-right rim, clear of its initials", () => {
    expect(NUCLEUS_YOU.x).toBeGreaterThan(0);
    expect(NUCLEUS_YOU.y).toBeLessThan(0);
    const along = Math.hypot(NUCLEUS_YOU.x, NUCLEUS_YOU.y);
    expect(along - NUCLEUS_YOU.size / 2).toBeLessThan(FLOOR_ATOM.nucleus);
    // Its inward points stay off 13px initials (half a cap height is about 5px).
    expect(-NUCLEUS_YOU.y - NUCLEUS_YOU.size / 2).toBeGreaterThanOrEqual(5);
  });

  it("puts everyone past the last seat in a +N", () => {
    const seats = queueSeats(hands, "p6");
    expect(seats.map((s) => s.label)).toEqual(["P1", "P2", "P3", "+3"]);
    expect(seats.at(-1)!.number).toBeNull();
    expect(seats.some((s) => s.you)).toBe(false);
  });
});

describe("the Floor's kidney fill", () => {
  it("is never the amoeba's, never pink, sky or the spark, on every Stage", () => {
    for (let round = 1; round <= 9; round++) {
      for (let promptNumber = 1; promptNumber <= 6; promptNumber++) {
        for (const avoid of [[], ["avocado"]] as const) {
          const place = { roundId: `r${round}`, promptNumber };
          const fill = floorFill(place, { avoid });
          expect(fill).not.toBe(promptFill(place, { avoid }));
          expect(["pink", "sky", "primary", ...avoid]).not.toContain(fill);
        }
      }
    }
  });

  it("is teal outside a Round", () => {
    expect(floorFill(null)).toBe("teal");
  });
});
