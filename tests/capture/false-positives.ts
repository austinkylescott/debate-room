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
  /** The text's centre sits over a filled SVG shape (a stage shape, an orbit, an atom). */
  overSvgFill?: boolean;
}

/** One line of a scan: a rule on a selector, how often, and why it's a false positive if it is. */
export interface Finding {
  rule: string;
  selector: string;
  count: number;
  fp?: string;
}

/** Elements that wear DESIGN.md's lift (or a button's ink offset) by design. */
const LIFTED =
  /(^|[\s>+~])(section|div|article|li)?\.(card|dr-card)\b|\.dr-card(__|\b)|button\.primary\b|\.dr-toast\b|\.dr-dialog\b/;

/** Why a finding is a known false positive, or undefined when it needs a look. */
export function falsePositive(rule: string, selector: string, facts: PageFacts = {}) {
  if (rule === "hard-offset-shadow" && LIFTED.test(selector))
    return "DESIGN.md lift: the flat offset is the house shadow";
  if (rule === "low-contrast" && facts.overSvgFill)
    return "text sits over an SVG shape fill the detector can't see";
  if (rule === "kicker-above-heading" && /\bp\.eyebrow\b/.test(selector))
    return "p.eyebrow above a heading is the house pattern";
  return undefined;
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
