// Seeds one surface and keeps it open in a Chromium with a DevTools port, so a
// detector can scan the live state: `impeccable detect --cdp <port> --target <id>`.
// Usage: vpx tests/capture/hold.ts <surface-id> [390x844|1280x800] [dark|light] [port]
// Prints READY when the page is seeded; Ctrl-C (or kill) closes it.
import { chromium } from "@playwright/test";
import { setReducedMotion, setTheme, settle } from "../gauntlet/harness/browser.ts";
import { SURFACES } from "./surfaces.ts";

const [id, size = "390x844", theme = "dark", port = "9222"] = process.argv.slice(2);
const surface = SURFACES.find((s) => s.id === id || s.id.startsWith(`${id}-`));
if (!surface) {
  console.error(`No surface "${id}". Known: ${SURFACES.map((s) => s.id).join(", ")}`);
  process.exit(1);
}
const [width, height] = size.split("x").map(Number);
const baseURL =
  process.env.CAPTURE_BASE_URL ?? `http://localhost:${process.env.GAUNTLET_PORT ?? 5199}`;

const browser = await chromium.launch({
  executablePath: process.env.GAUNTLET_CHROMIUM ?? "/opt/pw-browsers/chromium",
  args: [`--remote-debugging-port=${port}`, "--remote-debugging-address=127.0.0.1"],
});
const context = await browser.newContext({ baseURL, viewport: { width, height } });
const page = await context.newPage();
await setReducedMotion(page, true);
await setTheme(page, theme as "dark" | "light");
const room = await surface.open(page, baseURL);
await settle(page);
console.log(`READY ${surface.id} ${page.url()} port=${port}`);

const close = async () => {
  room?.close();
  await browser.close();
  process.exit(0);
};
process.on("SIGINT", close);
process.on("SIGTERM", close);
await new Promise(() => {});
