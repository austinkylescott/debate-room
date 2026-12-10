// The app's tokens are DESIGN.md's (owned by the impeccable skill): every value in
// its frontmatter reaches the theme it belongs to, so neither file can drift alone.
// Keys ending in -light are the light theme; the rest are dark, the default. The
// lift shadow and the dialog scrim live in the sidecar, .impeccable/design.json, because
// the DESIGN.md schema has no shadow or overlay group.
import { describe, expect, it } from "vite-plus/test";
import sidecar from "../../.impeccable/design.json";
import designFullMd from "../../.impeccable/design-full.md?raw";
import designMd from "../../DESIGN.md?raw";
import css from "./tokens.css?raw";

// DESIGN.md is compacted into a map; its full text keeps the same frontmatter.
const frontmatterBlock = (md: string) => md.split(/^---$/m)[1] ?? "";

/** One top-level group of DESIGN.md's frontmatter, as flat `key: value` pairs (nested keys joined by "."). */
function frontmatter(group: string): Map<string, string> {
  const yaml = designMd.split(/^---$/m)[1] ?? "";
  const found = new Map<string, string>();
  let inGroup = false;
  let parent = "";
  for (const line of yaml.split("\n")) {
    if (/^\S/.test(line)) {
      inGroup = line.startsWith(`${group}:`);
      continue;
    }
    if (!inGroup) continue;
    const [, indent = "", key = "", raw = ""] = line.match(/^( +)([\w-]+):\s*(.*)$/) ?? [];
    if (!key) continue;
    const value = raw.replace(/^"(.*)"$/, "$1");
    if (indent.length === 2) parent = key;
    if (value) found.set(indent.length === 2 ? key : `${parent}.${key}`, value);
  }
  return found;
}

const colors = frontmatter("colors");
const darkColors = [...colors].filter(([name]) => !name.endsWith("-light"));

// Selector (whitespace-normalised) → its custom properties.
function rules(source: string): Map<string, Map<string, string>> {
  const found = new Map<string, Map<string, string>>();
  const plain = source.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector = "", body = ""] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const props = new Map<string, string>();
    for (const [, name = "", value = ""] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      props.set(name, value.trim().replace(/\s+/g, " "));
    }
    found.set(
      selector
        .trim()
        .replace(/\s*,\s*/g, ", ")
        .replace(/\s+/g, " "),
      props,
    );
  }
  return found;
}

const themes = rules(css);
const dark = themes.get(':root, [data-theme="dark"]');
const lightByPreference = themes.get(':root:not([data-theme="dark"])');
const lightByChoice = themes.get('[data-theme="light"]');
const shared = themes.get(":root");

const lower = (value: string) => value.toLowerCase();

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
function luminance([r = 0, g = 0, b = 0]: number[]): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("theme tokens", () => {
  it("defines dark as the default, and light for the OS preference and for data-theme", () => {
    expect(dark).toBeDefined();
    expect(lightByPreference).toBeDefined();
    expect(lightByChoice).toBeDefined();
    expect(css).toMatch(/@media \(prefers-color-scheme: light\)/);
  });

  it("keeps DESIGN.md's full text on the same frontmatter as its map", () => {
    expect(frontmatterBlock(designFullMd)).toBe(frontmatterBlock(designMd));
  });

  it("finds DESIGN.md's colours", () => {
    expect(darkColors.length).toBeGreaterThan(10);
  });

  it.each(darkColors)("gives --%s its dark and light values", (name, value) => {
    const light = colors.get(`${name}-light`);
    expect(light, `DESIGN.md has no ${name}-light`).toBeDefined();
    expect(dark?.get(`--${name}`)).toBe(lower(value));
    expect(lightByPreference?.get(`--${name}`)).toBe(lower(light ?? ""));
    expect(lightByChoice?.get(`--${name}`)).toBe(lower(light ?? ""));
  });

  it("defines no colour that DESIGN.md doesn't", () => {
    const documented = new Set(darkColors.map(([name]) => `--${name}`));
    const extra = [...(dark?.keys() ?? [])].filter(
      (name) => !["--lift", "--scrim"].includes(name) && !documented.has(name),
    );
    expect(extra).toEqual([]);
  });

  it("gives the lift shadow its value in each theme", () => {
    const lift = sidecar.extensions.shadows.find((shadow) => shadow.name === "lift")?.value;
    if (typeof lift !== "object")
      throw new Error("The sidecar's lift needs a dark and a light value");
    expect(dark?.get("--lift")).toBe(lift.dark);
    expect(lightByPreference?.get("--lift")).toBe(lift.light);
    expect(lightByChoice?.get("--lift")).toBe(lift.light);
  });
});

