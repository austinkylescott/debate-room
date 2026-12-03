// The Atomic shape vocabulary (ported from docs/design/shapes.ts): the helpers
// later Stages draw with. Expected values come from the designer's comments.
import { describe, expect, it } from "vite-plus/test";
import { ELECTRON_RADIUS, layoutOrbit, markAway } from "../lib/orbit";
import {
  BADGE_CALM,
  COMPASS_SMALL,
  FORMAT_GLYPH,
  GLYPHS,
  ON_FILL,
  OUTSIDE,
  SHAPE_FILLS,
  SHAPES,
  breatheValues,
  circlePath,
  compassPoints,
  electronMarks,
  placePath,
  shapeFill,
  starburst,
  type GlyphPart,
} from "./shapes";

const NUMBER = /-?\d+(\.\d+)?/g;
const commands = (d: string) => d.replace(NUMBER, "#");
const numbers = (d: string) => (d.match(NUMBER) ?? []).map(Number);

describe("breathing containers", () => {
  it("starts and ends on the shape itself, with two nudged versions between", () => {
    const frames = breatheValues(SHAPES.amoeba).split(";");
    expect(frames).toHaveLength(4);
    expect(frames[0]).toBe(SHAPES.amoeba);
    expect(frames[3]).toBe(SHAPES.amoeba);
    expect(frames[1]).not.toBe(SHAPES.amoeba);
    expect(frames[2]).not.toBe(frames[1]);
  });

  it("keeps every command so SMIL can interpolate between the frames", () => {
    for (const frame of breatheValues(SHAPES.kidney).split(";")) {
      expect(commands(frame)).toBe(commands(SHAPES.kidney));
    }
  });

  it("nudges no coordinate by more than the amplitude", () => {
    const original = numbers(SHAPES.amoeba);
    const nudged = numbers(breatheValues(SHAPES.amoeba, 2).split(";")[1] ?? "");
    expect(nudged).toHaveLength(original.length);
    nudged.forEach((n, i) => expect(Math.abs(n - (original[i] ?? 0))).toBeLessThanOrEqual(2.05));
  });
});

describe("compass star (your notch)", () => {
  it("has 16 points with the long ones at north, east, south and west", () => {
    const points = compassPoints().split(" ");
    expect(points).toHaveLength(16);
    expect(points[0]).toBe("0.0,-50.0");
    expect(points[4]).toBe("50.0,0.0");
    expect(points[8]).toBe("0.0,50.0");
    expect(points[12]).toBe("-50.0,0.0");
  });
});

describe("ball-tipped starburst (a notch)", () => {
  it("has eight spokes by default, alternating long and short", () => {
    const balls = starburst();
    expect(balls).toHaveLength(8);
    expect(balls[0]).toEqual({ x: 50, y: 0, r: 4.5 });
    expect(Math.hypot(balls[1]?.x ?? 0, balls[1]?.y ?? 0)).toBeCloseTo(36);
  });
});

// ---- The vocabulary the surface tickets build on (#97) ----

const COMMAND_ARGS: Record<string, number> = { M: 2, L: 2, C: 6, A: 7, Z: 0 };

/** An absolute path that starts with M and gives every command whole sets of numbers. */
function wellFormed(d: string): boolean {
  const tokens = d.match(/[A-Za-z]|-?\d+(\.\d+)?/g) ?? [];
  if (tokens[0] !== "M") return false;
  let i = 0;
  while (i < tokens.length) {
    const args = COMMAND_ARGS[tokens[i++] ?? ""];
    if (args === undefined) return false;
    let taken = 0;
    while (i < tokens.length && !/[A-Za-z]/.test(tokens[i] ?? "")) {
      i++;
      taken++;
    }
    if (args === 0 ? taken !== 0 : taken === 0 || taken % args !== 0) return false;
  }
  return true;
}

