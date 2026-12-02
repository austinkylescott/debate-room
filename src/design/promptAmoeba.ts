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

/** A Prompt id's seed: its number ("pr12" is 12), so Prompts added together differ in turn. */
function seedOf(id: string): number {
  const number = id.match(/\d+$/)?.[0];
  if (number) return Number(number);
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return sum;
}

/**
 * The amoeba's fill for a Prompt: the same for everyone, different from the Prompt before,
 * and never orange. `avoid` steps around a neighbouring big shape's fixed fill.
 */
export function promptFill(id: string, { avoid = [] }: { avoid?: readonly ShapeFill[] } = {}) {
  return shapeFill(seedOf(id), { avoid });
}

/**
 * The fill of the one coloured accent beside the amoeba: unlike the amoeba's, and never pink,
 * so the amoeba stays the only pink shape when it is pink.
 */
export function promptAccentFill(
  id: string,
  { avoid = [] }: { avoid?: readonly ShapeFill[] } = {},
): ShapeFill {
  return shapeFill(seedOf(id) + 2, {
    pinkOnScreen: true,
    avoid: [...avoid, promptFill(id, { avoid })],
  });
}
