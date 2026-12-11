// @vitest-environment jsdom
// The orbit menu (#88): a Host or Co-Host gives, adds or takes the Floor, and reaches a
// person's other actions, by tapping their electron on any Stage. Nobody else gets a target,
// and nothing is tappable before a reveal. The views are the Room's own, made by its rules.
import "../lib/testing/jsdom";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { ref, shallowRef } from "vue";
import { registerAsker, type Question } from "../lib/ask";
import { settle } from "../lib/testing/jsdom";
import { apply, createRoom, type Actor, type Intent, type RoomState, viewFor } from "../room/room";
import type { Rejection, View } from "../room/room";
import type { RoundSetup } from "../room/lineup";

const room = {
  view: shallowRef<View | null>(null),
  rejection: shallowRef<Rejection | null>(null),
  status: ref<"open">("open"),
  recap: shallowRef(null),
  send: vi.fn<(intent: Intent) => void>(),
  reconnect: vi.fn(),
};

// The Room's connection is the boundary: everything on this side of it is real.
vi.mock("../lib/useRoom", () => ({ useRoom: () => room }));

const { default: RoomPage } = await import("./RoomPage.vue");

let unregister = () => {};
let asked: Question[] = [];
let answer = true;

enableAutoUnmount(afterEach);
beforeEach(() => {
  room.send.mockClear();
  asked = [];
  answer = true;
  unregister = registerAsker((question) => {
    asked.push(question);
    return Promise.resolve(answer);
  });
});
afterEach(() => {
  unregister();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const host: Actor = { token: "host-device" };
const ada: Actor = { token: "ada-device" };
const linus: Actor = { token: "linus-device" };
const grace: Actor = { token: "grace-device" };
const margaret: Actor = { token: "margaret-device" };
const jo: Actor = { token: "jo-device" };

let clock = 10_000;

function run(state: RoomState, ...steps: [Intent, Actor][]): RoomState {
  return steps.reduce((current, [intent, actor], i) => {
    clock += 1;
    const result = apply(current, intent, actor, clock);
    if (result.rejection) throw new Error(`step ${i} refused: ${result.rejection.message}`);
    return result.state;
  }, state);
}

const joinAs = (nickname: string, as: "participant" | "spectator" = "participant"): Intent => ({
  type: "join",
  nickname,
  as,
});

const idOf = (state: RoomState, nickname: string): string => {
  const people = viewFor(state, host).waitingRoom!.people;
  return people.find((p) => p.nickname === nickname)!.id;
};

/** A Live Room: Robin hosting, Ada, Linus and Grace in, Margaret watching. */
function peopled(): RoomState {
  const created = createRoom({ hostSecret: "secret-123", hostNickname: "Robin", pin: "4821" }, 0);
  if ("rejection" in created) throw new Error(created.rejection.message);
  return run(
    created.state,
    [{ type: "claim-host", hostSecret: "secret-123" }, host],
    [{ type: "open-room" }, host],
    [joinAs("Ada"), ada],
    [joinAs("Linus"), linus],
    [joinAs("Grace"), grace],
    [joinAs("Margaret", "spectator"), margaret],
  );
}

const SETUPS: Record<"spectrum" | "middle-ground" | "surrounded", RoundSetup> = {
  spectrum: { format: "spectrum" },
  "middle-ground": { format: "middle-ground", sides: ["Cats", "Dogs"] },
  surrounded: { format: "surrounded", centerId: null, exchangeSeconds: 90 },
};

function started(format: keyof typeof SETUPS): RoomState {
  return run(
    peopled(),
    [
      {
        type: "add-round",
        setup: SETUPS[format],
        prompts: [{ text: "Pineapple belongs on pizza", surprise: false }],
      },
      host,
    ],
    [{ type: "start-round", hostPlaying: false }, host],
  );
}

/** Revealed, with Ada, Linus and Grace spread out: Ada and Linus at the poles. */
function spectrumRevealed(positions: [number, number, number] = [0, 100, 50]): RoomState {
  const state = started("spectrum");
  return run(
    state,
    [{ type: "lock-in", position: positions[0] }, ada],
    [{ type: "lock-in", position: positions[1] }, linus],
    [{ type: "lock-in", position: positions[2] }, grace],
  );
}

function middleRevealed(): RoomState {
  const state = started("middle-ground");
  return run(
    state,
    [{ type: "pick-side", side: 0 }, ada],
    [{ type: "pick-side", side: 1 }, linus],
    [{ type: "pick-side", side: 0 }, grace],
    [{ type: "choose-middle", stepIn: true }, ada],
    [{ type: "choose-middle", stepIn: false }, linus],
    [{ type: "choose-middle", stepIn: false }, grace],
  );
}

/** Linus is the Center and Ada is in the Chair: each has the Floor by the Format's rules. */
function surroundedExchange(): RoomState {
  const state = started("surrounded");
  return run(state, [{ type: "volunteer-center" }, linus], [{ type: "take-chair" }, ada]);
}

const coHost = (state: RoomState, nickname: string) =>
  run(state, [{ type: "grant-co-host", personIds: [idOf(state, nickname)] }, host]);

async function open(state: RoomState, viewer: Actor) {
  room.view.value = viewFor(state, viewer);
  const wrapper = mount(RoomPage, { props: { roomId: "dwqrm6w4s7" }, attachTo: document.body });
  await settle();
  return wrapper;
}

/** The Room moved on under the open page. */
async function update(state: RoomState, viewer: Actor) {
  room.view.value = viewFor(state, viewer);
  await settle();
}

const targets = () => [
  ...document.querySelectorAll<HTMLButtonElement>('button[aria-label$=", actions"]'),
];
const targetNames = () => targets().map((t) => t.getAttribute("aria-label"));
const target = (name: string) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="${name}, actions"]`)!;

/** The open menu and its open submenus, outermost first. */
const menus = () => [...document.querySelectorAll<HTMLElement>('[role="menu"][data-open]')];
/** The items of the deepest open menu: not those of the levels under it. */
const items = () => {
  const menu = menus().at(-1);
  return [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])].filter(
    (i) => i.closest('[role="menu"]') === menu,
  );
};
/** What an item reads as: a sheet's opened row reads as Back, not as itself. */
const reads = (i: Element) =>
  (i.querySelector(".dr-orbit-menu__row") ?? i).textContent!.replace(/\s+/g, " ").trim();
const labels = () => items().map(reads);
const item = (label: string) => items().find((i) => reads(i) === label)!;
/** The row a sheet's submenu leaves on top: pressing it goes back. */
const backRow = () =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"][data-open]')].at(-1)!;

async function tap(name: string) {
  target(name).focus();
  target(name).click();
  await settle();
  await settle();
}

async function choose(label: string) {
  item(label).click();
  await settle();
  await settle();
}

async function press(key: string) {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  await settle();
  await settle();
}

describe("who can tap", () => {
  const stages = {
    spectrum: spectrumRevealed,
    "middle ground": middleRevealed,
    surrounded: surroundedExchange,
  };

  it.each(Object.entries(stages))(
    "gives the Host and a Co-Host a target for each person on the %s Stage",
    async (_, make) => {
      const state = coHost(make(), "Grace");
      for (const viewer of [host, grace]) {
        const wrapper = await open(state, viewer);
        expect(targetNames()).toHaveLength(3);
        expect(targetNames()).toEqual(
          expect.arrayContaining(["Ada, actions", "Grace, actions", "Linus, actions"]),
        );
        wrapper.unmount();
      }
    },
  );

  it.each(Object.entries(stages))("gives nobody else one on the %s Stage", async (_, make) => {
    let state = make();
    state = run(state, [joinAs("Jo"), jo]);
    for (const viewer of [ada, linus, margaret, jo]) {
      const wrapper = await open(state, viewer);
      expect(targets()).toEqual([]);
      wrapper.unmount();
    }
  });

  it.each(["spectrum", "middle-ground"] as const)(
    "makes nothing tappable before the %s reveal, even for a Host who can peek",
    async (format) => {
      let state = coHost(started(format), "Grace");
      if (format === "spectrum") {
        state = run(state, [{ type: "move-position", position: 10 }, ada]);
      } else {
        state = run(
          state,
          [{ type: "pick-side", side: 0 }, ada],
          [{ type: "pick-side", side: 1 }, linus],
        );
      }
      for (const viewer of [host, grace]) {
        const wrapper = await open(state, viewer);
        expect(targets()).toEqual([]);
        wrapper.unmount();
      }
    },
  );

  it("loses its targets once a Prompt's summary takes the drawing's place", async () => {
    const state = run(spectrumRevealed(), [{ type: "advance" }, host]);
    await open(state, host);
    expect(targets()).toEqual([]);
  });
});

describe("the Floor from an electron", () => {
  it("gives it when nobody has it, adds when someone else does, and takes it back", async () => {
    let state = spectrumRevealed();
    await open(state, host);
    await tap("Ada");
    expect(labels()).toEqual(["Give the Floor", "More…"]);
    await choose("Give the Floor");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "give-floor",
      personId: idOf(state, "Ada"),
    });

    state = run(state, [{ type: "give-floor", personId: idOf(state, "Ada") }, host]);
    await update(state, host);
    await tap("Linus");
    await choose("Add to the Floor");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "give-floor",
      personId: idOf(state, "Linus"),
    });

    await tap("Ada");
    await choose("Take it back");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "take-floor",
      personId: idOf(state, "Ada"),
    });
  });

  it("only takes it back from the Surrounded Center and Chair", async () => {
    const state = surroundedExchange();
    await open(state, host);
    for (const name of ["Linus", "Ada"]) {
      await tap(name);
      expect(labels()).toEqual(["Take it back"]);
      await press("Escape");
    }
    await tap("Grace");
    expect(labels()).toEqual(["Add to the Floor", "More…"]);
  });

  it("gives the Surrounded Center and Chair no target once they lose the Floor", async () => {
    let state = surroundedExchange();
    await open(state, host);
    state = run(state, [{ type: "take-floor", personId: idOf(state, "Linus") }, host]);
    await update(state, host);
    expect(targetNames()).toHaveLength(2);
    expect(targetNames()).toEqual(expect.arrayContaining(["Ada, actions", "Grace, actions"]));
  });
});

describe("a person's other actions, behind More…", () => {
  it("offers the Waiting Room's own actions, and asks before removing", async () => {
    const state = spectrumRevealed();
    await open(state, host);
    await tap("Ada");
    await choose("More…");
    expect(labels()).toEqual(["Rename…", "Make Co-Host", "Remove from Room"]);
    answer = false;
    await choose("Remove from Room");
    expect(asked.map((q) => q.title)).toEqual(["Remove Ada?"]);
    expect(room.send).not.toHaveBeenCalled();

    await tap("Ada");
    await choose("More…");
    answer = true;
    await choose("Remove from Room");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "remove-person",
      personId: idOf(state, "Ada"),
    });
  });

  it("keeps Co-Host controls to the Host", async () => {
    const state = coHost(spectrumRevealed(), "Grace");
    await open(state, grace);
    await tap("Ada");
    await choose("More…");
    expect(labels()).toEqual(["Rename…", "Remove from Room"]);
  });

  it("makes someone a Co-Host", async () => {
    const state = spectrumRevealed();
    await open(state, host);
    await tap("Linus");
    await choose("More…");
    await choose("Make Co-Host");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "grant-co-host",
      personIds: [idOf(state, "Linus")],
    });
  });

  it("renames from a field beside the electron, then gives focus back to it", async () => {
    let state = spectrumRevealed();
    await open(state, host);
    await tap("Ada");
    await choose("More…");
    await choose("Rename…");
    const field = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
    expect(field.value).toBe("Ada");
    expect(document.activeElement).toBe(field);
    field.value = "Ada L";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.closest("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(room.send).toHaveBeenLastCalledWith({
      type: "rename-person",
      personId: idOf(state, "Ada"),
      nickname: "Ada L",
    });
    state = run(state, [
      { type: "rename-person", personId: idOf(state, "Ada"), nickname: "Ada L" },
      host,
    ]);
    await update(state, host);
    await settle();
    expect(document.querySelector('[role="dialog"] input')).toBeNull();
    expect(document.activeElement).toBe(target("Ada L"));
  });
});

describe("a crowd", () => {
  it("is one target listing everyone, each opening their own actions", async () => {
    const state = spectrumRevealed([0, 0, 0]);
    await open(state, host);
    expect(targetNames()).toEqual(["Ada, Linus and Grace, actions"]);
    await tap("Ada, Linus and Grace");
    expect(labels()).toEqual(["Ada", "Linus", "Grace"].map((n) => expect.stringContaining(n)));
    await choose(labels()[1]!);
    expect(labels()).toEqual(["Give the Floor", "More…"]);
    expect(menus().at(-1)!.textContent).toContain("Linus");
    await choose("More…");
    expect(labels()).toEqual(["Rename…", "Make Co-Host", "Remove from Room"]);
    await choose("Make Co-Host");
    expect(room.send).toHaveBeenLastCalledWith({
      type: "grant-co-host",
      personIds: [idOf(state, "Linus")],
    });
    expect(menus()).toEqual([]);
  });
});

describe("with a keyboard", () => {
  it("moves between actions with the arrow keys, and Escape returns to the electron", async () => {
    await open(spectrumRevealed(), host);
    await tap("Ada");
    expect(document.activeElement).toBe(item("Give the Floor"));
    await press("ArrowDown");
    expect(document.activeElement).toBe(item("More…"));
    await press("ArrowUp");
    expect(document.activeElement).toBe(item("Give the Floor"));
    await press("Escape");
    expect(menus()).toEqual([]);
    expect(document.activeElement).toBe(target("Ada"));
  });

  it("opens More… with the right arrow and goes back with the left", async () => {
    await open(spectrumRevealed(), host);
    await tap("Ada");
    await press("ArrowDown");
    await press("ArrowRight");
    expect(labels()).toEqual(["Rename…", "Make Co-Host", "Remove from Room"]);
    expect(document.activeElement).toBe(item("Rename…"));
    await press("ArrowLeft");
    expect(document.activeElement).toBe(item("More…"));
    await press("Escape");
    expect(document.activeElement).toBe(target("Ada"));
  });
});

describe("on a phone", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      (query: string) =>
        ({
          matches: query.includes("max-width: 419.98px"),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    // jsdom has no Web Animations, which a sheet dims the page with.
    Object.assign(Element.prototype, {
      animate: () => ({
        cancel() {},
        pause() {},
        play() {},
        finish() {},
        currentTime: 0,
        finished: Promise.resolve(),
        addEventListener() {},
        removeEventListener() {},
      }),
    });
  });

  it("opens a bottom sheet titled with the person's name", async () => {
    await open(spectrumRevealed(), host);
    await tap("Ada");
    const menu = menus()[0]!;
    expect(menu.dataset.presentation).toBe("sheet");
    expect(menu.querySelector(".dr-menu__title")!.textContent).toContain("Ada");
  });

  // The level below (More…, from a crowd) closes its branch in jsdom, which has no layout; the
  // capture surfaces step through it in a real browser (35g).
  it("shows a chosen person from a crowd in the same sheet, with Back", async () => {
    await open(spectrumRevealed([0, 0, 0]), host);
    await tap("Ada, Linus and Grace");
    // A sheet ignores a press while it's still opening, so press until the person's actions show.
    await vi.waitFor(async () => {
      await choose(labels()[1]!);
      expect(labels()).toEqual(["Give the Floor", "More…"]);
    });
    expect(menus().at(-1)!.dataset.presentation).toBe("sheet");
    expect(backRow().textContent).toContain("Back");
    backRow().click();
    await settle();
    await settle();
    expect(labels()).toHaveLength(3);
  });
});