/** The x,y points a path visits (an arc's radii and flags skipped). */
function points(d: string): { x: number; y: number }[] {
  const found: { x: number; y: number }[] = [];
  for (const [, command, body = ""] of d.matchAll(/([MLCAZ])([^MLCAZ]*)/g)) {
    const n = (body.match(NUMBER) ?? []).map(Number);
    const step = command === "A" ? 7 : 2;
    const at = command === "A" ? 5 : 0;
    for (let k = 0; k + step <= n.length; k += step) {
      found.push({ x: n[k + at] ?? NaN, y: n[k + at + 1] ?? NaN });
    }
  }
  return found;
}

describe("path helpers", () => {
  it("draws a circle as two arcs that close on themselves", () => {
    const d = circlePath(10, 5, -5);
    expect(wellFormed(d)).toBe(true);
    expect(points(d)).toEqual([
      { x: -5, y: -5 },
      { x: 15, y: -5 },
      { x: -5, y: -5 },
    ]);
  });

  it("moves, turns and scales a path without changing its commands", () => {
    const placed = placePath("M0,-10 L10,0 L0,10Z", { x: 20, y: 0, scale: 2, rotate: 90 });
    expect(commands(placed)).toBe(commands("M0,-10 L10,0 L0,10Z"));
    expect(points(placed)).toEqual([
      { x: 40, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 0 },
    ]);
  });

  it("scales an arc's radii and moves its end, keeping its flags", () => {
    expect(placePath(SHAPES.bowl, { y: -3, scale: 0.5 })).toBe("M-24,-9 A24,24 0 0 0 24,-9Z");
  });
});

describe("glyphs", () => {
  it.each(Object.entries(GLYPHS))(
    "draws %s from well-formed paths inside the 100-box",
    (_, parts) => {
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) {
        expect(wellFormed(part.d), part.d).toBe(true);
        for (const p of points(part.d)) {
          expect(Math.abs(p.x), part.d).toBeLessThanOrEqual(50);
          expect(Math.abs(p.y), part.d).toBeLessThanOrEqual(50);
        }
      }
    },
  );

  it("has a glyph for every Format", () => {
    for (const format of ["spectrum", "middle-ground", "surrounded"] as const) {
      expect(GLYPHS[FORMAT_GLYPH[format]]).toBeDefined();
    }
  });

  it("draws the Spectrum as two leaf poles on a notched line", () => {
    const paints = GLYPHS.spectrum.map((part) => part.paint);
    expect(paints.filter((paint) => paint === "disagree")).toHaveLength(1);
    expect(paints.filter((paint) => paint === "agree")).toHaveLength(1);
    expect(paints.filter((paint) => paint === "ink").length).toBeGreaterThanOrEqual(4);
  });

  it("draws Middle Ground as the Stage's avocado bowl with the Sides at its rim", () => {
    const [bowl, left, right] = GLYPHS["middle-ground"];
    expect(bowl?.paint).toBe("avocado");
    expect(commands(bowl?.d ?? "")).toBe(commands(SHAPES.bowl));
    expect([left?.paint, right?.paint]).toEqual(["disagree", "agree"]);
    // Each Side's ball is centred on one end of the bowl's rim.
    const rim = points(bowl?.d ?? "").slice(0, 2);
    const centre = (d: string) => {
      const [a, b] = points(d);
      return { x: ((a?.x ?? 0) + (b?.x ?? 0)) / 2, y: a?.y ?? 0 };
    };
    expect(centre(left?.d ?? "")).toEqual(rim[0]);
    expect(centre(right?.d ?? "")).toEqual(rim[1]);
  });

  it("draws a taken Chair as a solid dot and an empty one as a filled, dashed seat", () => {
    expect(GLYPHS.surrounded.map((part) => part.paint)).not.toContain("seat");
    expect(GLYPHS["surrounded-empty"].map((part) => part.paint)).toContain("seat");
  });

  it("draws the outer shell dashed, with the people waiting as filled discs", () => {
    const paints = GLYPHS.shell.map((part) => part.paint);
    expect(paints).toContain("dashed");
    expect(paints.filter((paint) => paint === "hollow")).toHaveLength(3);
    expect(paints).not.toContain("outline");
  });

  it("draws an empty shell as an atom with nobody home: the shell round an empty-Chair nucleus", () => {
    expect(GLYPHS["shell-empty"].map((part) => part.paint)).toEqual(["dashed", "seat"]);
  });

  it("draws someone outside as one neutral electron clear of a shell round its ink nucleus", () => {
    expect(GLYPHS.outside.map((part) => part.paint)).toEqual(["dashed", "ink", "hollow"]);
    const { shell, electron } = OUTSIDE;
    const gap = Math.hypot(electron.x - shell.x, electron.y - shell.y);
    expect(gap - electron.r).toBeGreaterThan(shell.r + 4);
  });

  it("draws a Surprise Prompt as its amoeba behind an ink veil, never the selected sparkle", () => {
    const [prompt, ...veil] = GLYPHS.veiled;
    expect(prompt?.paint).toBe("fill");
    expect(commands(prompt?.d ?? "")).toBe(commands(SHAPES.amoeba));
    expect(veil.map((part) => part.paint)).toEqual(["ink"]);
    expect(commands(veil[0]?.d ?? "")).not.toBe(commands(SHAPES.sparkle));
  });

  it("keeps the badge's spokes and balls clear of its calm centre, where the number sits", () => {
    const spokes = GLYPHS.badge.filter((part) => part.paint === "ink");
    expect(spokes.length).toBeGreaterThanOrEqual(8);
    for (const spoke of spokes) {
      for (const p of points(spoke.d)) {
        expect(Math.hypot(p.x, p.y)).toBeGreaterThan(BADGE_CALM + 2);
      }
    }
  });
});

