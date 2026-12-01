// The checks behind `vp run evidence <N>` (tests/capture/evidence.ts), kept free of git
// and the file system where they can be, so evidence-checks.test.ts can feed them fixtures.
// See tests/capture/README.md.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** A ticket's docs/redesign/<N>/ folder may hold at most this much. */
export const BUDGET_BYTES = 8 * 1024 * 1024;

export function folderBytes(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? folderBytes(path) : statSync(path).size;
  }
  return total;
}

export function checkBudget(dir: string, budget = BUDGET_BYTES): string[] {
  const bytes = folderBytes(dir);
  const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
  return bytes > budget ? [`${dir} is ${mb(bytes)} MB, over the ${mb(budget)} MB budget`] : [];
}

/** `<surface>--<width>--<theme>`, from a capture's file name; null for anything else (and `--top` tiles). */
export function captureKey(file: string): string | null {
  const m = /^(.+)--(\d+)--(dark|light)\.(png|jpe?g|webp)$/.exec(file);
  return m ? `${m[1]}--${m[2]}--${m[3]}` : null;
}

/** Surface ids listed one per line in a text file (blank lines and `#` comments ignored). */
export function readList(path: string): Set<string> {
  if (!existsSync(path)) return new Set();
  return new Set(
    readFileSync(path, "utf8")
      .split("\n")
      .map((l) => l.replace(/#.*/, "").trim())
      .filter(Boolean),
  );
}

/**
 * before/ and after/ hold the same (surface, width, theme) captures. A surface the
 * ticket adds is listed in new-surfaces.txt; one it retires, in retired-surfaces.txt.
 */
export function checkPairs(dir: string): string[] {
  const keys = (sub: string) => {
    const path = join(dir, sub);
    if (!existsSync(path)) return null;
    return new Set(
      readdirSync(path)
        .map(captureKey)
        .filter((k): k is string => k !== null),
    );
  };
  const before = keys("before");
  const after = keys("after");
  const missing = [
    ...(before ? [] : [`${dir}/before/ is missing`]),
    ...(after ? [] : [`${dir}/after/ is missing`]),
  ];
  if (!before || !after) return missing;
  if (before.size === 0 && after.size === 0) return [`${dir}/before/ and after/ hold no captures`];
  const added = readList(join(dir, "new-surfaces.txt"));
  const retired = readList(join(dir, "retired-surfaces.txt"));
  const surface = (key: string) => key.split("--")[0];
  const reasons: string[] = [];
  for (const key of after)
    if (!before.has(key) && !added.has(surface(key)))
      reasons.push(
        `after/${key} has no before/ capture (new surface? list it in new-surfaces.txt)`,
      );
  for (const key of before)
    if (!after.has(key) && !retired.has(surface(key)))
      reasons.push(`before/${key} has no after/ capture`);
  return reasons;
}

/** An absolute filesystem path (Unix home, root, temp or workspace dirs, a Windows drive) or a file: URL. */
export const ABSOLUTE_PATH =
  /file:\/|(^|[^\w.])\/(home|Users|root|tmp|private|workspace|var|mnt|opt)\/|(^|[^\w])[A-Za-z]:[\\/]/;

/** Critique snapshots stay repo-relative: no absolute paths or file: URLs. */
export function checkCritiquePaths(files: { path: string; text: string }[]): string[] {
  const reasons: string[] = [];
  for (const { path, text } of files) {
    const lines = text.split("\n");
    const n = lines.findIndex((l) => ABSOLUTE_PATH.test(l));
    if (n >= 0) reasons.push(`${path}:${n + 1} has an absolute path; make it repo-relative`);
  }
  return reasons;
}

/**
 * Avoid words that are also real code identifiers: `viewer` (the person a view function
 * renders for) and `turn` (a Floor turn in src/room/floor.ts). Skipped only in *.test.ts
 * files, whose test names describe that code; UI copy using them still fails. Glossary
 * terms themselves (Topic) are skipped everywhere, by avoidWords.
 */
export const TEST_ONLY_SKIP = new Set(["viewer", "turn"]);

/** Everyday phrases that contain an Avoid word but mean something else. */
export const ALLOWED_PHRASES = [/\bscreen[- ]readers?\b/gi, /\bdisplay (font|face|type)s?\b/gi];

/** The `_Avoid_:` words in GLOSSARY.md, lower-cased, minus any that are terms themselves. */
export function avoidWords(glossary: string): string[] {
  const terms = new Set(
    [...glossary.matchAll(/^\*\*([^*]+)\*\*:?/gm)].map((m) => m[1].trim().toLowerCase()),
  );
  const words = new Set<string>();
  for (const m of glossary.matchAll(/^_Avoid_:\s*(.+)$/gm))
    for (const word of m[1].split(","))
      if (word.trim()) words.add(word.trim().toLowerCase().replace(/\.$/, ""));
  return [...words].filter((w) => !terms.has(w));
}

/** Avoid words used whole-word (case-insensitive) in a piece of copy. */
export function avoidHits(copy: string, words: string[]): string[] {
  for (const phrase of ALLOWED_PHRASES) copy = copy.replace(phrase, " ");
  return words.filter((w) => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    return new RegExp(`(^|[^\\w-])${escaped}($|[^\\w-])`, "i").test(copy);
  });
}

/** One line a branch adds, from `git diff -U0`. */
export interface AddedLine {
  file: string;
  line: number;
  text: string;
}

export function addedLines(diff: string): AddedLine[] {
  const out: AddedLine[] = [];
  let file = "";
  let line = 0;
  for (const raw of diff.split("\n")) {
    if (raw.startsWith("+++ ")) file = raw.slice(4).replace(/^b\//, "");
    else if (raw.startsWith("@@")) line = Number(/\+(\d+)/.exec(raw)?.[1] ?? 0);
    else if (raw.startsWith("+") && file !== "/dev/null")
      out.push({ file, line: line++, text: raw.slice(1) });
    else if (!raw.startsWith("-") && !raw.startsWith("\\")) line++;
  }
  return out;
}

const STRING = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
/** Attributes whose values are never copy. */
const NOT_COPY_ATTR =
  /^(class|style|id|ref|key|role|type|for|name|href|to|src|data-[\w-]+|v-for|v-slot|#[\w-]+|autocomplete|inputmode)$/;

/** Prose-like string literals (with a space) in a line of script. */
function proseStrings(code: string): string[] {
  return [...code.matchAll(STRING)].map((m) => m[2]).filter((s) => /[a-z]\s+[a-z]/i.test(s));
}

/**
 * The copy in one line of source: prose string literals in script (copy and test names),
 * and text nodes plus copy attributes in a Vue template. Comments are not copy.
 */
export function copyIn(text: string, inTemplate: boolean): string[] {
  const trimmed = text.trim();
  if (/^(\/\/|\/\*|\*|<!--)/.test(trimmed)) return [];
  if (!inTemplate) return proseStrings(text);
  const copy: string[] = [];
  let rest = text.replace(/\{\{(.*?)\}\}/g, (_, expr: string) => {
    copy.push(...proseStrings(expr));
    return " ";
  });
  rest = rest.replace(/([:@#]?[\w.:-]+)="([^"]*)"/g, (_, name: string, value: string) => {
    if (/^[:@]|^v-/.test(name)) copy.push(...proseStrings(value));
    else if (!NOT_COPY_ATTR.test(name)) copy.push(value);
    return " ";
  });
  rest = rest.replace(/<\/?[\w.:-]+|\/?>/g, " ").trim();
  if (/[a-z]{2}/i.test(rest) && !/^[\w:@.-]+$/.test(rest)) copy.push(rest);
  return copy;
}

/** 1-based line numbers inside a .vue file's top-level <template>. */
export function templateLines(source: string): Set<number> {
  const lines = source.split("\n");
  const inside = new Set<number>();
  let open = false;
  lines.forEach((l, i) => {
    if (/^<template[\s>]/.test(l)) open = true;
    else if (l.startsWith("</template>")) open = false;
    else if (open) inside.add(i + 1);
  });
  return inside;
}

/** Glossary Avoid words in the copy and test names a branch adds under src/. */
export function checkGlossary(
  added: AddedLine[],
  words: string[],
  readSource: (file: string) => string,
): string[] {
  const reasons: string[] = [];
  const templates = new Map<string, Set<number>>();
  for (const { file, line, text } of added) {
    if (!file.startsWith("src/") || !/\.(vue|ts)$/.test(file)) continue;
    // Pack content is Prompts in plain English ("Group chats..."), not the app's copy.
    if (file.startsWith("src/content/") && !file.endsWith(".test.ts")) continue;
    let inTemplate = false;
    if (file.endsWith(".vue")) {
      if (!templates.has(file)) templates.set(file, templateLines(readSource(file)));
      inTemplate = templates.get(file)!.has(line);
    }
    const fileWords = file.endsWith(".test.ts")
      ? words.filter((w) => !TEST_ONLY_SKIP.has(w))
      : words;
    for (const copy of copyIn(text, inTemplate)) {
      const hits = avoidHits(copy, fileWords);
      if (hits.length)
        reasons.push(
          `${file}:${line} uses ${hits.map((h) => `"${h}"`).join(", ")} in "${copy.trim().slice(0, 60)}" (see GLOSSARY.md)`,
        );
    }
  }
  return reasons;
}
