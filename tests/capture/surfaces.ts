// Every surface in the design pass inventory, each seeded with the gauntlet's
// Room harness and opened as the person whose view it is. Used by
// surfaces.capture.ts (screenshots) and hold.ts (a live page to scan).
// See tests/capture/README.md.
import { expect, type Locator, type Page, type WebSocketRoute } from "@playwright/test";
import { openRoom } from "../gauntlet/harness/browser.ts";
import {
  createRoom,
  crowd,
  crowdOnOneNotch,
  DEFAULT_PROMPTS,
  join,
  longNames,
  planRound,
  startRound,
  type TestRoom,
} from "../gauntlet/harness/room.ts";
import { SCREENS } from "../gauntlet/harness/screens.ts";
import type { RoundSetup } from "../../src/room/lineup.ts";
import { FLOOR_TIMER_MIN_SECONDS } from "../../src/room/floor.ts";
import { MIN_EXCHANGE_SECONDS } from "../../src/room/lineup.ts";
import { PIN_MAX_FAILURES } from "../../src/room/room.ts";
import { CUSTOM_PROMPTS_KEY } from "../../src/lib/customPrompts.ts";

export interface Surface {
  /** File-name slug, prefixed with its inventory number. */
  id: string;
  open(page: Page, baseURL: string): Promise<TestRoom | null>;
  /**
   * Screenshot the screen rather than the full page: an open popup is placed in the viewport,
   * and a full-page shot moves or drops it.
   */
  screenOnly?: boolean;
}

/** The harness's own screens, under inventory ids. */
const FROM_HARNESS: Record<string, string> = {
  "01-home": "Home",
  "05-visitor-planning-preview": "Planning (visitor)",
  "06-visitor-join": "Join",
  "09-visitor-join-nickname-taken": "Join, nickname taken",
  "10-visitor-host-pin-wrong": "Take back Host control, wrong PIN",
  "13-host-planning-lineup": "Planning (Host)",
  "14-host-planning-prompt-picker": "Planning (Host), adding Prompts",
  "15-host-planning-picking-prompts": "Planning, picking Prompts (Host)",
  "17-host-waiting-room": "Waiting Room (Host)",
  "18-host-waiting-room-menu": "Waiting Room (Host), a person's actions open",
  "19-host-waiting-room-confirm": "Waiting Room (Host), asked before removing someone",
  "20-host-waiting-room-toasts": "Waiting Room (Host), with toasts",
  "21-waiting-room-crowd-host": "Crowd: Waiting Room (Host)",
  "22-waiting-room-participant": "Waiting Room (Participant)",
  "23-waiting-room-spectator": "Waiting Room (Spectator)",
  "30-spectrum-participant-hidden": "Spectrum Stage, before the reveal (Participant)",
  "31-spectrum-host-peek": "Spectrum Stage, before the reveal (Host, not Playing)",
  "32-spectrum-host-peek-crowd": "Crowd: Spectrum Stage, before the reveal (Host, not Playing)",
  "33-spectrum-revealed-floor-participant":
    "Crowd: Spectrum Stage, revealed, with the Floor (Participant)",
  "34-spectrum-one-notch-crowd": "Crowd: Spectrum Stage, everyone on one notch (Participant)",
  "35-spectrum-host-calling-aids": "Crowd: Spectrum Stage, who to call on (Host)",
  "40-middle-ground-participant": "Middle Ground Stage (Participant)",
  "41-middle-ground-host-peek-crowd":
    "Crowd: Middle Ground Stage, before the reveal (Host, not Playing)",
  "50-surrounded-participant": "Surrounded Stage (Participant)",
  "51-surrounded-exchange-crowd": "Crowd: Surrounded Stage, an Exchange (Participant)",
  "52-surrounded-exchange-center": "Surrounded Stage, an Exchange (Center)",
  "60-floor-timer": "The Floor, a speaking timer running (Participant)",
  "61-mood-check-in": "Mood Check-in (Participant)",
};

const harness: Surface[] = Object.entries(FROM_HARNESS).map(([id, name]) => {
  const screen = SCREENS.find((s) => s.name === name);
  if (!screen) throw new Error(`No harness screen named "${name}"`);
  return { id, open: async (page, baseURL) => (await screen.open(page, baseURL)).room };
});

/** Waits until a popup's transitions and animations have finished and it's fully opaque. */
async function settled(page: Page, selector: string) {
  const popup = page.locator(selector).first();
  await popup.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => null))),
  );
  await expect.poll(() => popup.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
}

/** Opens the Room as a bot that may no longer be in it (no Waiting Room to wait for). */
async function openAs(page: Page, room: TestRoom, token: string | null) {
  await page.addInitScript(
    ({ id, token }) => {
      if (token) localStorage.setItem(`debate-room:${id}:token`, token);
    },
    { id: room.id, token },
  );
  await page.goto(`/r/${room.id}`);
  await expect(page.locator("main").getByText("Connecting to the Room…")).toHaveCount(0);
}

/**
 * Holds back one kind of intent the page sends to the Room, so its button stays busy:
 * everything else goes through both ways. Set it up before the page opens the Room.
 */
async function holdIntent(page: Page, type: string) {
  await page.routeWebSocket(/\/api\/parties\//, (ws) => {
    const server = ws.connectToServer();
    ws.onMessage((message) => {
      if (!String(message).includes(`"type":"${type}"`)) server.send(message);
    });
  });
}

