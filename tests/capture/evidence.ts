// `vp run evidence <N>`: checks a design-pass ticket's evidence before pushing. Prints one
// line per problem and exits 1, or prints "ok". Checks, in evidence-checks.ts:
//   - docs/redesign/<N>/ is at most 8 MB;
//   - before/ and after/ hold the same (surface, width, theme) captures, except surfaces
//     listed in new-surfaces.txt (after only) or retired-surfaces.txt (before only);
//   - critique snapshots the branch adds, changes or renames have no absolute paths
//     (--all-critiques checks every one);
//   - copy and test names the branch adds under src/ avoid GLOSSARY.md's Avoid words.
// Usage: vp run evidence <N> [--base <ref>] [--all-critiques]. See tests/capture/README.md.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  addedLines,
  avoidWords,
  checkBudget,
  checkCritiquePaths,
  checkGlossary,
  checkPairs,
} from "./evidence-checks.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const ticket = args.find((a) => /^\d+$/.test(a));
const baseIndex = args.indexOf("--base");
const base = baseIndex >= 0 ? args[baseIndex + 1] : "origin/main";
if (!ticket) {
  console.error("Usage: vp run evidence <N> [--base <ref>] [--all-critiques]");
  process.exit(2);
}

const git = (...a: string[]) =>
  execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const read = (file: string) => readFileSync(`${root}${file}`, "utf8");
const untracked = (path: string) =>
  git("ls-files", "--others", "--exclude-standard", "--", path).split("\n").filter(Boolean);

const dir = `docs/redesign/${ticket}`;
const reasons: string[] = [];
if (!existsSync(`${root}${dir}`)) reasons.push(`${dir}/ doesn't exist`);
else {
  reasons.push(...checkBudget(`${root}${dir}`).map((r) => r.replace(root, "")));
  reasons.push(...checkPairs(`${root}${dir}`).map((r) => r.replace(root, "")));
}

const mergeBase = git("merge-base", base, "HEAD").trim();

const critiques = args.includes("--all-critiques")
  ? readdirSync(`${root}.impeccable/critique`).map((f) => `.impeccable/critique/${f}`)
  : [
      ...git("diff", "--name-only", "--diff-filter=AMR", mergeBase, "--", ".impeccable/critique")
        .split("\n")
        .filter(Boolean),
      ...untracked(".impeccable/critique"),
    ];
reasons.push(
  ...checkCritiquePaths(
    critiques.filter((f) => f.endsWith(".md")).map((path) => ({ path, text: read(path) })),
  ),
);

const added = [
  ...addedLines(git("diff", "-U0", "--no-color", mergeBase, "--", "src")),
  ...untracked("src").flatMap((file) =>
    read(file)
      .split("\n")
      .map((text, i) => ({ file, line: i + 1, text })),
  ),
];
reasons.push(...checkGlossary(added, avoidWords(read("GLOSSARY.md")), read));

if (reasons.length) {
  for (const r of reasons) console.log(`evidence ${ticket}: ${r}`);
  process.exit(1);
}
console.log(`evidence ${ticket}: ok (${dir}, vs ${base})`);
