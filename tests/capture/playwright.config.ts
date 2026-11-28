// Surface captures for design review: `vp run capture`. See tests/capture/README.md.
// Shares the gauntlet's Room harness and dev-server port, but runs no checks.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const root = fileURLToPath(new URL("../..", import.meta.url));
const port = Number(
  process.env.GAUNTLET_PORT ??
    5180 + (parseInt(createHash("sha1").update(root).digest("hex").slice(0, 8), 16) % 100),
);
const baseURL = `http://localhost:${port}`;
const chromium = process.env.GAUNTLET_CHROMIUM ?? "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.capture.ts",
  outputDir: "../../node_modules/.tmp/capture-results",
  fullyParallel: true,
  workers: 4,
  retries: 1,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    headless: true,
    trace: "off",
    screenshot: "off",
    video: "off",
    launchOptions: existsSync(chromium) ? { executablePath: chromium } : {},
  },
  webServer: {
    command: `vp dev --port ${port} --strictPort`,
    cwd: root,
    url: `${baseURL}/api/health`,
    reuseExistingServer: true,
    timeout: 60_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
