// Screenshots of every surface in the design pass inventory, in both themes, at
// phone (390x844) and laptop (1280x800) width. Not a check: it asserts nothing
// about the design, it only saves a full-page image of each seeded state, so
// tickets can attach before/after captures. Options (CAPTURE_FORMAT, _QUALITY,
// _TILE, _DPR, _DIR, _ONLY) are in options.ts and tests/capture/README.md.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { test, type Page } from "@playwright/test";
import {
  setReducedMotion,
  setTheme,
  settle,
  THEMES,
  VIEWPORTS,
} from "../gauntlet/harness/browser.ts";
import { captureOptions, extensionFor } from "./options.ts";
import { SURFACES as ALL } from "./surfaces.ts";

const OPTIONS = captureOptions(process.env);
const { dir: OUT, only: ONLY, format: FORMAT, quality: QUALITY } = OPTIONS;

/** ImageMagick quantizes png8 when it's on PATH; no npm dependency is added for it. */
const QUANTIZER =
  FORMAT === "png8"
    ? (["magick", "convert"].find((cmd) => spawnSync(cmd, ["-version"]).status === 0) ?? null)
    : null;
if (FORMAT === "png8" && !QUANTIZER)
  console.warn("CAPTURE_FORMAT=png8: no ImageMagick on PATH to quantize, writing JPEG instead");
const EXT = extensionFor(FORMAT, QUANTIZER !== null);

async function shoot(page: Page, path: string, fullPage: boolean) {
  if (EXT === "jpg") {
    await page.screenshot({ path, fullPage, type: "jpeg", quality: QUALITY });
    return;
  }
  const png = await page.screenshot({ fullPage, type: "png" });
  if (QUANTIZER)
    execFileSync(QUANTIZER, ["png:-", "-colors", "256", `PNG8:${path}`], { input: png });
  else writeFileSync(path, png);
}

const SURFACES = ALL.filter((s) => !ONLY || ONLY.test(s.id));
test.use({ deviceScaleFactor: OPTIONS.dpr });

for (const surface of SURFACES) {
  for (const [width, viewport] of Object.entries(VIEWPORTS)) {
    for (const theme of THEMES) {
      test(`${surface.id} · ${width} · ${theme}`, async ({ page, baseURL }) => {
        mkdirSync(OUT, { recursive: true });
        await page.setViewportSize(viewport);
        await setReducedMotion(page, true);
        await setTheme(page, theme);
        const room = await surface.open(page, baseURL!);
        try {
          await settle(page);
          const name = `${OUT}/${surface.id}--${viewport.width}--${theme}`;
          await shoot(page, `${name}.${EXT}`, !surface.screenOnly);
          if (OPTIONS.tile) await shoot(page, `${name}--top.${EXT}`, false);
        } finally {
          room?.close();
        }
      });
    }
  }
}
