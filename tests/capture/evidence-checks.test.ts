import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import {
  addedLines,
  avoidHits,
  avoidWords,
  captureKey,
  checkBudget,
  checkCritiquePaths,
  checkGlossary,
  checkPairs,
  copyIn,
  templateLines,
} from "./evidence-checks.ts";

/** A docs/redesign/<N>/ fixture: { "before/a--390--dark.png": bytes, ... }. */
function fixture(files: Record<string, number | string>) {
  const dir = mkdtempSync(join(tmpdir(), "evidence-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), typeof content === "number" ? Buffer.alloc(content) : content);
  }
  return dir;
}

describe("checkBudget", () => {
  it("passes a folder within budget and fails one over it", () => {
    const dir = fixture({ "before/a--390--dark.png": 600, "after/a--390--dark.png": 600 });
    expect(checkBudget(dir, 1200)).toEqual([]);
    expect(checkBudget(dir, 1000)).toEqual([expect.stringMatching(/over the .* MB budget/)]);
  });
});

describe("captureKey", () => {
  it("keys a capture by surface, width and theme, whatever its format", () => {
    expect(captureKey("06-visitor-join--390--dark.png")).toBe("06-visitor-join--390--dark");
    expect(captureKey("06-visitor-join--390--dark.jpg")).toBe("06-visitor-join--390--dark");
  });

  it("ignores viewport tiles and anything else", () => {
    expect(captureKey("06-visitor-join--390--dark--top.jpg")).toBeNull();
    expect(captureKey("floor-timer-390-light-60s.jpg")).toBeNull();
  });
});

describe("checkPairs", () => {
  it("passes matching sets, even across formats and with tiles", () => {
    const dir = fixture({
      "before/a--390--dark.png": 1,
      "after/a--390--dark.jpg": 1,
      "after/a--390--dark--top.jpg": 1,
    });
    expect(checkPairs(dir)).toEqual([]);
  });

  it("fails a capture missing on either side", () => {
    const dir = fixture({
      "before/a--390--dark.png": 1,
      "before/a--390--light.png": 1,
      "after/a--390--dark.png": 1,
      "after/b--390--dark.png": 1,
    });
    expect(checkPairs(dir)).toEqual([
      expect.stringContaining("after/b--390--dark has no before/ capture"),
      expect.stringContaining("before/a--390--light has no after/ capture"),
    ]);
  });

  it("lets a surface listed in new-surfaces.txt exist only after", () => {
    const dir = fixture({
      "before/a--390--dark.png": 1,
      "after/a--390--dark.png": 1,
      "after/b--390--dark.png": 1,
      "new-surfaces.txt": "# added by this ticket\nb\n",
    });
    expect(checkPairs(dir)).toEqual([]);
  });

  it("lets a surface listed in retired-surfaces.txt exist only before", () => {
    const dir = fixture({
      "before/a--390--dark.png": 1,
      "before/old--390--dark.png": 1,
      "after/a--390--dark.png": 1,
      "retired-surfaces.txt": "old\n",
    });
    expect(checkPairs(dir)).toEqual([]);
  });

  it("fails when before/ or after/ is missing", () => {
    expect(checkPairs(fixture({ "before/a--390--dark.png": 1 }))).toEqual([
      expect.stringContaining("after/ is missing"),
    ]);
  });

  it("fails when before/ and after/ are both empty", () => {
    const dir = fixture({ "before/notes.txt": "", "after/notes.txt": "" });
    expect(checkPairs(dir)).toEqual([expect.stringContaining("hold no captures")]);
  });
});

describe("checkCritiquePaths", () => {
  it.each([
    "target_path: /home/user/debate-room/src/A.vue",
    "target_path: /Users/me/debate-room/src/A.vue",
    "target_path: /root/debate-room/src/A.vue",
    "scan: /tmp/scan.json",
    "scan: /private/var/folders/x/scan.json",
    "repo: /workspace/debate-room",
    "log: /var/log/x",
    'target_identity: "file:/home/user/debate-room/src/A.vue"',
    "url: file:///Users/me/a.html",
    "target_path: C:\\Users\\me\\debate-room\\src\\A.vue",
    "target_path: D:/work/debate-room/src/A.vue",
  ])("flags %s", (line) => {
    expect(checkCritiquePaths([{ path: "a.md", text: line }])).toEqual([
      expect.stringMatching(/^a\.md:1 has an absolute path/),
    ]);
  });

  it.each([
    "target_path: src/components/HostPinForm.vue",
    "see https://example.com/home/page and color: var(--ink)",
    "ratio 4.5:1, at 12:30",
  ])("leaves %s alone", (line) => {
    expect(checkCritiquePaths([{ path: "a.md", text: line }])).toEqual([]);
  });

  it("fails a snapshot with a /home/ or /tmp/ path, naming the line", () => {
    expect(
      checkCritiquePaths([
        { path: "ok.md", text: "target_path: src/components/HostPinForm.vue\n" },
        { path: "home.md", text: "---\ntarget_path: /home/user/debate-room/src/A.vue\n" },
        { path: "tmp.md", text: "scan: /tmp/scan.json\n" },
      ]),
    ).toEqual([
      expect.stringMatching(/^home\.md:2 has an absolute path/),
      expect.stringMatching(/^tmp\.md:1 has an absolute path/),
    ]);
  });
});

const GLOSSARY = `
**Host**:
The person who creates a **Room**.
_Avoid_: Admin, moderator, owner

**Co-Host**:
_Avoid_: Moderator, assistant host

**Topic**:
_Avoid_: Category, subject

**Prompt**:
_Avoid_: Question, topic, statement

**Floor**:
_Avoid_: Mic, turn, spotlight
`;

describe("avoidWords", () => {
  it("reads every Avoid word once, lower-cased, phrases included", () => {
    const words = avoidWords(GLOSSARY);
    expect(words).toEqual(
      expect.arrayContaining(["admin", "moderator", "assistant host", "question"]),
    );
    expect(words.filter((w) => w === "moderator")).toHaveLength(1);
  });

  it("skips words that are glossary terms themselves", () => {
    const words = avoidWords(GLOSSARY);
    expect(words).not.toContain("topic");
    expect(words).toContain("turn");
  });
});

describe("avoidHits", () => {
  const words = ["admin", "assistant host", "screen", "display", "log"];

  it("matches whole words and phrases, ignoring case", () => {
    expect(avoidHits("Ask the Admin", words)).toEqual(["admin"]);
    expect(avoidHits("an Assistant  Host", words)).toEqual(["assistant host"]);
  });

  it("doesn't match inside other words or kebab-case names", () => {
    expect(avoidHits("administrator logs dialog", words)).toEqual([]);
    expect(avoidHits("dr-log-panel", words)).toEqual([]);
  });

  it("allows everyday phrases", () => {
    expect(avoidHits("for screen readers", words)).toEqual([]);
    expect(avoidHits("the display font", words)).toEqual([]);
    expect(avoidHits("fills the screen", words)).toEqual(["screen"]);
  });
});

describe("copyIn", () => {
  it("takes prose string literals in script, test names included", () => {
    expect(copyIn(`  it("asks the admin first", () => {`, false)).toEqual(["asks the admin first"]);
    expect(copyIn(`const role = "group";`, false)).toEqual([]);
  });

  it("skips comments", () => {
    expect(copyIn(`  // the admin view`, false)).toEqual([]);
  });

  it("takes text nodes and copy attributes in a template, not classes or roles", () => {
    expect(copyIn(`  <p class="eyebrow admin" role="group">Wait for the admin</p>`, true)).toEqual([
      "Wait for the admin",
    ]);
    expect(copyIn(`  <button aria-label="Remove the guest">`, true)).toEqual(["Remove the guest"]);
    expect(copyIn(`  :label="busy ? 'Asking the admin' : 'Ask'"`, true)).toEqual([
      "Asking the admin",
    ]);
    expect(copyIn(`  {{ open ? "Hide the log" : name }}`, true)).toEqual(["Hide the log"]);
  });
});

describe("addedLines and templateLines", () => {
  it("reads added lines and their numbers from a -U0 diff", () => {
    const diff = [
      "diff --git a/src/A.vue b/src/A.vue",
      "--- a/src/A.vue",
      "+++ b/src/A.vue",
      "@@ -3,0 +4,2 @@",
      "+  <p>One</p>",
      "+  <p>Two</p>",
      "@@ -9 +11 @@",
      "-old",
      "+new",
    ].join("\n");
    expect(addedLines(diff)).toEqual([
      { file: "src/A.vue", line: 4, text: "  <p>One</p>" },
      { file: "src/A.vue", line: 5, text: "  <p>Two</p>" },
      { file: "src/A.vue", line: 11, text: "new" },
    ]);
  });

  it("finds a component's template lines", () => {
    const source = `<script setup lang="ts">\nconst a = 1;\n</script>\n\n<template>\n  <p>Hi</p>\n</template>\n`;
    expect([...templateLines(source)]).toEqual([6]);
  });
});

describe("checkGlossary", () => {
  const words = ["admin", "lobby"];
  const source = `<script setup lang="ts">\nconst label = "Back to the lobby";\n</script>\n<template>\n  <p>Ask the admin</p>\n</template>\n`;

  it("names each Avoid word in added src/ copy and test names", () => {
    const reasons = checkGlossary(
      [
        { file: "src/A.vue", line: 2, text: `const label = "Back to the lobby";` },
        { file: "src/A.vue", line: 5, text: "  <p>Ask the admin</p>" },
        { file: "src/a.test.ts", line: 1, text: `it("lets the admin in", () => {` },
      ],
      words,
      () => source,
    );
    expect(reasons).toEqual([
      expect.stringMatching(/^src\/A\.vue:2 uses "lobby"/),
      expect.stringMatching(/^src\/A\.vue:5 uses "admin"/),
      expect.stringMatching(/^src\/a\.test\.ts:1 uses "admin"/),
    ]);
  });

  it("skips code-identifier words (viewer, turn) only in test files", () => {
    const vue = `<template>\n  <p>Someone else needs a turn first.</p>\n</template>\n`;
    const reasons = checkGlossary(
      [
        { file: "src/S.vue", line: 2, text: "  <p>Someone else needs a turn first.</p>" },
        { file: "src/room/s.ts", line: 9, text: `message: "Wait for the viewer to answer",` },
        {
          file: "src/room/floor.test.ts",
          line: 3,
          text: `it("gives each new turn the set time", () => {`,
        },
        {
          file: "src/room/view.test.ts",
          line: 4,
          text: `it("shows a Playing viewer their choice", () => {`,
        },
      ],
      ["turn", "viewer"],
      () => vue,
    );
    expect(reasons).toEqual([
      expect.stringMatching(/^src\/S\.vue:2 uses "turn"/),
      expect.stringMatching(/^src\/room\/s\.ts:9 uses "viewer"/),
    ]);
  });

  it("ignores files outside src/ and Pack content", () => {
    expect(
      checkGlossary(
        [
          { file: "tests/x.ts", line: 1, text: `"the admin view"` },
          { file: "src/content/packs.ts", line: 1, text: `"Group chats in the lobby"` },
        ],
        words,
        () => "",
      ),
    ).toEqual([]);
  });
});
