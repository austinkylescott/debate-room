// The mechanical rules of CODING_STANDARDS.md, checked over src/ so a reviewer doesn't have to.
// Comments are stripped first: they may name a rule ("No role="alert"") or an issue (#102).
// Where old code still breaks a rule, the file is in a baseline with its count. Lower a count
// when you clean a file up; raise one only on purpose, so the diff shows it to a reviewer.
import { describe, expect, it } from "vite-plus/test";

// Read as text. Vitest stubs CSS out unless vite.config.ts's test.css.include names it.
const raw = import.meta.glob<string>(["./**/*.vue", "./**/*.css"], {
  query: "?raw",
  import: "default",
  eager: true,
});

function strip(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

const all = Object.entries(raw).map(([path, text]) => ({
  file: path.replace(/^\.\//, ""),
  text: strip(text),
}));
const vue = all.filter(({ file }) => file.endsWith(".vue"));
const styles = all.filter(({ file }) => file !== "styles/tokens.css");

/** Files whose count of `pattern` matches is above their baseline (absent means 0), or below it. */
function overBaseline(
  sources: { file: string; text: string }[],
  count: (text: string) => number,
  baseline: Record<string, number>,
) {
  const over: string[] = [];
  const stale: string[] = [];
  for (const { file, text } of sources) {
    const n = count(text);
    const allowed = baseline[file] ?? 0;
    if (n > allowed) over.push(`${file}: ${n} (baseline ${allowed})`);
    if (n < allowed) stale.push(`${file}: ${n}, lower its baseline from ${allowed}`);
  }
  return { over, stale };
}

it("reads every file as text", () => {
  const empty = Object.entries(raw)
    .filter(([, text]) => !text.trim())
    .map(([path]) => path);
  expect(empty, "add the file to test.css.include in vite.config.ts").toEqual([]);
});

describe("Look", () => {
  it("styles use tokens, never raw colours", () => {
    const raw = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g;
    const found = styles.flatMap(({ file, text }) =>
      (text.match(raw) ?? []).map((colour) => `${file}: ${colour}`),
    );
    expect(found, "use a custom property from src/styles/tokens.css").toEqual([]);
  });

  it("every file that animates has a reduced-motion alternative", () => {
    const moves = /\b(?:animation|transition)\s*:\s*(?!\s|none\b)/;
    const found = styles
      .filter(({ text }) => moves.test(text) && !text.includes("prefers-reduced-motion"))
      .map(({ file }) => file);
    expect(found, "add a still or 150ms-fade @media (prefers-reduced-motion: reduce)").toEqual([]);
  });

  it("no new uses of the legacy .card and .stack classes", () => {
    // Static class="…" and bound :class="…"; new layout uses .dr-* BEM names.
    const legacy = (text: string) =>
      [...text.matchAll(/:?class="([^"]*)"/g)].filter(([, names]) =>
        /\b(card|stack)\b/.test(names ?? ""),
      ).length;
    const { over, stale } = overBaseline(vue, legacy, {
      "components/EdgeState.vue": 1,
      "components/FloorPanel.vue": 1,
      "components/HostPinForm.vue": 1,
      "components/HostUpNext.vue": 2,
      "components/LineupEditor.vue": 2,
      "components/LineupPreview.vue": 1,
      "components/MiddleGroundStage.vue": 2,
      "components/MoodPanel.vue": 1,
      "components/PromptPicker.vue": 2,
      "components/RecapEndCard.vue": 1,
      "components/RecapPanel.vue": 1,
      "components/RoomSettings.vue": 1,
      "components/RoundCard.vue": 1,
      "components/SpectrumStage.vue": 2,
      "components/SurroundedStage.vue": 3,
      "components/WaitingRoomCard.vue": 1,
      "pages/HomePage.vue": 3,
      "pages/RoomPage.vue": 6,
      "pages/ShapesPage.vue": 5,
    });
    expect(over, "use a .dr-* class in src/styles/components/").toEqual([]);
    expect(stale).toEqual([]);
  });
});

describe("Behaviour", () => {
  it("form controls are built on UI SDK, not native elements", () => {
    // ADR 0003: selects, checkboxes, radios, fields and dialogs are UI SDK. Plain buttons stay
    // native. TextField.vue is the one wrapper around UI SDK's Input.
    const native = /<(select|input|textarea|dialog)\b/g;
    const found = vue
      .filter(({ file }) => file !== "components/TextField.vue")
      .flatMap(({ file, text }) => (text.match(native) ?? []).map((tag) => `${file}: ${tag}`));
    expect(found, "build it on @ui-sdk/vue (ADR 0003)").toEqual([]);
  });

  it("no new live regions beside UI SDK's announcer", () => {
    // A new role="alert", role="status" or aria-live usually doubles FieldError or announce().
    // If one is deliberate, raise its baseline here so the diff shows it to a reviewer.
    const live = (text: string) => (text.match(/role="(?:alert|status)"|aria-live=/g) ?? []).length;
    const { over, stale } = overBaseline(vue, live, {
      "components/FloorPanel.vue": 1,
      "components/HostPinForm.vue": 1,
      "components/SurroundedAtom.vue": 1,
      "components/Timer.vue": 1,
      "pages/HomePage.vue": 1,
      "pages/RoomPage.vue": 4,
    });
    expect(over, "announce through announce() from @ui-sdk/core or FieldError").toEqual([]);
    expect(stale).toEqual([]);
  });
});