describe("text on a shape", () => {
  const fills = ["mustard", "teal", "avocado", "pink", "sky", "primary"];
  const cases = fills.flatMap((fill) => [
    [fill, "dark", colors.get(fill), colors.get(`on-${fill}`)],
    [fill, "light", colors.get(`${fill}-light`), colors.get(`on-${fill}-light`)],
  ]);

  it.each(cases)("reads at 4.5:1 on %s in the %s theme", (_fill, _theme, fill, on) => {
    expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
    expect(contrast(on ?? "", fill ?? "")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the print layer", () => {
  const ground = { dark: colors.get("ground") ?? "", light: colors.get("ground-light") ?? "" };
  const lift = sidecar.extensions.shadows.find((shadow) => shadow.name === "lift")?.value;
  const scrim = sidecar.extensions.overlays.find((overlay) => overlay.name === "scrim")?.value;

  it.each(["dark", "light"] as const)("lifts a card clearly off the %s ground", (theme) => {
    if (typeof lift !== "object")
      throw new Error("The sidecar's lift needs a dark and a light value");
    const offset = lift[theme].match(/#[0-9a-f]{6}/i)?.[0] ?? "";
    expect(contrast(offset, ground[theme])).toBeGreaterThanOrEqual(1.5);
  });

  it("gives the dialog scrim its value in each theme", () => {
    expect(scrim).toBeDefined();
    expect(dark?.get("--scrim")).toBe(scrim?.dark);
    expect(lightByPreference?.get("--scrim")).toBe(scrim?.light);
    expect(lightByChoice?.get("--scrim")).toBe(scrim?.light);
  });

  it.each(["dark", "light"] as const)("dims the %s page under a dialog", (theme) => {
    const [r = 0, g = 0, b = 0, alpha = 1] = (scrim?.[theme].match(/[\d.]+/g) ?? []).map(Number);
    const page = rgb(ground[theme]);
    const dimmed = page.map((channel, i) => [r, g, b][i]! * alpha + channel * (1 - alpha));
    expect(luminance(dimmed)).toBeLessThan(luminance(page) / 2);
  });
});

describe("ink strokes (orbits, spines, the atom emblem)", () => {
  it.each([
    ["dark", ""],
    ["light", "-light"],
  ])("hold 3:1 on every ground layer in the %s theme", (_, suffix) => {
    const ink = colors.get(`ink${suffix}`) ?? "";
    for (const layer of ["ground", "surface", "raised"]) {
      expect(contrast(ink, colors.get(`${layer}${suffix}`) ?? "")).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("the Live pill's teal edge", () => {
  it.each([
    ["dark", ""],
    ["light", "-light"],
  ])("holds 3:1 on its raised fill in the %s theme", (_, suffix) => {
    const edge = colors.get(`teal-edge${suffix}`) ?? "";
    expect(contrast(edge, colors.get(`raised${suffix}`) ?? "")).toBeGreaterThanOrEqual(3);
  });
});

describe("shared tokens", () => {
  it.each([...frontmatter("spacing"), ...frontmatter("rounded")])(
    "sets --%s to %s",
    (name, value) => {
      expect(shared?.get(`--${name}`)).toBe(value);
    },
  );

  it("sets the display and body font families", () => {
    const type = frontmatter("typography");
    expect(shared?.get("--font-display")).toBe(type.get("prompt.fontFamily"));
    expect(shared?.get("--font-body")).toBe(type.get("body-text.fontFamily"));
  });
});
