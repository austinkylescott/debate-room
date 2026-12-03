// The Prompt amoeba (DESIGN.md "Shapes" and "The Calm Centre Rule"): one amoeba holds the
// Prompt on every Format's Stage, its text only in the calm centre, its fill varying by Prompt.
import { describe, expect, it } from "vite-plus/test";
import {
  AMOEBA_CALM,
  AMOEBA_MIN_RATIO,
  amoebaFrame,
  amoebaFrames,
  fitPromptType,
  PROMPT_ACCENTS,
  PROMPT_TYPE_STEPS,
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
  // Every Prompt of a night: up to six Rounds of up to eight Prompts, in Rounds whose ids
  // the Lineup handed out in any order.
  const places = ["r1", "r4", "r9", "r12", "r25", "custom"].flatMap((roundId) =>
    Array.from({ length: 8 }, (_, i) => ({ roundId, promptNumber: i + 1 })),
  );
  const next = (place: { roundId: string; promptNumber: number }) => ({
    ...place,
    promptNumber: place.promptNumber + 1,
  });

  it("is never orange: the amoeba holds the Prompt, it isn't your move", () => {
    for (const place of places) expect(promptFill(place)).not.toBe("primary");
  });

  it("is the same for everyone looking at the same Prompt", () => {
    expect(promptFill({ roundId: "r4", promptNumber: 2 })).toBe(
      promptFill({ roundId: "r4", promptNumber: 2 }),
    );
  });

  it("never gives back-to-back Prompts of a Round the same fill, whatever their ids or Packs", () => {
    for (const place of places) {
      expect(promptFill(place)).not.toBe(promptFill(next(place)));
      expect(promptFill(place, { avoid: ["avocado"] })).not.toBe(
        promptFill(next(place), { avoid: ["avocado"] }),
      );
    }
  });

  it("starts each Round on its own fill, so Rounds don't all open alike", () => {
    const openers = new Set(
      ["r1", "r4", "r7", "r10", "r13"].map((roundId) => promptFill({ roundId, promptNumber: 1 })),
    );
    expect(openers.size).toBeGreaterThan(1);
  });

  it("uses all five shape fills across a night", () => {
    expect(new Set(places.map((place) => promptFill(place)))).toEqual(
      new Set(["mustard", "teal", "avocado", "pink", "sky"]),
    );
  });

  it("steps around a neighbouring shape's fill", () => {
    for (const place of places) {
      expect(promptFill(place, { avoid: ["avocado"] })).not.toBe("avocado");
    }
  });

  it("gives the small accent beside it another fill, never pink or orange", () => {
    for (const place of places) {
      const accent = promptAccentFill(place, { avoid: ["avocado"] });
      expect([
        "pink",
        "primary",
        "avocado",
        promptFill(place, { avoid: ["avocado"] }),
      ]).not.toContain(accent);
    }
  });
});

describe("the small accents around the amoeba", () => {
  const outlines = amoebaFrames().map(flatten);

  it.each([
    [326, 326 * AMOEBA_MIN_RATIO],
    [326, 520],
    [480, 480 * AMOEBA_MIN_RATIO],
    [480, 700],
  ])("stay clear of the amoeba and the Prompt, drifting, in a %ipx by %ipx amoeba", (w, h) => {
    for (const accent of PROMPT_ACCENTS) {
      const reach = accent.size / 2 + Math.hypot(accent.dx, accent.dy) + 2;
      const [cx, cy] = [(accent.x / 100) * w, (accent.y / 100) * h];
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24;
        // The point in the amoeba's 100-box, which stretches to w by h.
        const p = {
          x: ((cx + Math.cos(a) * reach) / w) * 100 - 50,
          y: ((cy + Math.sin(a) * reach) / h) * 100 - 50,
        };
        for (const outline of outlines) expect(inside(p, outline), accent.kind).toBe(false);
        const inCalm =
          p.x > AMOEBA_CALM.x0 &&
          p.x < AMOEBA_CALM.x1 &&
          p.y > AMOEBA_CALM.y0 &&
          p.y < AMOEBA_CALM.y1;
        expect(inCalm).toBe(false);
      }
    }
  });

  it("are small shapes only: none bigger than 32px, and no kidney", () => {
    for (const accent of PROMPT_ACCENTS) {
      expect(accent.size).toBeLessThanOrEqual(32);
      expect(accent.kind).not.toBe("kidney");
    }
  });
});

describe("the Prompt's type size", () => {
  /** A Prompt whose line count and longest word scale with the size it's set at. */
  const prompt =
    ({ linesAt30, wordAt30, box }: { linesAt30: number; wordAt30: number; box: number }) =>
    (size: number) => ({
      lines: Math.ceil((linesAt30 * 30) / size - 0.01),
      overflows: (wordAt30 * size) / 30 > box,
    });

  it("sets an everyday Prompt at the Prompt size, 30/34", () => {
    expect(fitPromptType(prompt({ linesAt30: 3, wordAt30: 150, box: 202 }))).toEqual({
      size: 30,
      lineHeight: 34,
      breakWords: false,
    });
  });

  it("steps down for a very long Prompt rather than drawing a towering amoeba", () => {
    const fit = fitPromptType(prompt({ linesAt30: 7, wordAt30: 150, box: 202 }));
    expect(fit.size).toBeLessThan(30);
    expect(fit.breakWords).toBe(false);
  });

  it("steps down so one long word fits whole, never split mid-word", () => {
    const fit = fitPromptType(prompt({ linesAt30: 2, wordAt30: 240, box: 202 }));
    expect(fit.size).toBe(24);
    expect(fit.breakWords).toBe(false);
  });

  it("splits a word only as a last resort, when it can't fit even at the smallest step", () => {
    const fit = fitPromptType(prompt({ linesAt30: 2, wordAt30: 400, box: 202 }));
    expect(fit.size).toBe(PROMPT_TYPE_STEPS.at(-1)!.size);
    expect(fit.breakWords).toBe(true);
  });

  it("never sets a Prompt below the title size, 20px", () => {
    for (const step of PROMPT_TYPE_STEPS) expect(step.size).toBeGreaterThanOrEqual(20);
  });
});
