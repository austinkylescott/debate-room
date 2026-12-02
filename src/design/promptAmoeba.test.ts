// The Prompt amoeba (DESIGN.md "Shapes" and "The Calm Centre Rule"): one amoeba holds the
// Prompt on every Format's Stage, its text only in the calm centre, its fill varying by Prompt.
import { describe, expect, it } from "vite-plus/test";
import {
  AMOEBA_CALM,
  AMOEBA_MIN_RATIO,
  amoebaFrame,
  amoebaFrames,
  promptAccentFill,
  promptFill,
} from "./promptAmoeba";

type Point = { x: number; y: number };

/** A path of absolute M and C commands, flattened to a polygon. */
function flatten(d: string): Point[] {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  let [x, y] = [n[0] ?? 0, n[1] ?? 0];
  const found: Point[] = [];
  for (let k = 2; k + 6 <= n.length; k += 6) {
    const [ax = 0, ay = 0, bx = 0, by = 0, ex = 0, ey = 0] = n.slice(k, k + 6);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const u = 1 - t;
      found.push({
        x: u ** 3 * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * ex,
        y: u ** 3 * y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * ey,
      });
    }
    [x, y] = [ex, ey];
  }
  return found;
}

function inside(p: Point, polygon: Point[]): boolean {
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

const distance = (p: Point, polygon: Point[]) =>
  Math.min(...polygon.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));

describe("the amoeba's calm centre", () => {
  const { x0, x1, y0, y1 } = AMOEBA_CALM;
  const rim: Point[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    rim.push({ x: x0 + (x1 - x0) * t, y: y0 }, { x: x0 + (x1 - x0) * t, y: y1 });
    rim.push({ x: x0, y: y0 + (y1 - y0) * t }, { x: x1, y: y0 + (y1 - y0) * t });
  }

  it("sits well inside the amoeba in every breathing frame, so text never meets an edge", () => {
    const frames = amoebaFrames();
    expect(frames.length).toBeGreaterThanOrEqual(3);
    for (const frame of frames) {
      const outline = flatten(frame);
      for (const p of rim) {
        expect(inside(p, outline)).toBe(true);
        expect(distance(p, outline)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("is wider than it is tall, so a Prompt reads in a few long lines", () => {
    expect(x1 - x0).toBeGreaterThan(1.2 * (y1 - y0));
  });
});

describe("the amoeba's frame around a Prompt", () => {
  const calmHeight = (AMOEBA_CALM.y1 - AMOEBA_CALM.y0) / 100;
  const calmTop = (AMOEBA_CALM.y0 + 50) / 100;

  it.each([
    [326, 34],
    [326, 102],
    [326, 238],
    [480, 68],
    [480, 340],
  ])("keeps %ipx-wide text %ipx tall inside the calm centre", (width, text) => {
    const frame = amoebaFrame(width, text);
    expect(frame.padTop).toBeGreaterThanOrEqual(calmTop * frame.height - 0.01);
    expect(frame.padTop + text).toBeLessThanOrEqual((calmTop + calmHeight) * frame.height + 0.01);
    expect(frame.padTop + text + frame.padBottom).toBeCloseTo(frame.height);
  });

  it("centres the Prompt in the calm centre", () => {
    const frame = amoebaFrame(480, 68);
    const calmMiddle = (calmTop + calmHeight / 2) * frame.height;
    expect(frame.padTop + 34).toBeCloseTo(calmMiddle);
  });

  it("never draws the amoeba flatter than its own proportions", () => {
    expect(amoebaFrame(326, 34).height).toBeCloseTo(326 * AMOEBA_MIN_RATIO);
    expect(amoebaFrame(480, 0).height).toBeCloseTo(480 * AMOEBA_MIN_RATIO);
  });

  it("grows with a long Prompt rather than letting it cross the edge", () => {
    expect(amoebaFrame(326, 238).height).toBeCloseTo(238 / calmHeight);
  });
});

describe("the amoeba's fill", () => {
  const ids = Array.from({ length: 30 }, (_, i) => `pr${i + 1}`);

  it("is never orange: the amoeba holds the Prompt, it isn't your move", () => {
    for (const id of ids) expect(promptFill(id)).not.toBe("primary");
  });

  it("is the same for everyone looking at the same Prompt", () => {
    expect(promptFill("pr7")).toBe(promptFill("pr7"));
  });

  it("changes from one Prompt to the next", () => {
    for (let i = 1; i < 30; i++) expect(promptFill(`pr${i}`)).not.toBe(promptFill(`pr${i + 1}`));
  });

  it("uses all five shape fills across a night", () => {
    expect(new Set(ids.map((id) => promptFill(id)))).toEqual(
      new Set(["mustard", "teal", "avocado", "pink", "sky"]),
    );
  });

  it("steps around a neighbouring shape's fill", () => {
    for (const id of ids) expect(promptFill(id, { avoid: ["avocado"] })).not.toBe("avocado");
  });

  it("gives the small accent beside it another fill, never pink or orange", () => {
    for (const id of ids) {
      const accent = promptAccentFill(id, { avoid: ["avocado"] });
      expect(["pink", "primary", "avocado", promptFill(id, { avoid: ["avocado"] })]).not.toContain(
        accent,
      );
    }
  });

  it("gives an id with no number a fill too", () => {
    expect(["mustard", "teal", "avocado", "pink", "sky"]).toContain(promptFill("custom"));
  });
});
