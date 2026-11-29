// The Atomic shape vocabulary (ported from docs/design/shapes.ts): the helpers
// later Stages draw with. Expected values come from the designer's comments.
import { describe, expect, it } from "vite-plus/test";
import {
  BADGE_CALM,
  FORMAT_GLYPH,
  GLYPHS,
  ON_FILL,
  SHAPE_FILLS,
  SHAPES,
  breatheValues,
  circlePath,
  compassPoints,
  electronMarks,
  placePath,
  shapeFill,
  starburst,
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

  it("draws Middle Ground as the bowl between two Sides", () => {
    const paints = GLYPHS["middle-ground"].map((part) => part.paint);
    expect(paints.filter((paint) => paint === "fill")).toHaveLength(1);
    expect(paints.filter((paint) => paint === "disagree")).toHaveLength(1);
    expect(paints.filter((paint) => paint === "agree")).toHaveLength(1);
  });

  it("draws a taken Chair as a solid dot and an empty one as a dashed dot", () => {
    expect(GLYPHS.surrounded.some((part) => part.paint === "dashed")).toBe(false);
    expect(GLYPHS["surrounded-empty"].some((part) => part.paint === "dashed")).toBe(true);
  });

  it("draws the outer shell dashed", () => {
    expect(GLYPHS.shell.some((part) => part.paint === "dashed")).toBe(true);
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

describe("the fill rule: a shape's job is fixed, its fill varies", () => {
  it("varies the fill across mustard, teal, avocado, pink and sky", () => {
    const fills = new Set(Array.from({ length: 5 }, (_, i) => shapeFill(i)));
    expect([...fills].sort()).toEqual(["avocado", "mustard", "pink", "sky", "teal"]);
    expect([...SHAPE_FILLS].sort()).toEqual([...fills].sort());
  });

  it("never gives neighbours the same fill", () => {
    for (let i = 0; i < 20; i++) expect(shapeFill(i)).not.toBe(shapeFill(i + 1));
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

  it.each([
    [13, 1],
    [14, 1],
    [20, 1],
    [14, 1.25],
  ])(
    "keeps the hand, the you star and the Mood clear of the initials (radius %i, text ×%f)",
    (radius, unit) => {
      const { hand, you, mood } = electronMarks(radius, unit);
      for (const p of initialsBox(unit)) {
        expect(
          Math.abs(p.x - hand.x) / hand.rx + Math.abs(p.y - hand.y) / hand.ry,
        ).toBeGreaterThanOrEqual(1);
        expect(Math.hypot(p.x - you.x, p.y - you.y)).toBeGreaterThanOrEqual(you.r);
        expect(Math.hypot(p.x - mood.x, p.y - mood.y)).toBeGreaterThanOrEqual(mood.r);
      }
    },
  );

  it("makes the hand's diamond big enough to hold its number at 12px", () => {
    const { hand } = electronMarks(14, 1);
    // A digit is about 7 by 9 at 12px: its box has to fit inside the diamond.
    expect(3.5 / hand.rx + 4.5 / hand.ry).toBeLessThanOrEqual(1);
  });

  it("puts the hand upper left, you upper right and the Mood lower right", () => {
    const { hand, you, mood } = electronMarks(14);
    expect(hand.x).toBeLessThan(0);
    expect(hand.y).toBeLessThan(0);
    expect(you.x).toBeGreaterThan(0);
    expect(you.y).toBeLessThan(0);
    expect(mood.x).toBeGreaterThan(0);
    expect(mood.y).toBeGreaterThan(0);
  });
});