describe("the atom emblem (the wordmark's mark)", () => {
  const atom: readonly GlyphPart[] = GLYPHS.atom;
  const orbits = atom.filter((part) => part.paint === "dashed");
  const electrons = atom.filter((part) => part.paint === "fill");
  /** A circle path's centre: the midpoint of its two arc ends. */
  const centre = (d: string) => {
    const [a, b] = points(d);
    return { x: ((a?.x ?? 0) + (b?.x ?? 0)) / 2, y: ((a?.y ?? 0) + (b?.y ?? 0)) / 2 };
  };

  it("has an ink nucleus at its centre, ringed by three dashed orbits", () => {
    const nucleus = atom.filter((part) => part.paint === "ink");
    expect(nucleus).toHaveLength(1);
    expect(centre(nucleus[0]?.d ?? "")).toEqual({ x: 0, y: 0 });
    expect(orbits).toHaveLength(3);
    expect(new Set(orbits.map((orbit) => orbit.d)).size).toBe(3);
  });

  it("puts one electron on each orbit, each in a different fill", () => {
    expect(electrons).toHaveLength(3);
    const fills = electrons.map((electron) => electron.fill);
    expect(new Set(fills).size).toBe(3);
    for (const fill of fills) expect(SHAPE_FILLS).toContain(fill);
  });

  it("uses no orange, and no pink, so the page around it keeps its one pink", () => {
    for (const part of atom) {
      expect(part.fill).not.toBe("primary");
      expect(part.fill).not.toBe("pink");
    }
  });

  it("spaces its electrons evenly round the nucleus, clear of it", () => {
    const at = electrons.map((electron) => centre(electron.d));
    const angles = at.map((p) => Math.atan2(p.y, p.x)).sort((a, b) => a - b);
    const gaps = angles.map(
      (a, i) => ((angles[(i + 1) % 3] ?? 0) - a + 2 * Math.PI) % (2 * Math.PI),
    );
    for (const gap of gaps) expect(gap).toBeCloseTo((2 * Math.PI) / 3, 1);
    for (const p of at) expect(Math.hypot(p.x, p.y)).toBeGreaterThan(30);
  });
});

