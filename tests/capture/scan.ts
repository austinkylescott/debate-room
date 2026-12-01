// Seeds surfaces, runs `impeccable detect --cdp` on each live state, closes it, and
// prints one compact JSON line per state with known false positives tagged.
// Usage: vpx tests/capture/scan.ts <surface-id|regex> [390x844|1280x800|all] [dark|light|both]
//          [--port N] [--overlay] [--overlay-port N] [--out file]
// A surface id (or its number, as hold.ts takes it) scans that surface; anything else
// is a regex over surface ids, scanned one browser at a time. See tests/capture/README.md.
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import { setReducedMotion, setTheme, settle, type Theme } from "../gauntlet/harness/browser.ts";
import {
  passesOverSvgFill,
  summarize,
  type Finding,
  type Layer,
  type PageFacts,
  type RawFinding,
  type TextStyle,
} from "./false-positives.ts";
import { SURFACES, type Surface } from "./surfaces.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const IMPECCABLE = join(root, ".claude/skills/impeccable/scripts/impeccable");
const SIZES = ["390x844", "1280x800"];

function fail(message: string): never {
  console.error(`scan: ${message}`);
  process.exit(1);
}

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
if (!pattern)
  fail(
    "usage: vpx tests/capture/scan.ts <surface-id|regex> [390x844|1280x800|all] [dark|light|both] [--port N] [--overlay] [--overlay-port N] [--out file]",
  );

let matcher: RegExp;
try {
  matcher = new RegExp(pattern);
} catch (err) {
  fail(`"${pattern}" is not a surface id or a valid regex (${(err as Error).message})`);
}
const exact = SURFACES.filter((s) => s.id === pattern || s.id.startsWith(`${pattern}-`));
const surfaces: Surface[] = exact.length === 1 ? exact : SURFACES.filter((s) => matcher.test(s.id));
if (surfaces.length === 0)
  fail(`no surface matches "${pattern}". Known: ${SURFACES.map((s) => s.id).join(", ")}`);
if (sizeArg !== "all" && !SIZES.includes(sizeArg)) fail(`size must be ${SIZES.join(", ")} or all`);
if (!["dark", "light", "both"].includes(themeArg)) fail("theme must be dark, light or both");
const sizes = sizeArg === "all" ? SIZES : [sizeArg];
const themes: Theme[] = themeArg === "both" ? ["dark", "light"] : [themeArg as Theme];
const baseURL =
  process.env.CAPTURE_BASE_URL ?? `http://localhost:${process.env.GAUNTLET_PORT ?? 5199}`;

/** Resolves when nothing listens on the port (or to a free one for port 0); rejects if taken. */
function claimPort(port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const address = server.address();
      const free = typeof address === "object" && address ? address.port : port;
      server.close(() => resolve(free));
    });
  });
}

async function portFlag(name: string): Promise<number> {
  const value = flags[name];
  if (value === undefined) return claimPort(0);
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) fail(`--${name} must be a port number`);
  return claimPort(port).catch(() => fail(`port ${port} (--${name}) is already in use`));
}

const cdpPort = await portFlag("port");
const overlayPort = flags.overlay ? await portFlag("overlay-port") : 0;

interface StateScan {
  surface: string;
  size: string;
  theme: Theme;
  findings: Finding[];
  overlay?: string[];
  error?: string;
}

/** What scan.ts must close if it's interrupted. */
const live: {
  browser: Browser | null;
  room: { close(): void } | null;
  overlay: { stop(): void } | null;
} = { browser: null, room: null, overlay: null };

async function cleanUp() {
  live.room?.close();
  live.room = null;
  live.overlay?.stop();
  live.overlay = null;
  await live.browser?.close().catch(() => {});
  live.browser = null;
}
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    void cleanUp().finally(() => process.exit(130));
  });

interface ElementFacts {
  text: TextStyle;
  layers: Layer[];
}

/**
 * Whether every element the selector matches is text painted straight over a filled
 * SVG shape and passes AA against it (passesOverSvgFill decides; this only reads the page).
 */
