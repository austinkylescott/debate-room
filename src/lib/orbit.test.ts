// The Spectrum's orbit after the reveal: where notches, electrons and name pills go.
import { describe, expect, it } from "vite-plus/test";
import {
  ARC_RADIUS,
  BOX,
  CENTER,
  ELECTRON_REACH,
  labelBox,
  labelPoint,
  electronReach,
  labelPoints,
  type Box,
  layoutOrbit,
  notchPoint,
  NUCLEUS,
  orbitLabel,
  orbitSummary,
  pillName,
  placePills,
  ringRadius,
  VIEW,
} from "./orbit";

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe("the notches", () => {
  it("run along the arc from Strongly Disagree on the left to Strongly Agree on the right", () => {
    expect(notchPoint(0).x).toBeCloseTo(CENTER.x - ARC_RADIUS);
    expect(notchPoint(0).y).toBeCloseTo(CENTER.y);
    expect(notchPoint(2).x).toBeCloseTo(CENTER.x);
    expect(notchPoint(2).y).toBeCloseTo(CENTER.y - ARC_RADIUS);
    expect(notchPoint(4).x).toBeCloseTo(CENTER.x + ARC_RADIUS);
  });

  it("keep their labels inside the arc", () => {
    for (let i = 0; i < 5; i++) expect(distance(labelPoint(i), CENTER)).toBeLessThan(ARC_RADIUS);
  });
});

