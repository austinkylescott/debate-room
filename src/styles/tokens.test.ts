// The app's tokens are DESIGN.md's (owned by the impeccable skill): every value in
// its frontmatter reaches the theme it belongs to, so neither file can drift alone.
// Keys ending in -light are the light theme; the rest are dark, the default. The
// lift shadow lives in the sidecar, .impeccable/design.json, because the DESIGN.md
// schema has no shadow group.
import { describe, expect, it } from "vite-plus/test";
import sidecar from "../../.impeccable/design.json";
import designMd from "../../DESIGN.md?raw";
import css from "./tokens.css?raw";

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

describe("theme tokens", () => {
  it("defines dark as the default, and light for the OS preference and for data-theme", () => {
    expect(dark).toBeDefined();
    expect(lightByPreference).toBeDefined();
    expect(lightByChoice).toBeDefined();
    expect(css).toMatch(/@media \(prefers-color-scheme: light\)/);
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
      (name) => name !== "--lift" && !documented.has(name),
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
