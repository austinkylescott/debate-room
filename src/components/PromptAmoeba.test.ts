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

function amoeba(prompt: { id: string; text: string; spicy: boolean }, avoid?: ShapeFill[]) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return mount(PromptAmoeba, { props: { prompt, avoid }, attachTo: document.body });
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

  it("sets the Prompt at 30/34 with balanced lines", () => {
    amoeba(chill);
    const style = getComputedStyle(heading());
    expect(style.fontSize).toBe("30px");
    expect(style.lineHeight).toBe("34px");
    expect(css).toMatch(/text-wrap:\s*balance/);
  });

  it("holds a Spicy Prompt's amoeba and accents still", () => {
    const wrapper = amoeba(spicy);
    expect(wrapper.find("[data-still]").exists()).toBe(true);
    document.body.innerHTML = "";
    expect(amoeba(chill).find("[data-still]").exists()).toBe(false);
  });

  it("is never filled orange, and its text takes the fill's on- token", () => {
    for (let i = 1; i <= 10; i++) {
      document.body.innerHTML = "";
      const root = amoeba({ ...chill, id: `pr${i}` }).element;
      const fill = fillOf(root);
      expect(fill).toMatch(/^(mustard|teal|avocado|pink|sky)$/);
      expect(inkOf(root)).toBe(`on-${fill}`);
    }
  });

  it("steps around a neighbouring shape's fill", () => {
    for (let i = 1; i <= 10; i++) {
      document.body.innerHTML = "";
      expect(fillOf(amoeba({ ...chill, id: `pr${i}` }, ["avocado"]).element)).not.toBe("avocado");
    }
  });

  it("keeps its shapes out of the accessibility tree", () => {
    amoeba(chill);
    const drawings = [...document.querySelectorAll("svg")];
    expect(drawings.length).toBeGreaterThan(1);
    for (const svg of drawings) expect(svg.getAttribute("aria-hidden")).toBe("true");
  });
});