describe("an orbit's electrons", () => {
  it("sizes the first ring by how many people are on it", () => {
    expect([1, 2, 3, 4, 9].map(ringRadius)).toEqual([22, 26, 26, 34, 34]);
  });

  it("sets two people side by side along the arc, neither pointing at the label", () => {
    const { seats, center } = layoutOrbit(2, 2, false);
    expect(seats[0].y).toBeCloseTo(center.y);
    expect(seats[1].y).toBeCloseTo(center.y);
  });

  it("puts one person straight out from the arc", () => {
    const { seats, center } = layoutOrbit(2, 1, false);
    expect(seats[0].x).toBeCloseTo(center.x);
    expect(seats[0].y).toBeCloseTo(center.y - 22);
  });

  it("fans your open orbit over one side, and closed orbits all the way round", () => {
    const open = layoutOrbit(3, 4, true);
    const closed = layoutOrbit(3, 4, false);
    expect(open.fanned).toBe(true);
    expect(closed.fanned).toBe(false);
    const span = (s: { angle: number }[]) => s.at(-1)!.angle - s[0].angle;
    expect(span(open.seats)).toBeCloseTo((170 * Math.PI) / 180);
    const angles = closed.seats.map((s) => s.angle);
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(Math.PI);
    expect(
      closed.seats.some((s) => Math.abs(s.angle - (open.seats[0].angle + Math.PI)) < 0.01),
    ).toBe(false);
  });

  it("goes all the way round when an open orbit is too full to fan out", () => {
    expect(layoutOrbit(3, 5, true).fanned).toBe(false);
  });

  it("adds a second ring past six people, and a +N electron past fourteen", () => {
    expect(layoutOrbit(2, 6, false).rings).toHaveLength(1);
    const seven = layoutOrbit(2, 7, false);
    // Past a few people the first ring widens to leave the arc clear; the second sits outside it.
    expect(seven.rings[0]).toBeGreaterThanOrEqual(34);
    expect(seven.rings[1]).toBeGreaterThanOrEqual(seven.rings[0] + 32);
    expect(seven.seats.filter((s) => s.ring === 1)).toHaveLength(1);
    expect(layoutOrbit(2, 14, false).overflow).toBe(0);
    const crowd = layoutOrbit(2, 25, false);
    expect(crowd.overflow).toBe(12);
    expect(crowd.seats).toHaveLength(13);
    expect(crowd.extra).not.toBeNull();
    expect(crowd.seats).not.toContainEqual(crowd.extra);
  });

  it("keeps every electron off the notch's label, inside the arc", () => {
    // Past five people a ring widens to leave the arc clear, and the label steps in from home.
    for (let i = 0; i < 5; i++) {
      for (let count = 1; count <= 5; count++) {
        const { seats, extra } = layoutOrbit(i, count, false);
        for (const seat of extra ? [...seats, extra] : seats) {
          // The label's first line rises about 12px above its anchor, the baseline.
          expect(distance(seat, labelPoint(i))).toBeGreaterThan(ELECTRON_REACH + 12);
        }
      }
    }
  });

  it("draws the second ring only over the outward side its people sit on", () => {
    const crowd = layoutOrbit(2, 15, false);
    const out = -Math.PI / 2;
    expect(crowd.outerArc).not.toBeNull();
    const { from, to } = crowd.outerArc!;
    for (const seat of crowd.seats.filter((s) => s.ring === 1)) {
      expect(seat.angle).toBeGreaterThan(from);
      expect(seat.angle).toBeLessThan(to);
    }
    // Straight inward, toward the label, there's no ring.
    expect(from).toBeGreaterThan(out - Math.PI);
    expect(to).toBeLessThan(out + Math.PI);
    expect(layoutOrbit(2, 6, false).outerArc).toBeNull();
  });

  /** A spread's counts, one per notch; every way of dividing up to `room` people over the five. */
  function* spreads(room: number, options?: number[]): Generator<number[]> {
    const each = function* (counts: number[]): Generator<number[]> {
      if (counts.length === 5) return yield counts;
      const left = room - counts.reduce((a, b) => a + b, 0);
      for (const count of options ?? Array.from({ length: room + 1 }, (_, i) => i)) {
        if (count <= left) yield* each([...counts, count]);
      }
    };
    yield* each([]);
  }

  /** Each person's reach: the plain spread, the Host calling on the first person at the lowest and highest occupied notches, or those two plus a Floor ring. */
  const VARIANTS = {
    plain: () => ELECTRON_REACH,
    called: (counts: number[], i: number, j: number) => {
      const occupied = counts.flatMap((n, k) => (n > 0 ? [k] : []));
      const ends = i === occupied[0] || i === occupied.at(-1);
      return ends && j === 0 ? electronReach(true, false) : ELECTRON_REACH;
    },
    "called and the Floor": (counts: number[], i: number, j: number) => {
      const occupied = counts.flatMap((n, k) => (n > 0 ? [k] : []));
      if (i === occupied[0] && j === 0) return electronReach(true, true);
      if (i === occupied.at(-1) && j === 0) return electronReach(true, false);
      return ELECTRON_REACH;
    },
  };
  /** On a phone: the text unit of a 326px stage (a 390 screen's card), in the drawing's units per px. */
  const PHONE_UNIT = BOX.width / 326;

  it("places every label and keeps every electron in the drawing, for every spread of up to 15 people", () => {
    // 15 is the default Participant limit. Ringed electrons (called on, with the Floor) widen only their own seats.
    // Plain electrons never leave the box; ringed ones may reach a few units into the card's own padding.
    const problems: string[] = [];
    const worst = { plain: 0, ringed: 0, floor: 0 };
    for (const counts of spreads(15)) {
      for (const [name, reachOf] of Object.entries(VARIANTS)) {
        const layouts = counts.map((n, i) =>
          layoutOrbit(
            i,
            n,
            false,
            Array.from({ length: n }, (_, j) => reachOf(counts, i, j)),
          ),
        );
        if (!labelPoints(layouts, PHONE_UNIT).placed) problems.push(`${counts.join(",")}: ${name}`);
        for (const layout of layouts) {
          for (const seat of layout.extra ? [...layout.seats, layout.extra] : layout.seats) {
            const over = Math.max(
              BOX.x - (seat.x - seat.reach),
              seat.x + seat.reach - (BOX.x + BOX.width),
              seat.y + seat.reach - VIEW.height,
            );
            const key = name === "plain" ? "plain" : name === "called" ? "ringed" : "floor";
            worst[key] = Math.max(worst[key], over);
          }
        }
      }
    }
    expect(problems).toEqual([]);
    // (Under a unit: an electron's reach holds a unit of slack past its drawn edge.)
    expect(worst.plain).toBeLessThan(1);
    expect(worst.ringed).toBeLessThan(10);
    expect(worst.floor).toBeLessThan(16);
  }, 600_000);

  it("keeps every notch's label clear of every ring, electron and other label, however full", () => {
    const problems: string[] = [];
    const within = (box: Box, p: { x: number; y: number }, reach: number) =>
      distance(p, {
        x: Math.min(Math.max(p.x, box.left), box.right),
        y: Math.min(Math.max(p.y, box.top), box.bottom),
      }) <= reach;
    const check = (counts: number[], open: number | null) => {
      const layouts = counts.map((count, i) => layoutOrbit(i, count, i === open));
      const { places, nucleus } = labelPoints(layouts, PHONE_UNIT);
      const boxes = places.map((at, i) => labelBox(i, counts[i], at, at.stacked, PHONE_UNIT));
      boxes.forEach((box, i) => {
        const where = `${counts.join(",")}: notch ${i}`;
        if (distance(places[i], CENTER) >= ARC_RADIUS) problems.push(`${where}, outside the arc`);
        for (const layout of layouts) {
          // Every point on every ring the orbit draws...
          layout.rings.forEach((radius, r) => {
            const arc = r === 1 && layout.outerArc ? layout.outerArc : { from: 0, to: 2 * Math.PI };
            for (let a = arc.from; a <= arc.to; a += Math.PI / 60) {
              const point = {
                x: layout.center.x + Math.cos(a) * radius,
                y: layout.center.y + Math.sin(a) * radius,
              };
              if (within(box, point, 1)) problems.push(`${where}, a ring`);
            }
          });
          // ...every electron...
          for (const seat of layout.extra ? [...layout.seats, layout.extra] : layout.seats) {
            if (within(box, seat, ELECTRON_REACH)) problems.push(`${where}, an electron`);
          }
        }
        // ...every other label, and the hairline atom while it's drawn.
        boxes.slice(i + 1).forEach((other) => {
          const apart =
            box.right <= other.left ||
            other.right <= box.left ||
            box.bottom <= other.top ||
            other.bottom <= box.top;
          if (!apart) problems.push(`${where}, another label`);
        });
        if (nucleus && within(box, NUCLEUS, NUCLEUS.size / 2)) problems.push(`${where}, the atom`);
      });
    };
    // Crowds of every size at every notch, which the sweep above puts every way across a spread.
    for (const counts of spreads(15, [0, 1, 4, 5, 6, 15])) {
      check(counts, null);
      check(
        counts,
        counts.findIndex((count) => count > 0),
      );
    }
    expect(problems).toEqual([]);
  }, 600_000);

  it("keeps the hairline atom for an everyday spread, and steps it aside for crowds on both sides", () => {
    const layouts = (counts: number[]) => counts.map((count, i) => layoutOrbit(i, count, false));
    expect(labelPoints(layouts([2, 1, 4, 5, 2]), 1.1).nucleus).toBe(true);
    expect(labelPoints(layouts([0, 0, 15, 0, 0]), 1.1).nucleus).toBe(true);
    expect(labelPoints(layouts([0, 15, 0, 15, 0]), 1.1).nucleus).toBe(false);
  });

  it("never lets two electrons on one orbit touch, however many people", () => {
    for (const open of [true, false]) {
      for (let count = 1; count <= 30; count++) {
        const { seats: people, extra } = layoutOrbit(1, count, open);
        const seats = extra ? [...people, extra] : people;
        for (let i = 0; i < seats.length; i++) {
          for (let j = i + 1; j < seats.length; j++) {
            expect(distance(seats[i], seats[j])).toBeGreaterThan(ELECTRON_REACH * 2);
          }
        }
      }
    }
  });

  it("keeps neighbouring orbits' electrons apart while they have one ring each", () => {
    for (let i = 0; i < 4; i++) {
      const a = layoutOrbit(i, 6, false);
      const b = layoutOrbit(i + 1, 6, false);
      for (const p of a.seats) {
        for (const q of b.seats) expect(distance(p, q)).toBeGreaterThan(ELECTRON_REACH * 2);
      }
    }
  });

  it("leaves the arc clear through every ring that goes all the way round", () => {
    const gapToArc = (p: { x: number; y: number }) => Math.abs(distance(p, CENTER) - ARC_RADIUS);
    for (let i = 0; i < 5; i++) {
      for (const count of [4, 6, 7, 9, 15, 25]) {
        const { seats, extra, reach } = layoutOrbit(i, count, false);
        for (const seat of extra ? [...seats, extra] : seats) {
          expect(gapToArc(seat)).toBeGreaterThanOrEqual(reach + 3);
        }
      }
    }
  });

  it("widens an orbit for the ink rings round the people called on", () => {
    const plain = layoutOrbit(2, 6, false);
    const ringed = layoutOrbit(2, 6, false, electronReach(true, true));
    expect(ringed.reach).toBeGreaterThan(plain.reach);
    for (let i = 0; i < ringed.seats.length; i++) {
      for (let j = i + 1; j < ringed.seats.length; j++) {
        expect(distance(ringed.seats[i], ringed.seats[j])).toBeGreaterThan(ringed.reach * 2);
      }
    }
  });
});

