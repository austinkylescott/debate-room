// What the redesign has reached so far. The checks the old screens can't pass yet
// (targets, names, flat shapes, the strict focus ring) look only at elements that
// match one of these selectors, or sit inside one. Each component issue appends
// the selectors for what it restyled, in the same PR, so its checks start
// running. Never remove an entry to make a check pass: fix the component.
//
// Anything can also opt in from the markup with a `data-redesigned` attribute.

export interface RedesignedEntry {
  selector: string;
  /** The issue that redesigned it. */
  issue: string;
}

export const REDESIGNED: RedesignedEntry[] = [
  { selector: "[data-redesigned]", issue: "#54" },
  { selector: ".field", issue: "#57" },
  { selector: ".choice", issue: "#57" },
  // Interactive cards. Card containers (.dr-card) aren't listed: they hold other
  // components' controls (old link buttons, selects) that their own issues
  // restyle. The cards check (harness/checks.ts) covers the cards themselves,
  // on every screen.
  { selector: "button.dr-card", issue: "#58" },
  { selector: "a.dr-card", issue: "#58" },
  { selector: ".theme-toggle", issue: "#67" },
  { selector: ".dr-electron", issue: "#61" },
  { selector: ".dr-toast", issue: "#60" },
  { selector: ".dr-notice", issue: "#60" },
  { selector: ".dr-moods", issue: "#62" },
  { selector: ".mood-check-in", issue: "#62" },
  { selector: ".dr-mood-inline", issue: "#62" },
  { selector: ".dr-orbit", issue: "#64" },
  { selector: ".dr-zone", issue: "#64" },
  { selector: ".dr-stage-status", issue: "#64" },
  { selector: ".dr-select", issue: "#59" },
  { selector: ".dr-menu", issue: "#59" },
  { selector: ".dr-dialog", issue: "#59" },
  { selector: ".dr-atoms", issue: "#65" },
  // Buttons (#55), Tags (#56) and Timers (#63), registered in #74. Tags and
  // timers aren't controls, so targets don't apply to them, and no tag holds a
  // name yet. The tags check (harness/checks.ts) covers every tag, on every screen.
  { selector: "button", issue: "#55" },
  { selector: ".dr-tag", issue: "#56" },
  { selector: ".dr-timer-wrap", issue: "#63" },
];

export const REDESIGNED_SELECTORS = REDESIGNED.map((entry) => entry.selector);
