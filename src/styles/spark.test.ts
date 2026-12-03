// The Spark Rule (DESIGN.md): burnt orange means "your move" and nothing else. Every rule in
// the component stylesheets that paints the spark is one of the sanctioned uses DESIGN.md
// lists, so a new orange thing on the Stage has to be argued for there first.
import { describe, expect, it } from "vite-plus/test";

const sheets = import.meta.glob<string>("./components/*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Each sanctioned use, by the selector that paints it. */
const SANCTIONED: Record<string, string> = {
  "button.primary": "the page's one primary action",
  '.spectrum [data-slot="slider-thumb"]': "your position, while placing it is your move",
  ".mood-check-in.is-your-move .dr-timer-bar__stripe": "the Check-in, while it waits on you",
  ".dr-orbit__star": "your own notch",
  ".dr-orbit__notch.is-crossed .dr-orbit__burst": "the notch your own move just crossed",
  ".dr-electron.is-speaking .dr-electron__dot": "whoever has the Floor",
  ".dr-atom-electron__speaking": "whoever has the Floor, on a diagram",
  ".dr-tag--live,\n.dr-tag--revealed": "the Live and Revealed pills",
  ".dr-glyph.is-primary": "a shape that means your move (shapeFill's yourMove)",
};

/** Every rule that paints the spark: its selector, comments dropped. */
function sparkSelectors(): string[] {
  return Object.values(sheets).flatMap((css) =>
    [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body = ""]) => /var\(--primary(?:-text)?\)/.test(body))
      .map(([, selector = ""]) => selector.trim()),
  );
}

describe("the Spark Rule", () => {
  it("paints the spark only on the uses DESIGN.md sanctions", () => {
    expect(sparkSelectors().sort()).toEqual(Object.keys(SANCTIONED).sort());
  });

  it("keeps the Timer, the Surrounded bond and host notices off the spark", () => {
    const painted = sparkSelectors().flatMap((selector) =>
      selector.split(",").map((s) => s.trim()),
    );
    for (const selector of [
      ".dr-timer__arc",
      ".dr-timer__keyline",
      ".dr-timer-bar__stripe",
      ".dr-atoms__bond",
      ".dr-notice--host",
    ])
      expect(painted).not.toContain(selector);
  });
});
