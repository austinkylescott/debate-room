// Screenshots of every surface in the design pass inventory, in both themes, at
// phone (390x844) and laptop (1280x800) width. Not a check: it asserts nothing
// about the design, it only saves a full-page PNG of each seeded state, so
// tickets can attach before/after captures. See tests/capture/README.md.
import { mkdirSync } from "node:fs";
import { test } from "@playwright/test";
import {
  setReducedMotion,
  setTheme,
  settle,
  THEMES,
  VIEWPORTS,
} from "../gauntlet/harness/browser.ts";
import { SURFACES as ALL } from "./surfaces.ts";

const OUT = process.env.CAPTURE_DIR ?? "node_modules/.tmp/captures";
const ONLY = process.env.CAPTURE_ONLY ? new RegExp(process.env.CAPTURE_ONLY) : null;
const DPR = Number(process.env.CAPTURE_DPR ?? 1);

const SURFACES = ALL.filter((s) => !ONLY || ONLY.test(s.id));
test.use({ deviceScaleFactor: DPR });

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
          await page.screenshot({
            path: `${OUT}/${surface.id}--${viewport.width}--${theme}.png`,
            fullPage: true,
          });
        } finally {
          room?.close();
        }
      });
    }
  }
}