describe("the fill rule: a shape's job is fixed, its fill varies", () => {
  it("varies the fill across mustard, teal, avocado, pink and sky", () => {
    const fills = new Set(Array.from({ length: 5 }, (_, i) => shapeFill(i)));
    expect([...fills].sort()).toEqual(["avocado", "mustard", "pink", "sky", "teal"]);
    expect([...SHAPE_FILLS].sort()).toEqual([...fills].sort());
  });

  it("never gives neighbours the same fill", () => {
    for (let i = 0; i < 20; i++) expect(shapeFill(i)).not.toBe(shapeFill(i + 1));
  });

  it("keeps pink to one shape per screen", () => {
    for (let i = 0; i < 20; i++) {
      expect(shapeFill(i, { pinkOnScreen: true })).not.toBe("pink");
      expect(shapeFill(i, { pinkOnScreen: true })).not.toBe(
        shapeFill(i + 1, { pinkOnScreen: true }),
      );
    }
  });

  it("steps around a neighbour's fill, still varying", () => {
    for (let i = 0; i < 20; i++) {
      const fill = shapeFill(i, { avoid: ["avocado"], pinkOnScreen: true });
      expect(["avocado", "pink"]).not.toContain(fill);
      expect(fill).not.toBe(shapeFill(i + 1, { avoid: ["avocado"], pinkOnScreen: true }));
    }
  });

  it("fills with orange only when the shape means your move", () => {
    for (let i = -3; i < 40; i++) expect(shapeFill(i)).not.toBe("primary");
    expect(shapeFill(3, { yourMove: true })).toBe("primary");
  });

  it("names the on- token for text on every fill", () => {
    for (const fill of [...SHAPE_FILLS, "primary"] as const) {
      expect(ON_FILL[fill]).toBe(`on-${fill}`);
    }
  });
});