async function overSvgFill(page: Page, selector: string): Promise<boolean> {
  const elements = await page
    .evaluate((sel): ElementFacts[] | null => {
      let els: Element[];
      try {
        els = [...document.querySelectorAll(sel)];
      } catch {
        return null;
      }
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      // Any CSS colour (oklch included) to RGBA, through a 1px canvas.
      const rgba = (color: string) => {
        if (!ctx) return { r: 0, g: 0, b: 0, a: 0 };
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "rgba(0, 0, 0, 0)";
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a: a / 255 };
      };
      return els.map((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const hits = document.elementsFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
        );
        const layers = hits.map((hit) => {
          if (el.contains(hit)) return { kind: "self" as const };
          const hitStyle = getComputedStyle(hit);
          if (hit instanceof SVGGeometryElement) {
            const fill =
              hitStyle.fill === "none" ? { r: 0, g: 0, b: 0, a: 0 } : rgba(hitStyle.fill);
            const opacity = Number(hitStyle.fillOpacity) * Number(hitStyle.opacity);
            return { kind: "svg-shape" as const, fill: { ...fill, a: fill.a * opacity } };
          }
          return {
            kind: "box" as const,
            background: rgba(hitStyle.backgroundColor),
            image: hitStyle.backgroundImage !== "none",
          };
        });
        return {
          text: {
            color: rgba(style.color),
            sizePx: parseFloat(style.fontSize),
            weight: Number(style.fontWeight) || 400,
          },
          layers,
        };
      });
    }, selector)
    .catch(() => null);
  if (!elements || elements.length === 0) return false;
  return elements.every((e) => passesOverSvgFill(e.text, e.layers));
}

/** Runs detect; exit 0 (no findings) and 2 (findings) are its only successes. */
function detect(target: string): Promise<RawFinding[]> {
  return new Promise((resolve, reject) => {
    execFile(
      IMPECCABLE,
      ["detect", "--cdp", String(cdpPort), "--target", target, "--json"],
      { cwd: root, maxBuffer: 64 * 1024 * 1024 },
      (err, stdout, stderr) => {
        const code = err ? (typeof err.code === "number" ? err.code : -1) : 0;
        if (code !== 0 && code !== 2) {
          const why = (stderr.trim().split("\n")[0] || err?.message || "").slice(0, 200);
          reject(new Error(`impeccable detect exited ${code}: ${why}`));
          return;
        }
        try {
          resolve(JSON.parse(stdout || "[]") as RawFinding[]);
        } catch {
          reject(new Error("impeccable detect printed something that isn't JSON"));
        }
      },
    );
  });
}

/** Starts a private Impeccable live-server (never the shared one) for detect.js. */
async function startOverlayServer() {
  const cwd = mkdtempSync(join(tmpdir(), "impeccable-scan-"));
  const child: ChildProcess = spawn(IMPECCABLE, ["live-server", `--port=${overlayPort}`], {
    cwd,
    stdio: "ignore",
  });
  let exited = false;
  child.once("exit", () => (exited = true));
  child.once("error", () => (exited = true));
  const stop = () => {
    if (!exited) child.kill();
    rmSync(cwd, { recursive: true, force: true });
  };
  for (let i = 0; i < 40 && !exited; i++) {
    const ok = await fetch(`http://127.0.0.1:${overlayPort}/health`)
      .then((r) => r.ok)
      .catch(() => false);
    // Something answered: trust it only if it's our child, still running.
    if (ok && !exited) return { stop };
    await new Promise((r) => setTimeout(r, 250));
  }
  stop();
  throw new Error(
    exited
      ? `live-server exited before it answered on port ${overlayPort}`
      : `live-server did not answer on port ${overlayPort}`,
  );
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
  await page.addScriptTag({ url: `http://127.0.0.1:${overlayPort}/detect.js` });
  for (let i = 0; i < 60 && lines.length === 0; i++) await page.waitForTimeout(250);
  return lines;
}

async function scanState(surface: Surface, size: string, theme: Theme): Promise<StateScan> {
  const [width, height] = size.split("x").map(Number);
  try {
    live.browser = await chromium.launch({
      executablePath: process.env.GAUNTLET_CHROMIUM ?? "/opt/pw-browsers/chromium",
      args: [`--remote-debugging-port=${cdpPort}`, "--remote-debugging-address=127.0.0.1"],
    });
    const context = await live.browser.newContext({ baseURL, viewport: { width, height } });
    const page = await context.newPage();
    await setReducedMotion(page, true);
    await setTheme(page, theme);
    live.room = await surface.open(page, baseURL);
    await settle(page);
    const raw = await detect(page.url());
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
    live.room?.close();
    live.room = null;
    await live.browser?.close().catch(() => {});
    live.browser = null;
  }
}

if (flags.overlay) {
  try {
    live.overlay = await startOverlayServer();
  } catch (err) {
    fail(`overlay: ${(err as Error).message}`);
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
  await cleanUp();
}

if (scans.length > 1) {
  const open = new Map<string, number>();
  for (const s of scans)
    for (const f of s.findings) if (!f.fp) open.set(f.rule, (open.get(f.rule) ?? 0) + f.count);
  console.log(
    JSON.stringify({
      states: scans.length,
      errors: scans.filter((s) => s.error).length,
      open: Object.fromEntries([...open].sort(([a], [b]) => a.localeCompare(b))),
    }),
  );
}
if (typeof flags.out === "string" && flags.out)
  writeFileSync(flags.out, JSON.stringify(scans, null, 2));
process.exit(scans.some((s) => s.error) ? 1 : 0);
