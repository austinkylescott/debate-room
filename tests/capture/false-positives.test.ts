import { describe, expect, it } from "vite-plus/test";
import { falsePositive, summarize } from "./false-positives.ts";

describe("falsePositive", () => {
  it.each([
    "section.card",
    "div.dr-card",
    ".dr-card__body",
    "button.primary",
    "div.dr-toast",
    "div.dr-dialog",
  ])("tags the lift on %s", (selector) => {
    expect(falsePositive("hard-offset-shadow", selector)).toMatch(/lift/);
  });

  it("leaves a hard offset shadow on anything else for a look", () => {
    expect(falsePositive("hard-offset-shadow", "span.tag")).toBeUndefined();
    expect(falsePositive("hard-offset-shadow", "div.scorecard")).toBeUndefined();
  });

  it("tags low contrast only when the text sits over an SVG fill", () => {
    expect(falsePositive("low-contrast", "p.label", { overSvgFill: true })).toMatch(/SVG/);
    expect(falsePositive("low-contrast", "p.label", { overSvgFill: false })).toBeUndefined();
    expect(falsePositive("low-contrast", "p.label")).toBeUndefined();
  });

  it("tags a kicker above a heading only on p.eyebrow", () => {
    expect(falsePositive("kicker-above-heading", "p.eyebrow")).toMatch(/house pattern/);
    expect(falsePositive("kicker-above-heading", "p.lede")).toBeUndefined();
  });

  it("never tags other rules", () => {
    expect(falsePositive("tiny-text", "section.card", { overSvgFill: true })).toBeUndefined();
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
