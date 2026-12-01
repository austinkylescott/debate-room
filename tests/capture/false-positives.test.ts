import { describe, expect, it } from "vite-plus/test";
import {
  falsePositive,
  isLifted,
  lastCompound,
  passesOverSvgFill,
  summarize,
  type Layer,
  type Rgba,
  type TextStyle,
} from "./false-positives.ts";

describe("the lift", () => {
  it.each([
    "section.card",
    "section.card.stage",
    "section.card:nth-of-type(3)",
    "div.dr-card",
    "div.dr-card--raised",
    "button.primary",
    "div.stack > button.primary",
    "div.dr-toast",
    "div.dr-dialog",
  ])("is tagged on %s", (selector) => {
    expect(falsePositive("hard-offset-shadow", selector)).toMatch(/lift/);
  });

  it.each([
    "span.tag",
    "div.scorecard",
    ".dr-card__body",
    "section.card > span.tag",
    "section.card span",
    "a.primary",
    "div.dr-toast + div.badge",
  ])("is left for a look on %s", (selector) => {
    expect(falsePositive("hard-offset-shadow", selector)).toBeUndefined();
  });

  it("reads only the last compound selector", () => {
    expect(lastCompound("div.stack > button.primary")).toBe("button.primary");
    expect(lastCompound("section.card")).toBe("section.card");
    expect(isLifted("section.card ~ p")).toBe(false);
  });
});

describe("other rules", () => {
  it("tags low contrast only when the page facts say it passes over an SVG fill", () => {
    expect(falsePositive("low-contrast", "p.label", { overSvgFill: true })).toMatch(/SVG/);
    expect(falsePositive("low-contrast", "p.label", { overSvgFill: false })).toBeUndefined();
    expect(falsePositive("low-contrast", "p.label")).toBeUndefined();
  });

  it("tags a kicker above a heading only on p.eyebrow", () => {
    expect(falsePositive("kicker-above-heading", "p.eyebrow")).toMatch(/house pattern/);
    expect(falsePositive("kicker-above-heading", "header > p.eyebrow")).toMatch(/house pattern/);
    expect(falsePositive("kicker-above-heading", "p.eyebrow > span")).toBeUndefined();
    expect(falsePositive("kicker-above-heading", "p.lede")).toBeUndefined();
  });

  it("never tags other rules", () => {
    expect(falsePositive("tiny-text", "section.card", { overSvgFill: true })).toBeUndefined();
  });
});

describe("passesOverSvgFill", () => {
  const rgba = (r: number, g: number, b: number, a = 1): Rgba => ({ r, g, b, a });
  const cream = rgba(251, 241, 220);
  const ink = rgba(20, 20, 40);
  const grey = rgba(150, 150, 150);
  const text = (color: Rgba, sizePx = 14, weight = 400): TextStyle => ({ color, sizePx, weight });
  const self: Layer = { kind: "self" };
  const shape = (fill: Rgba): Layer => ({ kind: "svg-shape", fill });
  const box = (background: Rgba, image = false): Layer => ({ kind: "box", background, image });
  const clear = rgba(0, 0, 0, 0);

  it("passes dark text straight over a light filled shape", () => {
    expect(passesOverSvgFill(text(ink), [self, shape(cream), box(ink)])).toBe(true);
  });

  it("looks past transparent boxes and unfilled shapes to the fill", () => {
    expect(passesOverSvgFill(text(ink), [self, self, box(clear), shape(clear), shape(cream)])).toBe(
      true,
    );
  });

  it("stays open when the text fails contrast against the fill", () => {
    expect(passesOverSvgFill(text(grey), [self, shape(cream)])).toBe(false);
  });

  it("uses 3:1 for large and bold-large text, 4.5:1 otherwise", () => {
    // ~3.3:1 against cream: fails as body text, passes at 24px or 19px bold.
    const mid = rgba(130, 120, 110);
    expect(passesOverSvgFill(text(mid), [shape(cream)])).toBe(false);
    expect(passesOverSvgFill(text(mid, 24), [shape(cream)])).toBe(true);
    expect(passesOverSvgFill(text(mid, 19, 700), [shape(cream)])).toBe(true);
    expect(passesOverSvgFill(text(mid, 19, 400), [shape(cream)])).toBe(false);
  });

  it("stays open when something opaque sits between the text and the shape", () => {
    expect(passesOverSvgFill(text(ink), [self, box(ink), shape(cream)])).toBe(false);
    expect(passesOverSvgFill(text(ink), [self, box(clear, true), shape(cream)])).toBe(false);
  });

  it("stays open when the only shape is the text element or inside it", () => {
    expect(passesOverSvgFill(text(ink), [self, self])).toBe(false);
  });

  it("stays open with no shape at all", () => {
    expect(passesOverSvgFill(text(ink), [self, box(clear)])).toBe(false);
  });

  it("makes a translucent fill pass over both black and white", () => {
    expect(passesOverSvgFill(text(ink), [shape(rgba(251, 241, 220, 0.4))])).toBe(false);
    expect(passesOverSvgFill(text(ink), [shape(rgba(251, 241, 220, 0.95))])).toBe(true);
  });
});

describe("summarize", () => {
  it("groups by rule and selector, counting repeats", () => {
    const out = summarize([
      { antipattern: "hard-offset-shadow", selector: "section.card" },
      { antipattern: "hard-offset-shadow", selector: "section.card" },
      { antipattern: "low-contrast", selector: "text.label" },
    ]);
    expect(out).toEqual([
      {
        rule: "hard-offset-shadow",
        selector: "section.card",
        count: 2,
        fp: "DESIGN.md lift: the flat offset is the house shadow",
      },
      { rule: "low-contrast", selector: "text.label", count: 1 },
    ]);
  });

  it("asks the page for facts once per group", () => {
    const asked: string[] = [];
    const out = summarize(
      [
        { antipattern: "low-contrast", selector: "p.a" },
        { antipattern: "low-contrast", selector: "p.a" },
      ],
      (f) => {
        asked.push(f.selector!);
        return { overSvgFill: true };
      },
    );
    expect(asked).toEqual(["p.a"]);
    expect(out[0].fp).toBeDefined();
  });
});
