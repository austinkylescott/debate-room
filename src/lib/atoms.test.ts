// Seating people as electrons: evenly round an orbit, or in rows in Middle Ground's bowl.
import { describe, expect, it } from "vite-plus/test";
import { type Point, seatsInRows, seatsOnOrbit } from "./atoms";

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
