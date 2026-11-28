// Screens for the Remotion demo video. Copied into tests/gauntlet only while it runs (so it
// gets the gauntlet's dev server and Room harness); never committed. Writes 2x phone
// screenshots and, for each, where its callout targets sit (CSS px in the 390x844 viewport).
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openHome, openRoom, setReducedMotion, setTheme, settle } from "./harness/browser.ts";
import { createRoom, join, planRound, startRound, crowd, type TestRoom } from "./harness/room.ts";
import { SCREENS } from "./harness/screens.ts";

const OUT = process.env.SHOT_DIR!;
const MANIFEST = `${OUT}/shots.json`;

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

interface Shot {
  name: string;
  theme?: "light" | "dark";
  open: (page: Page, baseURL: string) => Promise<{
    room?: TestRoom;
    focus: Locator;
    block?: "start" | "center" | "end";
    targets: Record<string, Locator>;
  }>;
}

const NAMES = ["Maya", "Dev", "Jordan B", "Sam", "Alexandria-Rose", "Priya", "Theo", "Kiki", "Marcus Okonkwo-Hale", "Lou", "Bea"];

/** The design's own Spectrum example: eleven people, a speaker with a timer, two hands up. */
async function revealedSpectrum(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const people = await join(room, NAMES);
  const at = [0, 0, 25, 25, 50, 75, 75, 75, 75, 100, 100];
  const moods = { Maya: "surprised", "Jordan B": "thinking", "Alexandria-Rose": "amused", Priya: "happy", Kiki: "love", Lou: "amused" } as const;
  await startRound(room, { format: "spectrum" });
  await Promise.all(people.map((bot, i) => bot.act({ type: "lock-in", position: at[i] }, (v) => v.stage?.format === "spectrum" && (v.stage.spectrum.step !== "positioning" || Boolean(v.stage.spectrum.people.find((p) => p.personId === bot.personId)?.lockedIn)))));
  await room.host.until((v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed", "reveal");
  for (const [i, name] of NAMES.entries()) {
    const mood = moods[name as keyof typeof moods];
    if (mood) await people[i].act({ type: "set-mood", mood }, (v) => v.stage?.moods[people[i].personId] === mood);
  }
  await room.host.act({ type: "set-floor-timer", seconds: 60 }, (v) => v.floor?.timerSeconds === 60);
  await room.host.act({ type: "give-floor", personId: people[5].personId }, (v) => Boolean(v.floor?.holders.length));
  for (const i of [1, 7]) await people[i].act({ type: "raise-hand" }, (v) => Boolean(v.floor?.raisedHands.some((h) => h.personId === people[i].personId)));
  return { room, you: people[6] };
}

async function waitingRoom(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  await join(room, ["Ada", "Grace Hopper", "Linus", "Margaret"]);
  await room.host.until((v) => Boolean(v.floor), "the Floor");
  return room;
}

const SHOTS: Shot[] = [
  {
    name: "home",
    async open(page) {
      await openHome(page);
      return { focus: page.locator("main"), block: "start", targets: { create: page.getByRole("button", { name: "Create a Room" }) } };
    },
  },
  {
    name: "planning",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza", "Cats are better than dogs"]);
      await planRound(room, { format: "middle-ground", sides: ["Cats", "Dogs"] }, []);
      await openRoom(page, room, "host");
      const source = page.getByRole("combobox", { name: "Add Prompts from" }).first();
      return {
        room,
        focus: source,
        block: "center",
        targets: {
          format: page.getByRole("combobox", { name: "Format" }).nth(1),
          packs: source,
          pack: page.locator(".dr-card.pack").first(),
        },
      };
    },
  },
  {
    name: "invite",
    async open(page, baseURL) {
      const room = await waitingRoom(baseURL);
      await openRoom(page, room, "host");
      const invite = page.locator(".invite");
      return { room, focus: invite, block: "center", targets: { qr: page.locator(".invite .qr"), live: page.locator(".dr-tag--live").first() } };
    },
  },
  {
    name: "join",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada", "Linus"]);
      await openRoom(page, room, "visitor");
      const name = page.getByRole("textbox", { name: "Your nickname" });
      return { room, focus: name, block: "center", targets: { nickname: name, join: page.getByRole("button", { name: "Join" }) } };
    },
  },
  {
    name: "spectrum-hidden",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const people = await join(room, ["Ada", "Linus", "Grace", "Margaret"]);
      await startRound(room, { format: "spectrum" });
      for (const [i, bot] of people.slice(1).entries()) {
        await bot.act({ type: "lock-in", position: [13, 62, 87][i] }, (v) => v.stage?.format === "spectrum" && Boolean(v.stage.spectrum.people.find((p) => p.personId === bot.personId)?.lockedIn));
      }
      await openRoom(page, room, people[0]);
      const lock = page.getByRole("button", { name: "Lock in" });
      return {
        room,
        focus: page.getByRole("slider"),
        block: "center",
        targets: { slider: page.getByRole("slider"), lock, count: page.getByText(/^Locked in/).first() },
      };
    },
  },
  {
    name: "spectrum-revealed",
    async open(page, baseURL) {
      const { room, you } = await revealedSpectrum(baseURL);
      await openRoom(page, room, you);
      return {
        room,
        focus: page.locator(".dr-zone--prompt"),
        block: "start",
        targets: {
          prompt: page.locator(".dr-zone--prompt"),
          revealed: page.locator(".dr-tag--revealed"),
          orbit: page.locator(".dr-orbit__stage"),
          yours: page.locator(".dr-orbit__pill").first(),
        },
      };
    },
  },
  {
    name: "floor",
    async open(page, baseURL) {
      const { room, you } = await revealedSpectrum(baseURL);
      await openRoom(page, room, you);
      const floor = page.locator(".floor .dr-zone--floor");
      return {
        room,
        focus: floor,
        block: "center",
        targets: { timer: page.locator(".dr-floor__dial"), speaker: page.locator(".dr-floor__who"), raise: page.locator(".dr-floor__raise"), moods: page.locator(".dr-moods").first() },
      };
    },
  },
  {
    name: "check-in",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "spectrum" });
      await ada.act({ type: "set-mood", mood: "thinking" }, (v) => v.stage?.moods[ada.personId] === "thinking");
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      await room.host.until((v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed", "reveal");
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      await openRoom(page, room, ada);
      const card = page.locator(".mood-check-in");
      return { room, focus: card, block: "center", targets: { card, timer: page.getByRole("timer").first(), keep: page.getByRole("button", { name: /^Keep/ }) } };
    },
  },
  {
    name: "middle-ground",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const people = await join(room, ["Maya", "Jordan B", "Sam", "Dev", "Lou", "Kiki"]);
      await startRound(room, { format: "middle-ground", sides: ["Cats", "Dogs"] });
      const mine = (v: (typeof people)[number]["view"]) => (v?.stage?.format === "middle-ground" ? v.stage.middleGround.yours : null);
      for (const [i, bot] of people.entries()) {
        const side = i < 3 ? 0 : 1;
        await bot.act({ type: "pick-side", side }, (v) => mine(v)?.side === side);
      }
      for (const [i, bot] of people.entries()) {
        const stepIn = i === 2 || i === 3;
        await bot.act({ type: "choose-middle", stepIn }, (v) => mine(v)?.inMiddle === stepIn || (v?.stage?.format === "middle-ground" && v.stage.middleGround.step === "revealed"));
      }
      await room.host.until((v) => v.stage?.format === "middle-ground" && v.stage.middleGround.step === "revealed", "reveal");
      await openRoom(page, room, people[3]);
      return {
        room,
        focus: page.locator(".dr-atoms--middle"),
        block: "start",
        targets: { sides: page.locator(".dr-atoms--middle svg"), bowl: page.locator(".dr-atoms__bowl"), lists: page.locator(".middle-ground") },
      };
    },
  },
  {
    name: "surrounded",
    async open(page, baseURL) {
      const screen = SCREENS.find((s) => s.name === "Crowd: Surrounded Stage, an Exchange (Participant)")!;
      const { room } = await screen.open(page, baseURL);
      return {
        room: room!,
        focus: page.locator(".dr-atoms--surrounded"),
        block: "start",
        targets: { atom: page.locator(".dr-atoms--surrounded svg"), timer: page.locator(".exchange-timer"), seats: page.locator(".pair.surrounded") },
      };
    },
  },
  {
    name: "host-menu",
    async open(page, baseURL) {
      const room = await waitingRoom(baseURL);
      await openRoom(page, room, "host");
      await page.getByRole("button", { name: "Actions for Grace Hopper" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.waitForTimeout(400);
      return { room, focus: page.getByRole("button", { name: "Actions for Grace Hopper" }), block: "center", targets: { menu: page.getByRole("menu") } };
    },
  },
  {
    name: "recap",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace] = await join(room, ["Ada", "Linus", "Grace"]);
      await startRound(room, { format: "spectrum" });
      await ada.act({ type: "set-mood", mood: "happy" }, (v) => v.stage?.moods[ada.personId] === "happy");
      await linus.act({ type: "set-mood", mood: "thinking" }, (v) => v.stage?.moods[linus.personId] === "thinking");
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      grace.send({ type: "lock-in", position: 75 });
      await room.host.until((v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed", "reveal");
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      ada.send({ type: "set-mood", mood: "amused" });
      linus.send({ type: "set-mood", mood: "sad" });
      grace.send({ type: "set-mood", mood: "love" });
      await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
      await room.host.act({ type: "end-room" }, (v) => v.phase === "ended");
      await page.addInitScript(({ id, token }) => localStorage.setItem(`debate-room:${id}:token`, token), { id: room.id, token: ada.token });
      await page.goto(`/r/${room.id}`);
      const recap = page.getByRole("heading", { name: "Recap" });
      await expect(recap).toBeVisible();
      return {
        room,
        focus: recap,
        block: "start",
        targets: { moods: page.getByRole("heading", { name: "Moods by Prompt" }), download: page.getByRole("button", { name: "Download JSON" }) },
      };
    },
  },
  {
    name: "dark",
    theme: "dark",
    async open(page, baseURL) {
      const { room, you } = await revealedSpectrum(baseURL);
      await openRoom(page, room, you);
      return { room, focus: page.locator("body"), block: "start", targets: { theme: page.locator(".theme-toggle") } };
    },
  },
].filter((s) => !process.env.SHOT_ONLY || process.env.SHOT_ONLY.split(",").includes(s.name));

for (const shot of SHOTS) {
  test(`demo ${shot.name}`, async ({ page, baseURL }) => {
    test.setTimeout(90_000);
    await setReducedMotion(page, true);
    await setTheme(page, shot.theme ?? "light");
    const { room, focus, block, targets } = await shot.open(page, baseURL!);
    try {
      if (block === "start") await page.evaluate(() => window.scrollTo(0, 0));
      await focus.first().evaluate((el, b) => el.scrollIntoView({ block: b }), block ?? "center");
      await settle(page);
      await page.waitForTimeout(250);
      const boxes: Record<string, { x: number; y: number; width: number; height: number }> = {};
      for (const [id, locator] of Object.entries(targets)) {
        const box = await locator.first().boundingBox();
        if (!box) continue;
        const y0 = Math.max(box.y, 0);
        const y1 = Math.min(box.y + box.height, 844);
        if (y1 - y0 < 8) continue;
        boxes[id] = { x: Math.round(box.x), y: Math.round(y0), width: Math.round(box.width), height: Math.round(y1 - y0) };
      }
      await page.screenshot({ path: `${OUT}/${shot.name}.png` });
      const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
      manifest[shot.name] = { file: `shots/${shot.name}.png`, boxes };
      writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
    } finally {
      room?.close();
    }
  });
}