/** A Room with three Participants and two Prompts played, ended with a Recap. */
async function endedRoom(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const [ada, linus, grace] = await join(room, ["Ada", "Linus", "Grace"]);
  await startRound(room, { format: "spectrum" });
  ada.send({ type: "lock-in", position: 20 });
  linus.send({ type: "lock-in", position: 80 });
  grace.send({ type: "lock-in", position: 75 });
  await room.host.until(
    (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
    "reveal",
  );
  await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
  ada.send({ type: "set-mood", mood: "amused" });
  linus.send({ type: "set-mood", mood: "thinking" });
  grace.send({ type: "set-mood", mood: "love" });
  await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
  await room.host.act({ type: "end-room" }, (v) => v.phase === "ended");
  return { room, ada };
}

/**
 * A Room ended after one Prompt that both Spectators and both Participants set a Mood on.
 */
async function watchedRoom(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const [ada, linus] = await join(room, ["Ada", "Linus"]);
  const [margaret, theo] = await join(room, ["Margaret", "Theo"], "spectator");
  await startRound(room, { format: "spectrum" }, { prompts: ["Pineapple belongs on pizza"] });
  for (const [bot, mood] of [
    [margaret, "surprised"],
    [theo, "amused"],
  ] as const) {
    await bot.act({ type: "set-mood", mood }, (v) => v.stage?.spectator?.mood === mood);
  }
  ada.send({ type: "lock-in", position: 20 });
  linus.send({ type: "lock-in", position: 80 });
  await room.host.until(
    (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
    "reveal",
  );
  await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
  ada.send({ type: "set-mood", mood: "amused" });
  linus.send({ type: "set-mood", mood: "thinking" });
  await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
  await room.host.act({ type: "end-room" }, (v) => v.phase === "ended");
  return { room, ada, margaret };
}

/**
 * The Waiting Room after Round 1 (one Spectrum Prompt, played through its Mood Check-in),
 * with a Middle Ground Round up next and the same people as the harness's Waiting Room.
 */
async function afterFirstRound(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const participants = await join(room, ["Ada", "Grace Hopper", "Linus"]);
  await join(room, ["Margaret"], "spectator");
  await startRound(room, { format: "spectrum" }, { prompts: ["Pineapple belongs on pizza"] });
  participants.forEach((bot, i) => bot.send({ type: "lock-in", position: [20, 60, 80][i] }));
  await room.host.until(
    (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
    "reveal",
  );
  await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
  for (const bot of participants) bot.send({ type: "set-mood", mood: "thinking" });
  await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
  await room.host.act({ type: "advance" }, (v) => v.stage === null);
  await planRound(room, { format: "middle-ground", sides: ["Cats", "Dogs"] }, [
    "Who makes the better pet",
  ]);
  await Promise.all(
    participants.map((bot) => bot.until((v) => v.upNext?.number === 2, "Round 2 up next")),
  );
  return { room, ada: participants[0] };
}

/**
 * A night ended after two Rounds with eight people Playing (#168): a Spectrum Prompt spread
 * over every notch, with two people who changed their mind, then a Middle Ground Prompt
 * where three stepped in and one stepped back. The Recap leads each with its atom.
 */
async function atomsNight(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const people = await join(room, [
    "Ada",
    "Linus",
    "Grace Hopper",
    "Theo",
    "Kiki",
    "Dev",
    "Sam",
    "Margaret",
  ]);
  const checkIn = async () => {
    await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
    for (const bot of people) bot.send({ type: "set-mood", mood: "thinking" });
    await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
    await room.host.act({ type: "advance" }, (v) => v.stage === null);
  };

  await startRound(room, { format: "spectrum" }, { prompts: ["Pineapple belongs on pizza"] });
  const lockedIn = [0, 0, 25, 50, 75, 75, 100, 25];
  people.forEach((bot, i) => bot.send({ type: "lock-in", position: lockedIn[i] }));
  await room.host.until(
    (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
    "reveal",
  );
  // Grace goes from Disagree to Strongly Disagree; Margaret from Disagree to Agree.
  for (const [bot, position] of [
    [people[2]!, 0],
    [people[7]!, 75],
  ] as const) {
    await bot.act({ type: "move-position", position, settled: true }, (v) =>
      Boolean(
        v.stage?.format === "spectrum" &&
        v.stage.spectrum.people.some((p) => p.personId === bot.personId && p.position === position),
      ),
    );
  }
  await checkIn();

  await startRound(
    room,
    { format: "middle-ground", sides: ["Cats", "Dogs"] },
    { prompts: ["Who makes the better pet"] },
  );
  for (const [i, bot] of people.entries()) {
    const side = i < 4 ? 0 : 1;
    await bot.act({ type: "pick-side", side }, (v) =>
      Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.side === side),
    );
  }
  for (const [i, bot] of people.entries()) {
    await bot.act({ type: "choose-middle", stepIn: [1, 4, 5, 6].includes(i) }, (v) =>
      Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.inMiddle !== null),
    );
  }
  await room.host.until(
    (v) => v.stage?.format === "middle-ground" && v.stage.middleGround.step === "revealed",
    "reveal",
  );
  // Sam steps back out of the middle.
  await people[6]!.act({ type: "choose-middle", stepIn: false }, (v) =>
    Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.inMiddle === false),
  );
  await checkIn();
  await room.host.act({ type: "end-room" }, (v) => v.phase === "ended");
  return { room, ada: people[0]! };
}

/** A Waiting Room where Ada is a Co-Host. */
async function coHostRoom(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const [ada] = await join(room, ["Ada", "Grace Hopper", "Linus"]);
  await join(room, ["Margaret"], "spectator");
  const granted = ada.until((v) => Boolean(v.coHost), "Co-Host");
  room.host.send({ type: "grant-co-host", personIds: [ada.personId] });
  await granted;
  return { room, ada };
}

/**
 * Plans a Round of `dropped` Prompts and removes it before planning and starting the real
 * one, so the real Round's id (and the amoeba's fill, which it seeds) moves on.
 */
async function startAfterDroppedRound(
  room: TestRoom,
  setup: RoundSetup,
  dropped: number,
  prompts: string[],
) {
  await planRound(
    room,
    setup,
    Array.from({ length: dropped }, (_, i) => `Planned and dropped ${i + 1}`),
  );
  const droppedId = room.host.view?.lineup?.[0]?.id ?? "";
  await room.host.act(
    { type: "remove-round", roundId: droppedId },
    (view) => (view.lineup?.length ?? 1) === 0,
  );
  await planRound(room, setup, prompts);
  await room.host.act(
    { type: "start-round", hostPlaying: false },
    (view) => view.stage?.format === setup.format,
  );
}

/** Creates a Room with one Spectrum Prompt planned, and opens the Host's Prompt picker on Round 1. */
async function roomWithPromptPickerOpen(page: Page, baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
  await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza"]);
  await openRoom(page, room, "host");
  await page.getByRole("button", { name: "Pick Prompts" }).click();
  return room;
}

/** A revealed Middle Ground with three people on each Side and two in the bowl. */
async function revealedMiddleGround(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const people = await join(room, [
    "Ada",
    "Linus",
    "Grace",
    "Theo",
    "Kiki",
    "Dev",
    "Sam",
    "Margaret",
  ]);
  await startRound(room, { format: "middle-ground" });
  for (const [i, bot] of people.entries()) {
    const side = i < 4 ? 0 : 1;
    await bot.act({ type: "pick-side", side }, (v) =>
      Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.side === side),
    );
  }
  for (const [i, bot] of people.slice(0, -1).entries()) {
    await bot.act({ type: "choose-middle", stepIn: i === 1 || i === 4 }, (v) =>
      Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.inMiddle !== null),
    );
  }
  await room.host.act({ type: "reveal-positions" }, (v) =>
    Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.step === "revealed"),
  );
  return room;
}

