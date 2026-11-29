// Text inside a diagram (the Spectrum orbit, Middle Ground's atoms, the Surrounded atom,
// the Floor dial) is sized apart from the drawing. An SVG with a viewBox scales its text
// along with everything else, so text set at 12 drawing units renders at 11px when the
// drawing is 92% of its design width. Each size here is what the text renders at, never
// less: the drawing's text grows in drawing units as the drawing shrinks (DESIGN.md's
// 12px Floor Rule). useDiagramText.ts measures the drawing and applies these.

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
 * Drawing units per rendered CSS px for text, never under 1: text keeps its design size
 * on a drawing at full width or wider, and grows in drawing units on a narrower one.
 * Before the drawing is measured (rendered 0), the design size.
 */
export function textUnit(viewWidth: number, renderedWidth: number): number {
  if (!(renderedWidth > 0)) return 1;
  return Math.max(1, viewWidth / renderedWidth);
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
