// @vitest-environment jsdom
// The one Prompt amoeba every Format's Stage holds its Prompt in: the Prompt is the Stage's
// heading, a Spicy Prompt is set seriously and holds still, and the fill is never the spark.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { ShapeFill } from "../design/shapes";
import css from "../styles/components/prompt-amoeba.css?raw";
import PromptAmoeba from "./PromptAmoeba.vue";

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

function amoeba(
  prompt: { id: string; text: string; spicy: boolean },
  { promptNumber = 1, avoid }: { promptNumber?: number; avoid?: ShapeFill[] } = {},
) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return mount(PromptAmoeba, {
    props: { prompt, roundId: "r1", promptNumber, avoid },
    attachTo: document.body,
  });
}

const chill = { id: "pr4", text: "Pineapple belongs on pizza", spicy: false };
const spicy = { id: "pr5", text: "Voting should be compulsory", spicy: true };

const heading = () => document.querySelector("h1")!;

/**
 * The value the stylesheet's last top-level rule matching `element` gives `property` (jsdom
 * can't resolve var(), so the cascade is read from the rules; later rules win, as here).
 */
function declared(element: Element, property: string): string | undefined {
  const top = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/@[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  let value: string | undefined;
  for (const [, selector = "", body = ""] of top.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    if (!element.matches(selector.trim())) continue;
    const found = body.match(new RegExp(`(?:^|;|\\s)${property}:\\s*([^;]+);`))?.[1];
    if (found) value = found.trim();
  }
  return value;
}
const fillOf = (root: Element) =>
  (root as HTMLElement).style.getPropertyValue("--prompt-fill").match(/var\(--([\w-]+)\)/)?.[1];
const inkOf = (root: Element) =>
  (root as HTMLElement).style.getPropertyValue("--prompt-ink").match(/var\(--([\w-]+)\)/)?.[1];

/** The drawings that move: the amoeba's outline and the accents behind it. */
const moving = () => [...document.querySelectorAll(".dr-prompt__shape path, .dr-prompt__accent")];

describe("the Prompt amoeba", () => {
  it("holds the Prompt as the Stage's heading", () => {
    amoeba(chill);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(heading().textContent?.trim()).toBe("Pineapple belongs on pizza");
  });

  it("sets a Chill Prompt in Righteous and a Spicy one in Jost 700", () => {
    amoeba(chill);
    expect(declared(heading(), "font-family")).toBe("var(--font-display)");
    expect(declared(heading(), "font-weight")).toBe("400");
    document.body.innerHTML = "";
    amoeba(spicy);
    expect(declared(heading(), "font-family")).toBe("var(--font-body)");
    expect(declared(heading(), "font-weight")).toBe("700");
  });

  it("sets the Prompt at 30/34 with balanced lines, keeping words whole", () => {
    amoeba(chill);
    const style = getComputedStyle(heading());
    expect(style.fontSize).toBe("30px");
    expect(style.lineHeight).toBe("34px");
    expect(declared(heading(), "text-wrap")).toBe("balance");
    expect(declared(heading(), "overflow-wrap")).toBe("normal");
  });

  it("breathes and drifts a Chill Prompt's shapes, and holds a Spicy Prompt's still", () => {
    amoeba(chill);
    const drawings = moving();
    expect(drawings.length).toBeGreaterThan(1);
    for (const drawing of drawings) expect(declared(drawing, "animation")).not.toBe("none");
    document.body.innerHTML = "";
    amoeba(spicy);
    for (const drawing of moving()) expect(declared(drawing, "animation")).toBe("none");
  });

  it("is never filled orange, and its text takes the fill's on- token", () => {
    for (let promptNumber = 1; promptNumber <= 10; promptNumber++) {
      document.body.innerHTML = "";
      const root = amoeba(chill, { promptNumber }).element;
      const fill = fillOf(root);
      expect(fill).toMatch(/^(mustard|teal|avocado|pink|sky)$/);
      expect(inkOf(root)).toBe(`on-${fill}`);
    }
  });

  it("changes fill from one Prompt of the Round to the next", () => {
    const fills = [1, 2, 3].map((promptNumber) => {
      document.body.innerHTML = "";
      return fillOf(amoeba(chill, { promptNumber }).element);
    });
    expect(fills[0]).not.toBe(fills[1]);
    expect(fills[1]).not.toBe(fills[2]);
  });

  it("steps around a neighbouring shape's fill", () => {
    for (let promptNumber = 1; promptNumber <= 10; promptNumber++) {
      document.body.innerHTML = "";
      const root = amoeba(chill, { promptNumber, avoid: ["avocado"] }).element;
      expect(fillOf(root)).not.toBe("avocado");
    }
  });

  it("keeps its shapes out of the accessibility tree", () => {
    amoeba(chill);
    const drawings = [...document.querySelectorAll("svg")];
    expect(drawings.length).toBeGreaterThan(1);
    for (const svg of drawings) expect(svg.getAttribute("aria-hidden")).toBe("true");
  });
});
