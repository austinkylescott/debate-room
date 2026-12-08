// Never-Red (DESIGN.md): nothing reads as red in either theme, and a screen carries at most one
// pink. Light spicy is a pink-rose, not crimson, and a field's own error is ink.
import { describe, expect, it } from "vite-plus/test";
import roomPage from "../pages/RoomPage.vue?raw";
import promptPicker from "../components/PromptPicker.vue?raw";
import css from "./tokens.css?raw";
import fieldCss from "./components/field.css?raw";

const light = css.match(/\[data-theme="light"\] \{([^}]*)\}/)?.[1] ?? "";
const token = (name: string) =>
  light.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1] ?? "";

const channels = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
const luminance = (value: string) => {
  const [r = 0, g = 0, b = 0] = channels(value).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hue = (value: string) => {
  const [r = 0, g = 0, b = 0] = channels(value);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
};

describe("Never-Red in the light theme", () => {
  const spicy = token("--spicy");

  it("light spicy is pink-rose, not crimson or rust", () => {
    expect(spicy).not.toBe("");
    expect(hue(spicy)).toBeGreaterThanOrEqual(315);
    expect(hue(spicy)).toBeLessThanOrEqual(340);
  });

  it("light spicy holds AA on every ground", () => {
    for (const ground of ["--surface", "--ground", "--raised"]) {
      expect(contrast(spicy, token(ground))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("a field's error is spicy, edge and message", () => {
    const message = fieldCss
      .match(/\.field__error \{[^}]*\}/g)
      ?.find((rule) => /color:/.test(rule));
    expect(message).toContain("color: var(--spicy)");
    expect(fieldCss).toMatch(/\[aria-invalid="true"\] \{[^}]*border-color: var\(--spicy\)/);
  });

  it("a focused invalid field lets the focus ring lead", () => {
    expect(fieldCss).toMatch(/\[aria-invalid="true"\]:focus-visible \{/);
  });

  it("Cancel the Room is an ink link, leaving the pink to a field's error", () => {
    expect(roomPage).toMatch(/<button type="button" class="link" @click="cancelRoom">/);
  });

  it("a saved Prompt's Forget is an ink link too", () => {
    expect(promptPicker).not.toMatch(/class="link danger"/);
    expect(promptPicker).toMatch(/class="link"\s+:aria-label="`Forget/);
  });
});