/** A revealed Spectrum with four people spread across it, and Theo holding the Floor. */
async function revealedSpectrum(baseURL: string) {
  const room = await createRoom(baseURL, { hostNickname: "Robin" });
  const people = await join(room, ["Ada", "Linus", "Grace Hopper", "Theo"]);
  await startRound(room, { format: "spectrum" }, { prompts: ["Pineapple belongs on pizza"] });
  people.forEach((bot, i) => bot.send({ type: "lock-in", position: [10, 30, 70, 90][i] }));
  await room.host.until(
    (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
    "reveal",
  );
  const theo = people[3].personId;
  await room.host.act({ type: "give-floor", personId: theo }, (v) =>
    Boolean(v.floor?.holders.some((h) => h.personId === theo)),
  );
  return room;
}

/** Taps an electron's target and waits for its actions to be fully in. */
async function openActions(page: Page, target: string | RegExp | Locator) {
  const button =
    typeof target === "string" || target instanceof RegExp
      ? page.getByRole("button", { name: target, exact: typeof target === "string" })
      : target;
  await button.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await button.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await settled(page, ".dr-orbit-menu");
}

/** Opens the first row matching `row` in the open menu, and waits for what it shows. */
async function openSubmenu(page: Page, row: string, shows: string | RegExp) {
  await page.locator(row).first().click();
  await expect(page.getByRole("menuitem", { name: shows })).toBeVisible();
  await settled(page, ".dr-orbit-menu");
}

const extra: Surface[] = [
  {
    // The shape vocabulary page (dev only): every glyph, the fill rule and an electron's marks.
    id: "90-shape-vocabulary",
    async open(page) {
      await page.goto("/_shapes");
      await expect(page.getByRole("heading", { name: "Shape vocabulary" })).toBeVisible();
      return null;
    },
  },
  {
    // The Preview as the night's poster (#106): every Format, Middle Ground's Sides and
    // Surprise Prompts, which show only as sealed rows and a count.
    id: "05b-visitor-planning-preview-surprises",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      const rounds: { setup: RoundSetup; prompts: { text: string; surprise: boolean }[] }[] = [
        {
          setup: { format: "spectrum" },
          prompts: [
            { text: "Pineapple belongs on pizza", surprise: false },
            { text: "A Surprise the visitor never sees", surprise: true },
          ],
        },
        {
          setup: { format: "middle-ground", sides: ["Cat people", "Dog people"] },
          prompts: [{ text: "Who makes the better pet", surprise: false }],
        },
        {
          setup: { format: "surrounded", centerId: null, exchangeSeconds: 120 },
          prompts: [{ text: "Another Surprise kept back", surprise: true }],
        },
      ];
      for (const [i, { setup, prompts }] of rounds.entries()) {
        await room.host.act(
          { type: "add-round", setup, prompts },
          (view) => (view.lineup?.length ?? 0) > i,
        );
      }
      await openRoom(page, room, "visitor");
      await expect(page.getByText("2 Surprises tonight")).toBeVisible();
      return room;
    },
  },
  {
    id: "01b-home-empty-submit",
    async open(page) {
      await page.goto("/");
      await page.getByRole("button", { name: "Create a Room" }).click();
      await page.mouse.move(0, 0);
      return null;
    },
  },
  {
    id: "01c-home-creating",
    async open(page) {
      // The Room is never made: the request is held open, so the button stays busy.
      await page.route("**/api/rooms", () => new Promise(() => {}));
      await page.goto("/");
      await page.getByRole("textbox", { name: "Your nickname" }).fill("Robin");
      await page.getByLabel("Host PIN").fill("4821");
      await page.getByRole("button", { name: "Create a Room" }).click();
      await expect(page.getByRole("button", { name: /Creating your Room/ })).toBeVisible();
      await page.mouse.move(0, 0);
      return null;
    },
  },
  {
    id: "01d-home-created",
    async open(page) {
      // The Room is never really made: the server's answer is faked, so the ready state shows.
      await page.route("**/api/rooms", (route) =>
        route.fulfill({
          json: { ok: true, roomId: "abcde-fghij", hostSecret: "capture-host-secret" },
        }),
      );
      await page.goto("/");
      await page.getByRole("textbox", { name: "Your nickname" }).fill("Robin");
      await page.getByLabel("Host PIN").fill("4821");
      await page.getByRole("button", { name: "Create a Room" }).click();
      await expect(page.getByRole("heading", { name: "Your Room is ready" })).toBeVisible();
      await page.mouse.move(0, 0);
      return null;
    },
  },
  {
    id: "06b-visitor-join-empty-submit",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada"]);
      await openRoom(page, room, "visitor");
      await page.getByRole("button", { name: "Join", exact: true }).click();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    id: "06c-visitor-joining",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada"]);
      await holdIntent(page, "join");
      await openRoom(page, room, "visitor");
      await page.getByRole("textbox", { name: "Your nickname" }).fill("Grace");
      await page.getByRole("button", { name: "Join", exact: true }).click();
      await expect(page.getByRole("button", { name: /Joining the Room/ })).toBeVisible();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    // Join while a Round is under way (#107), in a crowd: the atom's "+N" electron, and the
    // line saying which Round it is, with nothing of the Round itself.
    id: "06d-visitor-join-round-under-way-crowd",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(
        room,
        Array.from({ length: 22 }, (_, i) => `Friend ${i + 1}`),
      );
      await startRound(room, { format: "middle-ground" });
      await openRoom(page, room, "visitor");
      await expect(page.getByText(/Round 1 · Middle Ground/)).toBeVisible();
      return room;
    },
  },
  {
    id: "10b-visitor-host-pin-checking",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await holdIntent(page, "claim-host-pin");
      await openRoom(page, room, "visitor");
      await page.getByRole("button", { name: "I'm the Host" }).click();
      await page.getByLabel("Your Host PIN").fill("4821");
      await page.getByRole("button", { name: "Continue as the Host" }).click();
      await expect(page.getByRole("button", { name: /Checking your PIN/ })).toBeVisible();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    id: "13c-host-planning-edit-prompt-empty",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza"]);
      await openRoom(page, room, "host");
      await page.getByRole("button", { name: "Actions for “Pineapple belongs on pizza”" }).click();
      // On a phone the actions open as a sheet: let it finish rising before pressing.
      await page.waitForTimeout(500);
      await page.getByRole("menuitem", { name: "Edit “Pineapple belongs on pizza”" }).click();
      await page.getByRole("textbox", { name: "Prompt text" }).fill("");
      await page.locator(".rename-row").getByRole("button", { name: "Save" }).click();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    // A select open, as a popover or a bottom sheet: captured once the sheet has risen and
    // faded in, so the page doesn't show through it mid-transition.
    id: "16-host-planning-select-open",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza"]);
      await openRoom(page, room, "host");
      await page.getByRole("combobox", { name: "Format" }).first().click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await settled(page, ".dr-menu");
      return room;
    },
  },
  {
    // A Round with a Surprise Prompt (the veiled glyph), and a Prompt's actions open.
    id: "13d-host-planning-prompt-actions",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      await room.host.act(
        {
          type: "add-round",
          setup: { format: "surrounded", centerId: null, exchangeSeconds: 120 },
          prompts: [
            { text: "Pineapple belongs on pizza", surprise: false },
            { text: "Cats are better than dogs", surprise: true },
            { text: "Cereal is a soup", surprise: false },
          ],
        },
        (view) => (view.lineup?.length ?? 0) > 0,
      );
      await openRoom(page, room, "host");
      await page.getByRole("button", { name: "Actions for “Cats are better than dogs”" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await settled(page, ".dr-menu");
      return room;
    },
  },
  {
    // Picking Prompts: one already Added, two picked, the add bar counting them.
    id: "15b-host-planning-prompts-picked",
    async open(page, baseURL) {
      const room = await roomWithPromptPickerOpen(page, baseURL);
      await page.getByRole("checkbox", { name: "A hot dog is a sandwich" }).click();
      await page.getByRole("checkbox", { name: "Cereal is a soup" }).click();
      await expect(page.getByRole("button", { name: "Add 2 Prompts" })).toBeVisible();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    // The toast that says what was just added, and the Added marks it left behind.
    id: "15c-host-planning-prompts-added",
    async open(page, baseURL) {
      const room = await roomWithPromptPickerOpen(page, baseURL);
      await page.getByRole("checkbox", { name: "A hot dog is a sandwich" }).click();
      await page.getByRole("checkbox", { name: "Cereal is a soup" }).click();
      await page.getByRole("button", { name: "Add 2 Prompts" }).click();
      await expect(page.getByText("Added 2 Prompts to Round 1.")).toBeVisible();
      await page.locator("[data-slot=toast]").first().hover();
      return room;
    },
  },
  {
    // Writing your own, with Prompts saved in this browser (#154): each has a Forget link,
    // beside Add, or beside Added for the one already in the Round.
    id: "15d-host-planning-saved-prompts",
    async open(page, baseURL) {
      // Saved as the app saves them: this browser's list, newest first.
      const saved = [
        "Group chats should have a mute-all button",
        "Meetings could mostly be a message",
        "Pineapple belongs on pizza",
      ];
      await page.addInitScript(
        ({ key, prompts }) => {
          localStorage.setItem(key, JSON.stringify(prompts));
        },
        { key: CUSTOM_PROMPTS_KEY, prompts: saved },
      );
      const room = await roomWithPromptPickerOpen(page, baseURL);
      await page.getByRole("combobox", { name: "Prompts from" }).click();
      await expect(page.getByRole("listbox")).toBeVisible();
      // On a phone the list opens as a sheet: let it finish rising before pressing.
      await settled(page, ".dr-menu");
      await page.getByRole("option", { name: "Write your own" }).click();
      await expect(page.getByRole("listbox")).toHaveCount(0);
      for (const text of saved) {
        await expect(page.getByRole("button", { name: `Forget “${text}”` })).toBeVisible();
      }
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    id: "17b-host-waiting-room-rename-empty",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada Lovelace", "Linus"]);
      await openRoom(page, room, "host");
      await page.getByRole("button", { name: "Actions for Ada Lovelace" }).click();
      // On a phone the actions open as a sheet: let it finish rising before pressing.
      await page.waitForTimeout(500);
      await page.getByRole("menuitem", { name: "Rename…" }).click();
      const field = page.getByRole("textbox", { name: "New nickname for Ada Lovelace" });
      await expect(field).toBeFocused();
      await field.fill("");
      await page.locator(".rename-row").getByRole("button", { name: "Save" }).click();
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    // Two Rounds of two Prompts, so the reorder arrows show enabled and disabled side by side.
    id: "13b-host-planning-reorder",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", open: false });
      await planRound(room, { format: "spectrum" }, DEFAULT_PROMPTS);
      await planRound(room, { format: "middle-ground", sides: ["Cats", "Dogs"] }, [
        "Who makes the better pet",
        "Who rules the house",
      ]);
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    id: "02-room-not-found",
    async open(page) {
      await page.goto("/r/nosuchroom123");
      await expect(page.getByRole("heading", { name: "Room not found" })).toBeVisible();
      return null;
    },
  },
  {
    id: "02b-page-not-found",
    async open(page) {
      await page.goto("/nowhere");
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
      return null;
    },
  },
  {
    id: "03-room-connecting",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await page.routeWebSocket(/\/api\/parties\//, () => {
        /* never connects */
      });
      await page.goto(`/r/${room.id}`);
      await expect(page.locator("main").getByText("Connecting to the Room…")).toBeVisible();
      return room;
    },
  },
  {
    id: "03b-room-still-trying",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await page.routeWebSocket(/\/api\/parties\//, () => {
        /* never connects */
      });
      await page.goto(`/r/${room.id}`);
      await expect(
        page.locator("main").getByText("Still trying. Check your connection, then try again."),
      ).toBeVisible({
        timeout: 15_000,
      });
      return room;
    },
  },
  {
    // A Participant in the Waiting Room whose connection drops and doesn't come back: only
    // the first connection is routed through to the Room; the page then goes offline, so
    // every attempt after the drop fails.
    id: "03c-room-reconnecting",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada] = await join(room, ["Ada"]);
      const connections: WebSocketRoute[] = [];
      let attempts = 0;
      await page.routeWebSocket(
        (url) => url.pathname.startsWith("/api/parties/") && ++attempts === 1,
        (ws) => {
          connections.push(ws);
          ws.connectToServer();
        },
      );
      await openAs(page, room, ada.token);
      await expect(page.getByText("You're in.", { exact: false })).toBeVisible();
      await page.context().setOffline(true);
      await connections[0]?.close();
      await expect(page.locator("main").getByText("Reconnecting to the Room…")).toBeVisible();
      return room;
    },
  },
  {
    id: "04-room-removed",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada] = await join(room, ["Ada"]);
      await room.host.act({ type: "remove-person", personId: ada.personId }, (v) =>
        Boolean(!v.waitingRoom?.people.some((p) => p.id === ada.personId)),
      );
      await openAs(page, room, ada.token);
      await expect(page.getByRole("heading", { name: /removed/ })).toBeVisible();
      return room;
    },
  },
  {
    id: "07-visitor-join-participants-full",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", participantLimit: 2 });
      await join(room, ["Ada", "Linus"]);
      await openRoom(page, room, "visitor");
      return room;
    },
  },
  {
    id: "08-visitor-join-room-full",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin", participantLimit: 1 });
      await join(room, ["Ada"]);
      await join(
        room,
        Array.from({ length: 25 }, (_, i) => `Watcher ${i + 1}`),
        "spectator",
      );
      await openRoom(page, room, "visitor");
      return room;
    },
  },
  {
    id: "11-ended-visitor",
    async open(page, baseURL) {
      const { room } = await endedRoom(baseURL);
      await openAs(page, room, null);
      await expect(page.getByRole("heading", { name: "This Room has ended" })).toBeVisible();
      return room;
    },
  },
  {
    // An Ended Room offers no Host PIN form (#108), so 12 is now the Live lockout.
    id: "12-visitor-host-pin-locked",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [guesser] = await join(room, ["Guesser"]);
      for (let i = 0; i < PIN_MAX_FAILURES; i++) {
        guesser.send({ type: "claim-host-pin", pin: "0000" });
      }
      await expect.poll(() => guesser.rejections.length).toBe(PIN_MAX_FAILURES);
      await openRoom(page, room, "visitor");
      await page.getByRole("button", { name: "I'm the Host" }).click();
      await page.getByLabel("Your Host PIN").fill("9999");
      await page.getByRole("button", { name: "Continue as the Host" }).click();
      await expect(page.getByLabel("Your Host PIN")).toHaveAttribute("aria-invalid", "true");
      await page.mouse.move(0, 0);
      return room;
    },
  },
  {
    id: "70-ended-recap-participant",
    async open(page, baseURL) {
      const { room, ada } = await endedRoom(baseURL);
      await openAs(page, room, ada.token);
      await expect(page.getByRole("heading", { name: "Recap" })).toBeVisible();
      return room;
    },
  },
  {
    // The Host's end card after a night where a mind changed: the standout Prompt in the
    // amoeba, "Run another night", Floor time, and a Spectrum summary with the Host absent.
    id: "72-ended-recap-host",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace] = await join(room, ["Ada", "Linus", "Grace"]);
      await startRound(room, { format: "spectrum" });
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      grace.send({ type: "lock-in", position: 75 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "reveal",
      );
      room.host.send({ type: "give-floor", personId: linus.personId });
      linus.send({ type: "set-mood", mood: "surprised" });
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      linus.send({ type: "move-position", position: 50, settled: true });
      await room.host.until(
        (v) =>
          v.stage?.format === "spectrum" &&
          v.stage.spectrum.people.some((p) => p.nickname === "Linus" && p.position === 50),
        "Linus moved",
      );
      await room.host.act(
        { type: "take-floor", personId: linus.personId },
        (v) => v.floor?.holders.length === 0,
      );
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      ada.send({ type: "set-mood", mood: "amused" });
      linus.send({ type: "set-mood", mood: "thinking" });
      grace.send({ type: "set-mood", mood: "love" });
      await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
      await room.host.act({ type: "end-room" }, (v) => v.phase === "ended");
      await openAs(page, room, room.host.token);
      await expect(page.getByRole("link", { name: "Run another night" })).toBeVisible();
      return room;
    },
  },
  {
    id: "71-live-recap-open",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "spectrum" });
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "reveal",
      );
      await openRoom(page, room, ada);
      await page.getByText("Recap so far", { exact: true }).click();
      return room;
    },
  },
  {
    // The Recap after a Prompt that two Spectators set a Mood on (#143): their own
    // "Spectators" line, apart from the Moods of the people Playing. Seen by a Spectator.
    id: "73-ended-recap-spectator-moods",
    async open(page, baseURL) {
      const { room, margaret } = await watchedRoom(baseURL);
      await openAs(page, room, margaret.token);
      await expect(page.getByText("Spectators", { exact: true })).toBeVisible();
      return room;
    },
  },
  {
    // The Recap's atoms (#168): a Starburst for a spread-out Spectrum Prompt and the Sides
    // over the bowl for a Middle Ground Prompt, seen by Ada, who ended on Strongly Disagree.
    id: "74-ended-recap-atoms",
    async open(page, baseURL) {
      const { room, ada } = await atomsNight(baseURL);
      await openAs(page, room, ada.token);
      await expect(page.getByText("Who makes the better pet")).toBeVisible();
      return room;
    },
  },
  {
    // The same night seen by a Participant (#143).
    id: "73b-ended-recap-spectator-moods-participant",
    async open(page, baseURL) {
      const { room, ada } = await watchedRoom(baseURL);
      await openAs(page, room, ada.token);
      await expect(page.getByText("Spectators", { exact: true })).toBeVisible();
      return room;
    },
  },
  {
    id: "24-waiting-room-co-host",
    async open(page, baseURL) {
      const { room, ada } = await coHostRoom(baseURL);
      await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza"]);
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    // A full Waiting Room with a Round planned (#151): 20-character names (the last one as wide
    // as a nickname gets, and a Co-Host, so it has to truncate), the roster pushing Start the
    // Round far down the page, and the way back to it.
    id: "21b-waiting-room-crowd-start-host",
    async open(page, baseURL) {
      const { room } = await crowd(baseURL, 14);
      const [wide] = await join(room, ["W".repeat(20)]);
      room.host.send({ type: "grant-co-host", personIds: [wide.personId] });
      await wide.until((view) => Boolean(view.coHost), "Co-Host");
      await join(room, longNames(17).slice(14), "spectator");
      await planRound(room, { format: "spectrum" }, ["Pineapple belongs on pizza"]);
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    // Between Rounds after the first: Up next leads the Host's page and the invite folds away.
    id: "17c-host-waiting-room-after-round",
    async open(page, baseURL) {
      const { room } = await afterFirstRound(baseURL);
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    // A Participant between Rounds after the first: the green room says Round 2 is up next.
    id: "22b-waiting-room-participant-after-round",
    async open(page, baseURL) {
      const { room, ada } = await afterFirstRound(baseURL);
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    // Six on Strongly Agree: the crowd leaves the labels no room beside the notch, so the
    // hairline atom at the arc's centre gives way (and the arc and the notch still show).
    id: "35b-spectrum-strongly-crowd",
    async open(page, baseURL) {
      const { room, people } = await crowdOnOneNotch(baseURL, 6, 100);
      await openRoom(page, room, people[0]);
      return room;
    },
  },
  {
    // The Host's view after the reveal, with five or six people on each pole and the people to call
    // on ringed: the called rings widen only their own electrons, and the crowds stay in the drawing.
    id: "35c-spectrum-poles-calling-aids",
    async open(page, baseURL) {
      const { room, people } = await crowd(baseURL, 15);
      await startRound(room, { format: "spectrum" });
      const places = [...Array(6).fill(0), ...Array(5).fill(100), ...Array(4).fill(50)];
      people.forEach((bot, i) => bot.send({ type: "lock-in", position: places[i] }));
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "the reveal",
      );
      await room.host.until(
        (v) =>
          v.stage?.format === "spectrum" && Boolean(v.stage.spectrum.callingAids?.furthestApart),
        "who is furthest apart",
      );
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    id: "36-spectrum-spectator",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      const [margaret] = await join(room, ["Margaret"], "spectator");
      await startRound(room, { format: "spectrum" });
      ada.send({ type: "lock-in", position: 20 });
      await ada.until(
        (v) =>
          v.stage?.format === "spectrum" &&
          Boolean(v.stage.spectrum.people.find((p) => p.personId === ada.personId)?.lockedIn),
      );
      void linus;
      await openRoom(page, room, margaret);
      return room;
    },
  },
  {
    // A Spectator who has picked a Mood (#143): the row under the line saying it's for the
    // Recap, with theirs pressed.
    id: "36b-spectrum-spectator-mood-picked",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada", "Linus"]);
      const [margaret] = await join(room, ["Margaret"], "spectator");
      await startRound(room, { format: "spectrum" });
      await margaret.act(
        { type: "set-mood", mood: "thinking" },
        (v) => v.stage?.spectator?.mood === "thinking",
      );
      await openRoom(page, room, margaret);
      await expect(page.getByRole("button", { name: "Thinking" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      return room;
    },
  },
  {
    // A Spectator on the Prompt's summary card (#143): the Mood row has gone, and a line says
    // which Mood of theirs is in the Recap. The tally is only of the people Playing.
    id: "36c-spectrum-spectator-summary",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      const [margaret] = await join(room, ["Margaret"], "spectator");
      await startRound(room, { format: "spectrum" });
      await margaret.act(
        { type: "set-mood", mood: "thinking" },
        (v) => v.stage?.spectator?.mood === "thinking",
      );
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "reveal",
      );
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      ada.send({ type: "set-mood", mood: "amused" });
      linus.send({ type: "set-mood", mood: "love" });
      await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
      await openRoom(page, room, margaret);
      await expect(page.getByText("is in the Recap")).toBeVisible();
      return room;
    },
  },
  {
    id: "37-spectrum-co-host-not-playing",
    async open(page, baseURL) {
      const { room, ada } = await coHostRoom(baseURL);
      await ada.act(
        { type: "set-playing", playing: false },
        (v) => v.coHost?.playingNextRound === false,
      );
      await startRound(room, { format: "spectrum" });
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    id: "38-spectrum-host-playing",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "spectrum" }, { hostPlaying: true });
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    // A Prompt from a Spicy Pack: Jost 700 in a still amoeba (#99).
    id: "39-spectrum-spicy-participant",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada] = await join(room, ["Ada", "Linus"]);
      await room.host.act(
        {
          type: "add-round",
          setup: { format: "spectrum" },
          prompts: [{ text: "Voting should be compulsory", surprise: false, spicy: true }],
        },
        (view) => (view.lineup?.length ?? 0) > 0,
      );
      await room.host.act(
        { type: "start-round", hostPlaying: false },
        (view) => view.stage?.format === "spectrum",
      );
      await ada.until((view) => view.stage?.format === "spectrum", "the Round to start");
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    // Prompt 2 of the same Round: the amoeba's fill moves on (#99).
    id: "39b-spectrum-prompt-two-participant",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "spectrum" });
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "reveal",
      );
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      ada.send({ type: "set-mood", mood: "amused" });
      linus.send({ type: "set-mood", mood: "thinking" });
      await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
      await room.host.act({ type: "advance" }, (v) => v.stage?.promptNumber === 2);
      await ada.until((v) => v.stage?.promptNumber === 2, "Prompt 2");
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    // A long Prompt: the amoeba grows round four lines or more, words whole (#99). A
    // Round planned and dropped first makes this Round r4, so the amoeba is sky.
    id: "39c-spectrum-long-prompt-participant",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada] = await join(room, ["Ada", "Linus"]);
      await startAfterDroppedRound(room, { format: "spectrum" }, 2, [
        "Everyone should spend a year working a job they would never choose, because it teaches more than any degree",
      ]);
      await ada.until((view) => view.stage?.format === "spectrum", "the Round to start");
      await openRoom(page, room, ada);
      return room;
    },
  },
  {
    id: "42-middle-ground-revealed-participant",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const people = await join(room, ["Ada", "Linus", "Grace", "Theo"]);
      await startRound(room, { format: "middle-ground" });
      for (const [i, bot] of people.entries()) {
        await bot.act({ type: "pick-side", side: (i % 2) as 0 | 1 }, (v) =>
          Boolean(
            v.stage?.format === "middle-ground" && v.stage.middleGround.yours?.side === i % 2,
          ),
        );
        await bot.act({ type: "choose-middle", stepIn: i === 1 }, (v) =>
          Boolean(
            v.stage?.format === "middle-ground" &&
            v.stage.middleGround.yours?.inMiddle === (i === 1),
          ),
        );
      }
      await room.host
        .act({ type: "reveal-positions" }, (v) =>
          Boolean(v.stage?.format === "middle-ground" && v.stage.middleGround.step === "revealed"),
        )
        .catch(() => undefined);
      await openRoom(page, room, people[0]);
      return room;
    },
  },
  {
    // The Host's view of a revealed Middle Ground (#88): three people on each Side and two in
    // the bowl, each one tappable.
    id: "44-middle-ground-revealed-host",
    async open(page, baseURL) {
      const room = await revealedMiddleGround(baseURL);
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    // The orbit menu on a Middle Ground atom (#88): a sheet on a phone, an orbit wider.
    id: "45-middle-ground-orbit-menu",
    screenOnly: true,
    async open(page, baseURL) {
      const room = await revealedMiddleGround(baseURL);
      await openRoom(page, room, "host");
      await openActions(page, "Ada, actions");
      return room;
    },
  },
  {
    // The orbit menu on one Spectrum electron (#88), while Theo holds the Floor.
    id: "35d-spectrum-orbit-menu",
    screenOnly: true,
    async open(page, baseURL) {
      const room = await revealedSpectrum(baseURL);
      await openRoom(page, room, "host");
      await openActions(page, "Ada, actions");
      return room;
    },
  },
  {
    // A crowd on the Spectrum opens as a list (#88): fifteen long nicknames on one notch.
    id: "35e-spectrum-orbit-menu-crowd",
    screenOnly: true,
    async open(page, baseURL) {
      const { room } = await crowdOnOneNotch(baseURL);
      await openRoom(page, room, "host");
      await openActions(page, page.locator(".dr-targets__target.is-crowd").first());
      return room;
    },
  },
  {
    // A person chosen from a crowd (#88): in the same sheet with Back, or beside the list.
    id: "35f-spectrum-orbit-menu-person",
    screenOnly: true,
    async open(page, baseURL) {
      const { room } = await crowdOnOneNotch(baseURL);
      await openRoom(page, room, "host");
      await openActions(page, page.locator(".dr-targets__target.is-crowd").first());
      await openSubmenu(page, ".dr-orbit-menu__person", /Give the Floor/);
      return room;
    },
  },
  {
    // More…, two levels into a crowd (#88): their Waiting Room actions, with one Back.
    id: "35g-spectrum-orbit-menu-more",
    screenOnly: true,
    async open(page, baseURL) {
      const { room } = await crowdOnOneNotch(baseURL);
      await openRoom(page, room, "host");
      await openActions(page, page.locator(".dr-targets__target.is-crowd").first());
      await openSubmenu(page, ".dr-orbit-menu__person", /Give the Floor/);
      await openSubmenu(page, ".dr-orbit-menu__more", "Remove from Room");
      return room;
    },
  },
  {
    // The orbit menu on a Challenger in Surrounded (#88): the Center holds the Floor, so it adds.
    id: "58-surrounded-orbit-menu",
    screenOnly: true,
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus", "Grace", "Theo"]);
      await startRound(room, { format: "surrounded", centerId: linus.personId });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair),
      );
      await openRoom(page, room, "host");
      await openActions(page, "Grace, actions");
      return room;
    },
  },
  {
    // Surrounded's Center has the Floor by the Format's rules: only to take it back (#88).
    id: "59-surrounded-orbit-menu-take-back",
    screenOnly: true,
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus", "Grace", "Theo"]);
      await startRound(room, { format: "surrounded", centerId: linus.personId });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair),
      );
      await openRoom(page, room, "host");
      await openActions(page, "Linus, actions");
      return room;
    },
  },
  {
    id: "43-middle-ground-spectator",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      await join(room, ["Ada", "Linus"]);
      const [margaret] = await join(room, ["Margaret"], "spectator");
      await startRound(room, { format: "middle-ground" });
      await openRoom(page, room, margaret);
      return room;
    },
  },
  {
    // The Floor between Rounds (#101): no Stage, so it's a card of its own, shown because Ada
    // has it and Linus's hand is still up. The Host gives it to Linus in one tap.
    id: "62-floor-between-rounds-host",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus", "Grace"]);
      await room.host.act({ type: "give-floor", personId: ada.personId }, (v) =>
        Boolean(v.floor?.holders.some((h) => h.personId === ada.personId)),
      );
      await linus.act({ type: "raise-hand" }, (v) =>
        Boolean(v.floor?.raisedHands.some((h) => h.personId === linus.personId)),
      );
      await openRoom(page, room, "host");
      await expect(page.getByRole("button", { name: "Give it to Linus" })).toBeVisible();
      return room;
    },
  },
  {
    // The end of the night (#153): a Round has been played and the Lineup has none left, so
    // the Host's page leads with End the Room, then "Recap so far". (62 is a Room that never
    // played a Round, which still leads with the invite.)
    id: "62b-end-of-night-host",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace] = await join(room, ["Ada", "Linus", "Grace"]);
      await startRound(room, { format: "spectrum" }, { prompts: ["Pineapple belongs on pizza"] });
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      grace.send({ type: "lock-in", position: 75 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "reveal",
      );
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      for (const bot of [ada, linus, grace]) bot.send({ type: "set-mood", mood: "thinking" });
      await room.host.until((v) => v.stage?.checkIn?.status === "closed", "check-in closed");
      await room.host.act({ type: "advance" }, (v) => v.stage === null);
      await openRoom(page, room, "host");
      await expect(page.getByRole("heading", { name: "No Rounds left to play" })).toBeVisible();
      return room;
    },
  },
  {
    // The speaking timer's last 10 seconds: the arc turns ink and drops its keyline (#100).
    // The shortest timer is 10 seconds, so the turn starts low; capture it before it runs out.
    id: "60b-floor-timer-low",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "middle-ground" });
      await room.host.act(
        { type: "set-floor-timer", seconds: FLOOR_TIMER_MIN_SECONDS },
        (v) => v.floor?.timerSeconds === FLOOR_TIMER_MIN_SECONDS,
      );
      await openRoom(page, room, linus);
      await room.host.act({ type: "give-floor", personId: ada.personId }, (v) =>
        Boolean(v.floor?.holders.some((h) => h.endsAt !== null)),
      );
      await expect(page.locator(".dr-floor .is-low")).toBeAttached();
      return room;
    },
  },
  {
    // Ada has answered the Mood Check-in, so its stripe steps down from the spark (#100).
    id: "61b-mood-check-in-answered",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus"]);
      await startRound(room, { format: "spectrum" });
      ada.send({ type: "lock-in", position: 20 });
      linus.send({ type: "lock-in", position: 80 });
      await room.host.until(
        (v) => v.stage?.format === "spectrum" && v.stage.spectrum.step === "revealed",
        "the reveal",
      );
      await room.host.act({ type: "advance" }, (v) => v.stage?.checkIn?.status === "open");
      await ada.act(
        { type: "set-mood", mood: "amused" },
        (v) =>
          v.stage?.checkIn?.status === "open" && v.stage.checkIn.answered.includes(ada.personId),
      );
      await openRoom(page, room, ada);
      await expect(page.getByText("Thanks! Waiting for everyone else…")).toBeVisible();
      return room;
    },
  },
  {
    id: "53-surrounded-host",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus] = await join(room, ["Ada", "Linus", "Grace"]);
      await startRound(room, { format: "surrounded", centerId: linus.personId });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(
          v.stage?.format === "surrounded" &&
          v.stage.surrounded.chair?.challenger.personId === ada.personId,
        ),
      );
      await openRoom(page, room, "host");
      return room;
    },
  },
  {
    // The Chair stands open after Ada was voted out (#113): the dashed seat and its "Open"
    // pill, and the line saying how the last Exchange ended. Seen by Kiki, a Challenger.
    id: "55-surrounded-voted-out-open-chair",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace, dev, kiki] = await join(room, [
        "Ada",
        "Linus",
        "Grace",
        "Dev",
        "Kiki",
      ]);
      await startRound(room, { format: "surrounded", centerId: linus.personId });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair),
      );
      await grace.act({ type: "vote-remove", remove: true }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair?.votes.length === 1),
      );
      await dev.act({ type: "vote-remove", remove: true }, (v) =>
        Boolean(
          v.stage?.format === "surrounded" &&
          !v.stage.surrounded.chair &&
          v.stage.surrounded.exchanges.length === 1,
        ),
      );
      await openRoom(page, room, kiki);
      await expect(page.getByText("Ada was voted out.", { exact: false })).toBeVisible();
      return room;
    },
  },
  {
    // An Exchange with 2 of 3 votes to remove the Challenger: the mustard badge beside the
    // Chair (#113). Seen by Sam, who hasn't voted.
    id: "56-surrounded-votes",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace, dev, , sam] = await join(room, [
        "Ada",
        "Linus",
        "Grace",
        "Dev",
        "Kiki",
        "Sam",
      ]);
      await startRound(room, { format: "surrounded", centerId: linus.personId });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair),
      );
      for (const [voter, count] of [
        [grace, 1],
        [dev, 2],
      ] as const) {
        await voter.act({ type: "vote-remove", remove: true }, (v) =>
          Boolean(
            v.stage?.format === "surrounded" && v.stage.surrounded.chair?.votes.length === count,
          ),
        );
      }
      await openRoom(page, room, sam);
      await expect(page.locator(".dr-atoms__votes-number")).toBeAttached();
      return room;
    },
  },
  {
    // The last 10 seconds of an Exchange: the timer's stripe on the bond turns ink (#113).
    // The shortest Exchange the Lineup allows, opened once fewer than 10 seconds are left.
    id: "57-surrounded-low-time",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada, linus, grace] = await join(room, ["Ada", "Linus", "Grace"]);
      await startRound(room, {
        format: "surrounded",
        centerId: linus.personId,
        exchangeSeconds: MIN_EXCHANGE_SECONDS,
      });
      await ada.act({ type: "take-chair" }, (v) =>
        Boolean(v.stage?.format === "surrounded" && v.stage.surrounded.chair),
      );
      await page.waitForTimeout((MIN_EXCHANGE_SECONDS - 9) * 1000);
      await openRoom(page, room, grace);
      await expect(page.locator(".dr-atoms__clock.is-low")).toBeVisible();
      return room;
    },
  },
  {
    // A long word in the Prompt: the type steps down so it stays whole (#99). A Round
    // planned and dropped first makes this Round r5, so the amoeba is mustard.
    id: "54-surrounded-long-word-participant",
    async open(page, baseURL) {
      const room = await createRoom(baseURL, { hostNickname: "Robin" });
      const [ada] = await join(room, ["Ada", "Linus", "Grace"]);
      await startAfterDroppedRound(
        room,
        { format: "surrounded", centerId: null, exchangeSeconds: 90 },
        3,
        ["Microtransactions are quietly ruining videogames for everyone"],
      );
      await ada.until((view) => view.stage?.format === "surrounded", "the Round to start");
      await openRoom(page, room, ada);
      return room;
    },
  },
];

export const SURFACES: Surface[] = [...harness, ...extra].sort((a, b) => a.id.localeCompare(b.id));
