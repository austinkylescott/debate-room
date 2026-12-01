// Seeds surfaces, runs `impeccable detect --cdp` on each live state, closes it, and
// prints one compact JSON line per state with known false positives tagged.
// Usage: vpx tests/capture/scan.ts <surface-id|regex> [390x844|1280x800|all] [dark|light|both]
//          [--port N] [--overlay] [--overlay-port N] [--out file]
// A surface id (or its number, as hold.ts takes it) scans that surface; anything else
// is a regex over surface ids, scanned one browser at a time. See tests/capture/README.md.
import { spawn, execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { chromium, type Page } from "@playwright/test";
import { setReducedMotion, setTheme, settle, type Theme } from "../gauntlet/harness/browser.ts";
import { summarize, type Finding, type PageFacts, type RawFinding } from "./false-positives.ts";
import { SURFACES, type Surface } from "./surfaces.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const IMPECCABLE = join(root, ".claude/skills/impeccable/scripts/impeccable");
const SIZES = ["390x844", "1280x800"];

const positional: string[] = [];
const flags: Record<string, string | true> = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (!arg.startsWith("--")) positional.push(arg);
  else if (arg === "--overlay") flags.overlay = true;
  else flags[arg.slice(2)] = argv[++i] ?? "";
}
const [pattern, sizeArg = "390x844", themeArg = "dark"] = positional;
if (!pattern) {
  console.error(
    "Usage: vpx tests/capture/scan.ts <surface-id|regex> [390x844|1280x800|all] [dark|light|both] [--port N] [--overlay] [--overlay-port N] [--out file]",
  );
  process.exit(1);
}

const exact = SURFACES.filter((s) => s.id === pattern || s.id.startsWith(`${pattern}-`));
const surfaces: Surface[] =
  exact.length === 1 ? exact : SURFACES.filter((s) => new RegExp(pattern).test(s.id));
if (surfaces.length === 0) {
  console.error(`No surface matches "${pattern}". Known: ${SURFACES.map((s) => s.id).join(", ")}`);
  process.exit(1);
}
const sizes = sizeArg === "all" ? SIZES : [sizeArg];
const themes: Theme[] = themeArg === "both" ? ["dark", "light"] : [themeArg as Theme];
const cdpPort = Number(flags.port ?? 9222);
const overlayPort = Number(flags["overlay-port"] ?? cdpPort + 1);
const baseURL =
  process.env.CAPTURE_BASE_URL ?? `http://localhost:${process.env.GAUNTLET_PORT ?? 5199}`;

interface StateScan {
  surface: string;
  size: string;
  theme: Theme;
  findings: Finding[];
  overlay?: string[];
  error?: string;
}

/** Whether the centre of every element the selector matches sits over a filled SVG shape. */
async function overSvgFill(page: Page, selector: string): Promise<boolean> {
  return page
    .evaluate((sel) => {
      let els: Element[];
      try {
        els = [...document.querySelectorAll(sel)];
      } catch {
        return false;
      }
      if (els.length === 0) return false;
      return els.every((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        return document.elementsFromPoint(x, y).some((hit) => {
          if (!(hit instanceof SVGGeometryElement) || hit === el) return false;
          const style = getComputedStyle(hit);
          return style.fill !== "none" && Number(style.fillOpacity) > 0;
        });
      });
    }, selector)
    .catch(() => false);
}

/** Starts a private Impeccable live-server (never the shared one) for detect.js. */
async function startOverlayServer() {
  const cwd = mkdtempSync(join(tmpdir(), "impeccable-scan-"));
  const child = spawn(IMPECCABLE, ["live-server", `--port=${overlayPort}`], {
    cwd,
    stdio: "ignore",
  });
  for (let i = 0; i < 40; i++) {
    const ok = await fetch(`http://localhost:${overlayPort}/health`)
      .then((r) => r.ok)
      .catch(() => false);
    if (ok)
      return {
        stop() {
          child.kill();
          rmSync(cwd, { recursive: true, force: true });
        },
      };
    await new Promise((r) => setTimeout(r, 250));
  }
  child.kill();
  rmSync(cwd, { recursive: true, force: true });
  throw new Error(`live-server did not answer on port ${overlayPort}`);
}

async function runOverlay(page: Page): Promise<string[]> {
  const lines: string[] = [];
  page.on("console", (msg) => {
    const text = msg.text();
    if (text.includes("[impeccable]"))
      lines.push(
        text
          .replace(/%c/g, "")
          .replace(/\s+color:.*$/s, "")
          .slice(0, 300),
      );
  });
  await page.addScriptTag({ url: `http://localhost:${overlayPort}/detect.js` });
  for (let i = 0; i < 60 && lines.length === 0; i++) await page.waitForTimeout(250);
  return lines;
}

async function scanState(surface: Surface, size: string, theme: Theme): Promise<StateScan> {
  const [width, height] = size.split("x").map(Number);
  const browser = await chromium.launch({
    executablePath: process.env.GAUNTLET_CHROMIUM ?? "/opt/pw-browsers/chromium",
    args: [`--remote-debugging-port=${cdpPort}`, "--remote-debugging-address=127.0.0.1"],
  });
  let room: Awaited<ReturnType<Surface["open"]>> = null;
  try {
    const context = await browser.newContext({ baseURL, viewport: { width, height } });
    const page = await context.newPage();
    await setReducedMotion(page, true);
    await setTheme(page, theme);
    room = await surface.open(page, baseURL);
    await settle(page);
    const { stdout } = await promisify(execFile)(
      IMPECCABLE,
      ["detect", "--cdp", String(cdpPort), "--target", page.url(), "--json"],
      { cwd: root, maxBuffer: 64 * 1024 * 1024 },
    ).catch((err: { stdout?: string }) => ({ stdout: err.stdout ?? "[]" }));
    const raw = JSON.parse(stdout || "[]") as RawFinding[];
    const facts = new Map<RawFinding, PageFacts>();
    for (const f of raw)
      if (f.antipattern === "low-contrast" && f.selector)
        facts.set(f, { overSvgFill: await overSvgFill(page, f.selector) });
    const scan: StateScan = {
      surface: surface.id,
      size,
      theme,
      findings: summarize(raw, (f) => facts.get(f) ?? {}),
    };
    if (flags.overlay) scan.overlay = await runOverlay(page);
    return scan;
  } catch (err) {
    return { surface: surface.id, size, theme, findings: [], error: String(err).split("\n")[0] };
  } finally {
    room?.close();
    await browser.close();
  }
}

let overlay: { stop(): void } | null = null;
if (flags.overlay) {
  try {
    overlay = await startOverlayServer();
  } catch (err) {
    console.error(`Overlay skipped: ${String(err)}`);
    delete flags.overlay;
  }
}

const scans: StateScan[] = [];
try {
  for (const surface of surfaces)
    for (const size of sizes)
      for (const theme of themes) {
        const scan = await scanState(surface, size, theme);
        scans.push(scan);
        console.log(JSON.stringify(scan));
      }
} finally {
  overlay?.stop();
}

if (scans.length > 1) {
  const open = new Map<string, number>();
  for (const s of scans)
    for (const f of s.findings) if (!f.fp) open.set(f.rule, (open.get(f.rule) ?? 0) + f.count);
  console.log(
    JSON.stringify({
      states: scans.length,
      open: Object.fromEntries([...open].sort(([a], [b]) => a.localeCompare(b))),
    }),
  );
}
if (typeof flags.out === "string" && flags.out)
  writeFileSync(flags.out, JSON.stringify(scans, null, 2));
process.exit(scans.some((s) => s.error) ? 1 : 0);
