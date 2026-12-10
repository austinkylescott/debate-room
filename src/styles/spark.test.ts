// The Spark Rule (DESIGN.md): burnt orange means "your move" and nothing else. This reads every
// stylesheet and every component under src/ (each .css file, each .vue file's <style> blocks,
// nested rules included, and any spark a .vue file's template or script names outside them)
// and checks that each place the spark is painted is one of the uses DESIGN.md lists, so a new
// orange thing has to be argued for there first.
import { describe, expect, it } from "vite-plus/test";
import tagCss from "./components/tag.css?raw";

const sources = import.meta.glob<string>("../**/*.{css,vue}", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Each sanctioned use, by the selector that paints it. */
const SANCTIONED: Record<string, string> = {
  "button.primary,\na.dr-pill.primary":
    "the page's one primary action; a.dr-pill.primary: a next step Home, when it's the page's one primary",
  '.spectrum [data-slot="slider-thumb"]': "your position, while placing it is your move",
  ".mood-check-in.is-your-move .dr-timer-bar__stripe": "the Check-in, while it waits on you",
  ".dr-orbit__star": "your own notch",
  ".dr-orbit__notch.is-crossed .dr-orbit__burst": "the notch your own move just crossed",
  ".dr-electron.is-speaking .dr-electron__dot": "whoever has the Floor, on a row or seat",
  ".dr-atom-electron__speaking": "whoever has the Floor, on a diagram",
  ".dr-tag--revealed": "the Revealed pill's edge",
  ".dr-tag--revealed .dr-tag__glyph": "the Revealed pill's sparkle",
  ".dr-glyph.is-primary": "a shape that means your move (shapeFill's yourMove)",
};

const SPARK = /var\(--primary(?:-text)?\)/;

/**
 * Every rule in a stylesheet that paints the spark, by its selector (nested rules by their
 * selectors joined with a space; at-rules like @media are left out of the path).
 */
function sparkRules(css: string): string[] {
  const found = new Set<string>();
  const stack: string[] = [];
  let buffer = "";
  const declaration = () => {
    const selectors = stack.filter((s) => !s.startsWith("@"));
    if (SPARK.test(buffer) && selectors.length) found.add(selectors.join(" "));
    buffer = "";
  };
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      stack.push(buffer.trim());
      buffer = "";
    } else if (char === ";") declaration();
    else if (char === "}") {
      declaration();
      stack.pop();
    } else buffer += char;
  }
  return [...found];
}

/** Every place under src/ that paints the spark. */
function sparkSelectors(): string[] {
  return Object.entries(sources).flatMap(([path, text]) => {
    if (path.endsWith(".css")) return path.endsWith("tokens.css") ? [] : sparkRules(text);
    const styles = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(
      ([, css = ""]) => css,
    );
    const outside = text.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");
    return [
      ...styles.flatMap(sparkRules),
      ...(SPARK.test(outside) ? [`${path} (outside <style>)`] : []),
    ];
  });
}

describe("the Spark Rule", () => {
  it("paints the spark only on the uses DESIGN.md sanctions", () => {
    expect(sparkSelectors().sort()).toEqual(Object.keys(SANCTIONED).sort());
  });

  it("finds the spark in a nested rule and in a component's own <style>", () => {
    expect(sparkRules(".a { color: var(--ink); .b { fill: var(--primary) } }")).toEqual([".a .b"]);
    expect(sparkRules("@media (x) { .c { stroke: var(--primary-text) } }")).toEqual([".c"]);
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

describe("the Live pill", () => {
  it("paints its edge and its dot teal, not the spark", () => {
    expect(tagCss).toMatch(/\.dr-tag--live \{[^}]*var\(--teal-edge\)/);
    expect(tagCss).toMatch(/\.dr-tag--live::before \{[^}]*var\(--teal-edge\)/);
  });
});
