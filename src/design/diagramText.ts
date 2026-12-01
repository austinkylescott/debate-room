// Text inside a diagram (the Spectrum orbit, Middle Ground's atoms, the Surrounded atom,
// the Floor dial) is sized apart from the drawing. An SVG with a viewBox scales its text
// along with everything else, so text set at 12 drawing units renders at 11px when the
// drawing is 92% of its design width. Each size here is what the text renders at, never
// less: the drawing's text grows in drawing units as the drawing shrinks (DESIGN.md's
// 12px Floor Rule). lib/useDiagram.ts measures the drawing and applies these.

/** Rendered sizes, in CSS px, for every kind of text a diagram draws. */
export const DIAGRAM_TEXT = {
  /** Initials on an electron, and its "+N". */
  initials: 12,
  /** A notch's label, a Side's caption. */
  label: 12,
  /** The number in a raised hand's diamond. */
  hand: 12,
  /** The number in a ball-starburst badge (votes, Round numbers). */
  badge: 12,
  /** A notch's head count. */
  count: 15,
  /** A Mood emoji on an electron. */
  mood: 12,
} as const;

export type DiagramTextKind = keyof typeof DIAGRAM_TEXT;

/**
 * How wide a full-width diagram renders at 390: the 358px content column less a card's
 * 16px padding on each side. Text assumes this width until the drawing is measured, so the
 * first paint on a phone is never below 12px.
 */
export const PHONE_DIAGRAM_WIDTH = 326;

/**
 * Drawing units per rendered CSS px for text, never under 1: text keeps its design size
 * on a drawing at full width or wider, and grows in drawing units on a narrower one.
 * Before the drawing is measured (rendered 0), it's taken to be at its phone width.
 */
export function textUnit(viewWidth: number, renderedWidth: number): number {
  const width = renderedWidth > 0 ? renderedWidth : Math.min(viewWidth, PHONE_DIAGRAM_WIDTH);
  return Math.max(1, viewWidth / width);
}

/** What `px` of diagram text renders at, in CSS px, on a drawing this wide. */
export function renderedPx(px: number, viewWidth: number, renderedWidth: number): number {
  return px * textUnit(viewWidth, renderedWidth) * (renderedWidth / viewWidth);
}

/** The custom properties a diagram's root carries: the unit, and each size in drawing units. */
export function diagramTextVars(viewWidth: number, renderedWidth: number): Record<string, string> {
  const unit = textUnit(viewWidth, renderedWidth);
  const vars: Record<string, string> = { "--dr-text-unit": unit.toFixed(4) };
  for (const [kind, px] of Object.entries(DIAGRAM_TEXT)) {
    vars[`--dr-text-${kind}`] = `${(px * unit).toFixed(2)}px`;
  }
  return vars;
}