describe("name pills on your open orbit", () => {
  it("shows a first name and last initial, or You", () => {
    expect(pillName("Marcus Okonkwo-Hale", false)).toBe("Marcus O.");
    expect(pillName("Priya", false)).toBe("Priya");
    expect(pillName("Theo", true)).toBe("You");
  });

  it("fits the design's four names at Agree without overlapping, inside the box", () => {
    const names = ["Priya", "You", "Kiki", "Marcus O."];
    const pills = placePills(layoutOrbit(3, 4, true), names);
    expect(pills).not.toBeNull();
    for (const pill of pills!) {
      expect(pill.x - pill.width / 2).toBeGreaterThanOrEqual(BOX.x);
      expect(pill.x + pill.width / 2).toBeLessThanOrEqual(BOX.x + BOX.width);
    }
  });

  it("gives up on pills for an orbit that can't fan out", () => {
    const layout = layoutOrbit(2, 9, true);
    expect(placePills(layout, Array(9).fill("Ada"))).toBeNull();
  });

  it("gives up on pills when long names would overlap", () => {
    const names = Array(4).fill("Maximilianaxolotlton");
    expect(placePills(layoutOrbit(2, 4, true), names)).toBeNull();
  });
});

describe("what a screen reader hears", () => {
  it("sums up every count, and which notch is yours", () => {
    expect(orbitSummary([2, 2, 1, 4, 2], 3)).toBe(
      "Spectrum: 2 Strongly Disagree, 2 Disagree, 1 Neutral, 4 Agree including you, 2 Strongly Agree",
    );
  });

  it("names everyone in an orbit", () => {
    expect(orbitLabel(3, ["Priya", "You", "Kiki"])).toBe("Agree, 3 people: Priya, You, Kiki");
    expect(orbitLabel(2, ["Sam"])).toBe("Neutral, 1 person: Sam");
    expect(orbitLabel(0, [])).toBe("Strongly Disagree, nobody");
  });
});

describe("pill names with emoji", () => {
  it("keeps an emoji initial whole", () => {
    expect(pillName("Sam 👩‍🚀", false)).toBe("Sam 👩‍🚀.");
  });
});
