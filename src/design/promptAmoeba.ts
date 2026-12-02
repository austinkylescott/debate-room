// The Prompt amoeba (DESIGN.md "Shapes"): the one shape that holds the Prompt on every
// Format's Stage. Its text sits only in the calm centre (the Calm Centre Rule), and its fill
// varies by Prompt (the Varying Fill Rule), never the spark: the Prompt isn't your move.
import { breatheValues, SHAPES, shapeFill, type ShapeFill } from "./shapes";

/** How far the amoeba's outline breathes, in its 100-box. */
export const AMOEBA_BREATHE = 3.5;

/** The amoeba's outline in each breathing frame: the shape itself, then two nudged versions. */
export function amoebaFrames(): string[] {
  return [...new Set(breatheValues(SHAPES.amoeba, AMOEBA_BREATHE).split(";"))];
}

/**
 * The calm centre, in the amoeba's 100-box: the widest box that stays at least 3 units
 * inside the outline in every breathing frame (promptAmoeba.test.ts checks it). The drawing
 * stretches to fit the Prompt, and a box inside the outline stays inside it when stretched.
 */
export const AMOEBA_CALM = { x0: -31, x1: 31, y0: -27, y1: 19 } as const;

/** The flattest the amoeba is drawn (height over width): the design's own 370×214. */
export const AMOEBA_MIN_RATIO = 214 / 370;

/** The calm centre's side margins, as percentages of the amoeba's width. */
export const AMOEBA_CALM_INSET = {
  left: AMOEBA_CALM.x0 + 50,
  right: 50 - AMOEBA_CALM.x1,
} as const;

/**
 * How tall to draw the amoeba around a Prompt set `textHeight` px tall in a `width` px
 * amoeba, and the space above and below the text that centres it in the calm centre.
 */
export function amoebaFrame(
  width: number,
  textHeight: number,
): { height: number; padTop: number; padBottom: number } {
  const calmTop = (AMOEBA_CALM.y0 + 50) / 100;
  const calmHeight = (AMOEBA_CALM.y1 - AMOEBA_CALM.y0) / 100;
  const height = Math.max(textHeight / calmHeight, width * AMOEBA_MIN_RATIO);
  const padTop = calmTop * height + (calmHeight * height - textHeight) / 2;
  return { height, padTop, padBottom: height - padTop - textHeight };
}

/** A small back-layer accent around the amoeba. */
export interface PromptAccent {
  kind: "sparkle" | "dots" | "leaf-spine" | "burst";
  /** Painted with the accent fill, or ink. */
  coloured?: boolean;
  /** Centre, in percent of the amoeba's box; size in px; turn in degrees. */
  x: number;
  y: number;
  size: number;
  rotate?: number;
  /** The drift: seconds per swing, how far (px) and how much it turns, and its head start. */
  d: number;
  dx: number;
  dy: number;
  dr: number;
  delay?: number;
}

/**
 * Small shapes only, in the corners the amoeba leaves empty (DESIGN.md: back-layer accents).
 * Each stays clear of the outline and the calm centre however far it drifts and however the
 * amoeba stretches (promptAmoeba.test.ts).
 */
export const PROMPT_ACCENTS: readonly PromptAccent[] = [
  { kind: "sparkle", x: 4, y: 10, size: 20, d: 14, dx: 6, dy: 8, dr: 30, delay: -6 },
  { kind: "dots", x: 93, y: 6, size: 18, d: 12, dx: -8, dy: 6, dr: 0 },
  {
    kind: "leaf-spine",
    coloured: true,
    x: 3,
    y: 88,
    size: 30,
    rotate: -30,
    d: 17,
    dx: 6,
    dy: -6,
    dr: -12,
    delay: -8,
  },
  { kind: "burst", x: 96, y: 88, size: 32, d: 15, dx: -6, dy: -6, dr: 20, delay: -2 },
];

/**
 * The Prompt's type sizes, largest first: the Prompt size (DESIGN.md, 30/34), then one and
 * two steps down, never below the title size. Lines stay 4px apart in every step.
 */
export const PROMPT_TYPE_STEPS = [
  { size: 30, lineHeight: 34 },
  { size: 24, lineHeight: 28 },
  { size: 20, lineHeight: 24 },
] as const;

/** The most lines a Prompt runs to before it steps down a size. */
export const PROMPT_MAX_LINES = 5;

/**
 * The largest step at which the Prompt runs to no more than PROMPT_MAX_LINES lines and every
 * word fits whole in the calm centre. `measure` sets the Prompt at a size and reports its
 * line count and whether a word overflows. If a word still overflows at the smallest step,
 * that step breaks words: the last resort, so text never crosses the amoeba's edge.
 */
export function fitPromptType(measure: (size: number) => { lines: number; overflows: boolean }): {
  size: number;
  lineHeight: number;
  breakWords: boolean;
} {
  for (const step of PROMPT_TYPE_STEPS) {
    const { lines, overflows } = measure(step.size);
    if (!overflows && lines <= PROMPT_MAX_LINES) return { ...step, breakWords: false };
  }
  const smallest = PROMPT_TYPE_STEPS[PROMPT_TYPE_STEPS.length - 1]!;
  return { ...smallest, breakWords: measure(smallest.size).overflows };
}

/** Where a Prompt is played: its Round, and its 1-based place in that Round. */
export interface PromptPlace {
  roundId: string;
  promptNumber: number;
}

/**
 * The seed for a Prompt's fill: its Round's number ("r4" is 4) plus its place in the Round.
 * Back-to-back Prompts of a Round are always one apart, however their ids were handed out
 * (added in separate batches, reordered, or from Packs that share a number), so their fills
 * always differ; and Rounds open on different fills.
 */
function seedOf({ roundId, promptNumber }: PromptPlace): number {
  const number = roundId.match(/\d+$/)?.[0];
  let round = 0;
  if (number) round = Number(number);
  else for (let i = 0; i < roundId.length; i++) round += roundId.charCodeAt(i);
  return round + promptNumber - 1;
}

/**
 * The amoeba's fill for a Prompt: the same for everyone, different from the Prompt before,
 * and never orange. `avoid` steps around a neighbouring big shape's fixed fill.
 */
export function promptFill(
  place: PromptPlace,
  { avoid = [] }: { avoid?: readonly ShapeFill[] } = {},
): ShapeFill {
  return shapeFill(seedOf(place), { avoid });
}

/**
 * The fill of the one coloured accent beside the amoeba: unlike the amoeba's, and never pink,
 * so the amoeba stays the only pink shape when it is pink.
 */
export function promptAccentFill(
  place: PromptPlace,
  { avoid = [] }: { avoid?: readonly ShapeFill[] } = {},
): ShapeFill {
  return shapeFill(seedOf(place) + 2, {
    pinkOnScreen: true,
    avoid: [...avoid, promptFill(place, { avoid })],
  });
}
