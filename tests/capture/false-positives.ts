// Tags `impeccable detect` findings this app makes on purpose, so a scan reads as
// "what's left to look at" instead of the same known noise every time. Used by
// scan.ts; see tests/capture/README.md.

/** One raw finding from `impeccable detect --json`. */
export interface RawFinding {
  antipattern: string;
  selector?: string;
}

/** What the live page says about one finding's element(s), gathered by scan.ts. */
export interface PageFacts {
  /**
   * Every element the selector matches is text painted straight over a filled SVG shape
   * (a stage shape, an orbit, an atom) and passes WCAG AA against that fill: see
   * passesOverSvgFill.
   */
  overSvgFill?: boolean;
}

/** One line of a scan: a rule on a selector, how often, and why it's a false positive if it is. */
export interface Finding {
  rule: string;
  selector: string;
  count: number;
  fp?: string;
}

/** The last compound selector: `div.stack > button.primary` → `button.primary`. */
export function lastCompound(selector: string) {
  const parts = selector.trim().split(/\s*[\s>+~]\s*/);
  return parts[parts.length - 1] ?? "";
}

/** The element itself wears DESIGN.md's lift (or a primary button's ink offset) by design. */
export function isLifted(selector: string) {
  const compound = lastCompound(selector);
  const tag = /^[a-z][\w-]*/i.exec(compound)?.[0].toLowerCase() ?? "";
  const classes = [...compound.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  return classes.some(
    (c) =>
      c === "card" ||
      c === "dr-card" ||
      c.startsWith("dr-card--") ||
      c === "dr-toast" ||
      c === "dr-dialog" ||
      (c === "primary" && tag === "button"),
  );
}

/** Why a finding is a known false positive, or undefined when it needs a look. */
export function falsePositive(rule: string, selector: string, facts: PageFacts = {}) {
  if (rule === "hard-offset-shadow" && isLifted(selector))
    return "DESIGN.md lift: the flat offset is the house shadow";
  if (rule === "low-contrast" && facts.overSvgFill)
    return "text sits over an SVG shape fill the detector can't see, and passes AA against it";
  if (rule === "kicker-above-heading" && lastCompound(selector) === "p.eyebrow")
    return "p.eyebrow above a heading is the house pattern";
  return undefined;
}

/** A colour as 0–255 channels and 0–1 alpha. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * One element under the text's centre, top first, as elementsFromPoint returns them:
 * the text element or something inside it (`self`), a filled SVG shape, or any other box.
 */
export type Layer =
  | { kind: "self" }
  | { kind: "svg-shape"; fill: Rgba }
  | { kind: "box"; background: Rgba; image: boolean };

export interface TextStyle {
  color: Rgba;
  sizePx: number;
  weight: number;
}

function luminance({ r, g, b }: Rgba) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/** `top` painted over an opaque `bottom`. */
function over(top: Rgba, bottom: Rgba): Rgba {
  const mix = (t: number, b: number) => t * top.a + b * (1 - top.a);
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 };
}

export function contrast(a: Rgba, b: Rgba) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG AA: 3:1 for large text (≥24px, or ≥18.66px bold), else 4.5:1. */
export function aaRatio({ sizePx, weight }: TextStyle) {
  return sizePx >= 24 || (sizePx >= 18.66 && weight >= 700) ? 3 : 4.5;
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

/**
 * True only when the first painted thing under the text (past the text element itself
 * and anything transparent) is an SVG shape with a visible fill, and the text passes AA
 * against that fill. A translucent fill must pass over both black and white, since what
 * shows through it is unknown.
 */
export function passesOverSvgFill(text: TextStyle, layers: Layer[]) {
  for (const layer of layers) {
    if (layer.kind === "self") continue;
    if (layer.kind === "box") {
      if (layer.background.a === 0 && !layer.image) continue;
      return false;
    }
    if (layer.fill.a === 0) continue;
    const backdrops =
      layer.fill.a === 1 ? [layer.fill] : [BLACK, WHITE].map((b) => over(layer.fill, b));
    return backdrops.every((bg) => contrast(over(text.color, bg), bg) >= aaRatio(text));
  }
  return false;
}

/** Groups findings by (rule, selector) and tags the known false positives. */
export function summarize(
  raw: RawFinding[],
  factsFor: (finding: RawFinding) => PageFacts = () => ({}),
): Finding[] {
  const groups = new Map<string, Finding>();
  for (const f of raw) {
    const selector = f.selector ?? "";
    const key = `${f.antipattern}\u0000${selector}`;
    const group = groups.get(key);
    if (group) {
      group.count++;
      continue;
    }
    const fp = falsePositive(f.antipattern, selector, factsFor(f));
    groups.set(key, { rule: f.antipattern, selector, count: 1, ...(fp ? { fp } : {}) });
  }
  return [...groups.values()];
}
