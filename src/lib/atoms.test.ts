// Seating people as electrons: evenly round an orbit, or in rows in Middle Ground's bowl.
import { describe, expect, it } from "vite-plus/test";
import {
  bowlRows,
  bowlTransform,
  type Point,
  seatsInBowl,
  seatsInRows,
  seatsOnOrbit,
} from "./atoms";

const R = 13;
const apart = (seats: Point[]) => {
  let least = Infinity;
  for (let i = 0; i < seats.length; i++) {
    for (let j = i + 1; j < seats.length; j++) {
      least = Math.min(least, Math.hypot(seats[i].x - seats[j].x, seats[i].y - seats[j].y));
    }
  }
  return least;
};

describe("seats on an orbit", () => {
  it("puts one person at the start, straight below by default", () => {
    expect(seatsOnOrbit({ x: 100, y: 100 }, 50, 50, 1, R).seats[0]).toEqual({ x: 100, y: 150 });
  });

  it("never lets two electrons touch, on a circle or an ellipse, however many people", () => {
    for (const [rx, ry] of [
      [54, 54],
      [150, 88],
    ]) {
      for (let count = 2; count <= 40; count++) {
        const { seats, extra } = seatsOnOrbit({ x: 0, y: 0 }, rx, ry, count, R);
        expect(apart(extra ? [...seats, extra] : seats)).toBeGreaterThan(2 * R + 2);
      }
    }
  });

  it("stands a +N electron in for the people who don't fit", () => {
    const { seats, overflow, extra } = seatsOnOrbit({ x: 0, y: 0 }, 54, 54, 30, R);
    expect(extra).not.toBeNull();
    expect(seats.length + overflow).toBe(30);
    expect(seats).not.toContainEqual(extra);
  });

  it("keeps a gap in the orbit clear when given an arc, however many people", () => {
    // The top quarter stays clear: everyone sits on the arc from upper right round to upper left.
    const gap = Math.PI / 2;
    for (let count = 1; count <= 40; count++) {
      const { seats, extra } = seatsOnOrbit(
        { x: 0, y: 0 },
        166,
        112,
        count,
        R,
        -Math.PI / 2 + gap / 2,
        2 * Math.PI - gap,
      );
      const all = extra ? [...seats, extra] : seats;
      if (all.length > 1) expect(apart(all)).toBeGreaterThan(2 * R + 2);
      for (const seat of all) {
        const angle = Math.atan2(seat.y / 112, seat.x / 166);
        expect(Math.abs(angle + Math.PI / 2)).toBeGreaterThanOrEqual(gap / 2 - 0.01);
      }
    }
  });

  it("seats one person on an arc at its middle", () => {
    const { seats } = seatsOnOrbit({ x: 0, y: 0 }, 50, 50, 1, R, 0, Math.PI);
    expect(seats[0].x).toBeCloseTo(0, 0);
    expect(seats[0].y).toBeCloseTo(50, 0);
  });

  it("seats nobody for nobody", () => {
    expect(seatsOnOrbit({ x: 0, y: 0 }, 54, 54, 0, R)).toEqual({
      seats: [],
      overflow: 0,
      extra: null,
    });
  });
});

describe("seats in the bowl", () => {
  const rows = [
    { y: 10, width: 140 },
    { y: 40, width: 110 },
  ];

  it("fills the top row first, centred", () => {
    const { seats } = seatsInRows(100, rows, 2, R);
    expect(seats.map((s) => s.y)).toEqual([10, 10]);
    expect((seats[0].x + seats[1].x) / 2).toBeCloseTo(100);
  });

  it("moves on to the next row when one is full, and never overlaps", () => {
    const { seats } = seatsInRows(100, rows, 6, R);
    expect(new Set(seats.map((s) => s.y))).toEqual(new Set([10, 40]));
    expect(apart(seats)).toBeGreaterThan(2 * R + 2);
  });

  it("stands a +N electron in when every row is full", () => {
    const { seats, overflow, extra } = seatsInRows(100, rows, 20, R);
    expect(extra).not.toBeNull();
    expect(seats.length + overflow).toBe(20);
  });
});

describe("rows inside the bowl", () => {
  const bowl = { x: 179, y: 196, radius: 80 };

  it("keeps every electron wholly inside the bowl, clear of its rim and its curve", () => {
    for (let count = 1; count <= 20; count++) {
      const { seats, extra } = seatsInRows(bowl.x, bowlRows(bowl, R), count, R);
      for (const seat of extra ? [...seats, extra] : seats) {
        expect(seat.y - R).toBeGreaterThan(bowl.y);
        expect(Math.hypot(seat.x - bowl.x, seat.y - bowl.y) + R).toBeLessThan(bowl.radius);
      }
    }
  });

  it("can start lower in the bowl, still wholly inside it", () => {
    const rows = bowlRows(bowl, R, bowl.radius * 0.4);
    expect(rows[0].y).toBe(bowl.y + 32);
    const { seats } = seatsInRows(bowl.x, rows, 6, R);
    for (const seat of seats) {
      expect(Math.hypot(seat.x - bowl.x, seat.y - bowl.y) + R).toBeLessThan(bowl.radius);
    }
  });

  it("seats a handful before standing in a +N", () => {
    const { seats, extra } = seatsInRows(bowl.x, bowlRows(bowl, R), 7, R);
    expect(seats).toHaveLength(7);
    expect(extra).toBeNull();
  });
});

describe("seats in the bowl", () => {
  const bowl = { x: 179, y: 196, radius: 80 };

  it("seats a few low in the bowl, and a crowd from just under the rim", () => {
    const few = seatsInBowl(bowl, 3, R);
    expect(few.seats.every((s) => s.y === bowl.y + 32)).toBe(true);
    const crowd = seatsInBowl(bowl, 9, R);
    expect(crowd.extra).toBeNull();
    expect(Math.min(...crowd.seats.map((s) => s.y))).toBeLessThan(bowl.y + 32);
  });

  it("draws the bowl's shape hanging from its rim at its radius", () => {
    // SHAPES.bowl is a half-disc of radius 48 hanging from (0, -12).
    expect(bowlTransform({ x: 100, y: 50, radius: 96 })).toBe("translate(100 74) scale(2)");
  });
});