describe("marks on an electron", () => {
  /** Points covering the box two bold capitals take, centred, at a 12px size times `unit`. */
  function initialsBox(unit: number) {
    const size = 12 * unit;
    const halfWidth = 0.75 * size;
    const halfHeight = 0.36 * size;
    const found: { x: number; y: number }[] = [];
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        found.push({
          x: -halfWidth + (i / 20) * 2 * halfWidth,
          y: -halfHeight + (j / 20) * 2 * halfHeight,
        });
      }
    }
    return found;
  }

  /** The you star's outline, placed on an electron. */
  function star({ x, y, r }: { x: number; y: number; r: number }) {
    return compassPoints(COMPASS_SMALL)
      .split(" ")
      .map((pair) => pair.split(",").map(Number))
      .map(([px = 0, py = 0]) => ({ x: x + (px * r) / 50, y: y + (py * r) / 50 }));
  }

  function inside(p: { x: number; y: number }, polygon: { x: number; y: number }[]): boolean {
    let found = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i]!;
      const b = polygon[j]!;
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
        found = !found;
      }
    }
    return found;
  }

  const AWAY = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4 + 0.1);

  it.each([
    [13, 1],
    [14, 1],
    [20, 1],
    [14, 1.25],
  ])(
    "keeps the hand, the you star and the Mood clear of the initials (radius %i, text ×%f)",
    (radius, unit) => {
      for (const away of AWAY) {
        const { hand, you, mood } = electronMarks(radius, unit, { away, you: true });
        const outline = star(you);
        for (const p of initialsBox(unit)) {
          expect(
            Math.abs(p.x - hand.x) / hand.rx + Math.abs(p.y - hand.y) / hand.ry,
          ).toBeGreaterThanOrEqual(1);
          expect(inside(p, outline)).toBe(false);
          expect(Math.hypot(p.x - mood.x, p.y - mood.y)).toBeGreaterThanOrEqual(mood.r);
        }
      }
    },
  );

  it("draws the you star at 16px or more, anchored on its own disc's rim", () => {
    for (const unit of [1, 1.1, 1.25]) {
      const { you } = electronMarks(14, unit);
      expect((you.r * 2) / unit).toBeGreaterThanOrEqual(16);
      // Its inward diagonal point reaches inside the rim: the star bites its own disc.
      const inward = Math.hypot(you.x, you.y) - (you.r * COMPASS_SMALL.diagonal) / 50;
      expect(inward).toBeLessThan(14);
      expect(inward).toBeGreaterThan(14 - 4);
    }
  });

  it("makes the hand's diamond big enough to hold its number at 12px", () => {
    const { hand } = electronMarks(14, 1);
    // A digit is about 7 by 9 at 12px: its box has to fit inside the diamond.
    expect(3.5 / hand.rx + 4.5 / hand.ry).toBeLessThanOrEqual(1);
  });

  it("puts you upper right, the hand upper left and the Mood lower right on a lone electron", () => {
    const { you, hand, mood } = electronMarks(14);
    expect([Math.sign(you.x), Math.sign(you.y)]).toEqual([1, -1]);
    expect([Math.sign(hand.x), Math.sign(hand.y)]).toEqual([-1, -1]);
    expect([Math.sign(mood.x), Math.sign(mood.y)]).toEqual([1, 1]);
  });

  it("turns the marks to the free side in a cluster, the you star first", () => {
    const right = electronMarks(14, 1, { away: 0.3 });
    expect([Math.sign(right.hand.x), Math.sign(right.hand.y)]).toEqual([1, 1]);
    const yours = electronMarks(14, 1, { away: 0.3, you: true });
    expect([Math.sign(yours.you.x), Math.sign(yours.you.y)]).toEqual([1, 1]);
    expect([yours.hand.x, yours.hand.y]).not.toEqual([yours.you.x, yours.you.y]);
    expect(Math.sign(yours.hand.x)).toBe(1);
  });

  it("bites only its own disc in a crowded orbit (15 people on Neutral)", () => {
    const layout = layoutOrbit(2, 15, false);
    const discs = [...layout.seats, ...(layout.extra ? [layout.extra] : [])];
    const reach = ELECTRON_RADIUS + 1;
    layout.seats.forEach((seat, i) => {
      for (const you of [false, true]) {
        const marks = electronMarks(ELECTRON_RADIUS, 358 / 326, {
          away: markAway(layout, seat),
          you,
        });
        const at = (m: { x: number; y: number }) => ({ x: seat.x + m.x, y: seat.y + m.y });
        const hand = at(marks.hand);
        const outline = star(marks.you).map(at);
        discs.forEach((other, j) => {
          if (j === i) return;
          // The free side holds one mark: someone else's hand, or your star.
          if (!you) {
            expect(handCrosses(hand, marks.hand, other, reach), `hand of ${i} on ${j}`).toBe(false);
          }
          if (you) {
            for (const p of outline) {
              expect(
                Math.hypot(other.x - p.x, other.y - p.y),
                `star of ${i} on ${j}`,
              ).toBeGreaterThanOrEqual(reach);
            }
          }
        });
      }
    });
  });
});

/** Whether a diamond centred at `c` with half-diagonals rx, ry overlaps a disc. */
function handCrosses(
  c: { x: number; y: number },
  { rx, ry }: { rx: number; ry: number },
  disc: { x: number; y: number },
  r: number,
): boolean {
  // Sample the diamond's edges and test each point against the disc.
  const corners = [
    { x: c.x, y: c.y - ry },
    { x: c.x + rx, y: c.y },
    { x: c.x, y: c.y + ry },
    { x: c.x - rx, y: c.y },
  ];
  for (let k = 0; k < 4; k++) {
    const a = corners[k]!;
    const b = corners[(k + 1) % 4]!;
    for (let t = 0; t <= 1; t += 0.05) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      if (Math.hypot(x - disc.x, y - disc.y) < r) return true;
    }
  }
  return Math.abs(disc.x - c.x) / rx + Math.abs(disc.y - c.y) / ry < 1;
}
