// @vitest-environment jsdom
// The Waiting Room's polish (#151): one line telling a Spectator they're watching, the
// Host's roster folded away while a Round is under way, a way down to Start the Round on a
// phone, and an invite link whose Room code stays whole. The views are the Room's own, made
// by its rules, so each Stage shows what it really would.
import "../lib/testing/jsdom";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { nextTick, ref, shallowRef } from "vue";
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

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const host: Actor = { token: "host-device" };
const ada: Actor = { token: "ada-device" };
const linus: Actor = { token: "linus-device" };
const margaret: Actor = { token: "margaret-device" };

let clock = 10_000;

/** Applies intents in order, failing loudly if any is refused. */
function run(state: RoomState, ...steps: [Intent, Actor][]): RoomState {
  return steps.reduce((current, [intent, actor], i) => {
    clock += 1;
    const result = apply(current, intent, actor, clock);
    if (result.rejection) throw new Error(`step ${i} refused: ${result.rejection.message}`);
    return result.state;
  }, state);
}

const joinAs = (nickname: string, as: "participant" | "spectator"): Intent => ({
  type: "join",
  nickname,
  as,
});

/** A Live Room, its Host Robin, before any Round is planned. */
function emptyRoom(): RoomState {
  const created = createRoom({ hostSecret: "secret-123", hostNickname: "Robin", pin: "4821" }, 0);
  if ("rejection" in created) throw new Error(created.rejection.message);
  return run(
    created.state,
    [{ type: "claim-host", hostSecret: "secret-123" }, host],
    [{ type: "open-room" }, host],
  );
}

/** Ada and Linus have joined as Participants, and Margaret as a Spectator. */
const peopled = (state: RoomState) =>
  run(
    state,
    [joinAs("Ada", "participant"), ada],
    [joinAs("Linus", "participant"), linus],
    [joinAs("Margaret", "spectator"), margaret],
  );

const SETUPS: Record<string, RoundSetup> = {
  spectrum: { format: "spectrum" },
  "middle-ground": { format: "middle-ground", sides: ["Cats", "Dogs"] },
  surrounded: { format: "surrounded", centerId: null, exchangeSeconds: 90 },
};

const planned = (state: RoomState, format = "spectrum") =>
  run(state, [
    {
      type: "add-round",
      setup: SETUPS[format],
      prompts: [{ text: "Pineapple belongs on pizza", surprise: false }],
    },
    host,
  ]);

const started = (format: string) =>
  run(planned(peopled(emptyRoom()), format), [{ type: "start-round", hostPlaying: false }, host]);

/** The steps a Stage goes through: placing, revealed (but for Surrounded), then the summary. */
function stageSteps(format: string): [string, RoomState][] {
  const first = started(format);
  if (format === "surrounded") {
    return [
      ["the Prompt", first],
      ["its summary", run(first, [{ type: "advance" }, host])],
    ];
  }
  const revealed = run(first, [{ type: "reveal-positions" }, host]);
  return [
    ["before the reveal", first],
    ["revealed", revealed],
    ["its summary", run(revealed, [{ type: "advance" }, host])],
  ];
}

async function settle() {
  await nextTick();
  await new Promise((r) => setTimeout(r));
}

async function open(state: RoomState, viewer: Actor) {
  room.view.value = viewFor(state, viewer);
  const wrapper = mount(RoomPage, { props: { roomId: "dwqrm6w4s7" }, attachTo: document.body });
  await settle();
  return wrapper;
}

/** A window 1024px wide or more, as far as the page's media queries can tell. */
const onALaptop = () =>
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("min-width: 1024px"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

/** Each line on the page that tells you you're a Spectator. */
const spectatorLines = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper
    .findAll("p")
    .map((p) => p.text().replace(/\s+/g, " "))
    .filter((text) => /You're (a Spectator|watching)|Spectators watch/.test(text));

describe("what a Spectator is told", () => {
  it("says You're watching at the top of the Waiting Room, above the green room, once", async () => {
    // Ada's hand is up, so the Floor's card is on the page too.
    const state = run(planned(peopled(emptyRoom())), [{ type: "raise-hand" }, ada]);
    const wrapper = await open(state, margaret);
    expect(spectatorLines(wrapper)).toEqual(["You're watching as a Spectator."]);
    const card = wrapper.get(".dr-waiting-room").element;
    const status = card.querySelector(".dr-watching")!;
    const atom = card.querySelector(".dr-green-room")!;
    expect(status.compareDocumentPosition(atom) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(wrapper.find(".dr-floor").exists()).toBe(true);
  });

  for (const format of ["spectrum", "middle-ground", "surrounded"]) {
    it(`says it once at every step of a ${format} Round`, async () => {
      for (const [step, state] of stageSteps(format)) {
        const wrapper = await open(state, margaret);
        expect(spectatorLines(wrapper), `${format}, ${step}`).toHaveLength(1);
        wrapper.unmount();
      }
    });
  }

  it("keeps the Stage's own line, not the Waiting Room's, while a Round is being played", async () => {
    const wrapper = await open(started("spectrum"), margaret);
    expect(spectatorLines(wrapper)).toEqual([
      "You're a Spectator: you see what the people Playing see.",
    ]);
  });
});

const rosterToggle = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper.findAll("button").find((b) => b.text() === "Who's in");
/** The roster's rows that can be seen. */
const shownRows = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper.findAll(".waiting-room li").filter((li) => !li.element.closest("[hidden]"));

describe("the Host's roster", () => {
  it("shows in full between Rounds, with no toggle", async () => {
    const wrapper = await open(planned(peopled(emptyRoom())), host);
    expect(shownRows(wrapper)).toHaveLength(4);
    expect(rosterToggle(wrapper)).toBeUndefined();
  });

  it("folds to its counts while a Round is under way, and opens on demand", async () => {
    const wrapper = await open(started("spectrum"), host);
    expect(wrapper.get(".dr-waiting-room__heading").text()).toMatch(/3 in\s·\s1 watching/);
    expect(shownRows(wrapper)).toHaveLength(0);
    const toggle = rosterToggle(wrapper)!;
    expect(toggle.element.tagName).toBe("BUTTON");
    expect(toggle.attributes("aria-expanded")).toBe("false");

    await toggle.trigger("click");
    await settle();
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect(shownRows(wrapper)).toHaveLength(4);

    await toggle.trigger("click");
    await settle();
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(shownRows(wrapper)).toHaveLength(0);
  });

  it("opens again in full once the Round is over, and folds for the next one", async () => {
    const between = planned(peopled(emptyRoom()));
    const wrapper = await open(between, host);
    room.view.value = viewFor(started("spectrum"), host);
    await settle();
    expect(shownRows(wrapper)).toHaveLength(0);
    await rosterToggle(wrapper)!.trigger("click");
    await settle();
    room.view.value = viewFor(between, host);
    await settle();
    expect(shownRows(wrapper)).toHaveLength(4);
    room.view.value = viewFor(started("spectrum"), host);
    await settle();
    expect(shownRows(wrapper)).toHaveLength(0);
  });

  it("stays in full for a Participant during a Round", async () => {
    const wrapper = await open(started("spectrum"), ada);
    expect(shownRows(wrapper)).toHaveLength(4);
    expect(rosterToggle(wrapper)).toBeUndefined();
  });
});

const jumpLink = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper.findAll("a").find((a) => a.text() === "Jump to Start the Round");

describe("reaching Start the Round on a phone", () => {
  it("offers a jump from the top once 2 people are in, which moves focus to Up next", async () => {
    const state = planned(run(emptyRoom(), [joinAs("Ada", "participant"), ada]));
    const wrapper = await open(state, host);
    const link = jumpLink(wrapper)!;
    const invite = wrapper.get(".dr-invite").element;
    expect(
      link.element.compareDocumentPosition(invite) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await link.trigger("click");
    await settle();
    const heading = document.activeElement!;
    expect(heading.textContent?.trim()).toBe("Up next: Round 1");
    expect(link.attributes("href")).toBe(`#${heading.closest("section")!.id}`);
  });

  it("offers none while the Host is the only one in, even with a Spectator watching", async () => {
    const state = planned(run(emptyRoom(), [joinAs("Margaret", "spectator"), margaret]));
    expect(jumpLink(await open(state, host))).toBeUndefined();
  });

  it("offers none with no Round to start, or on a laptop, where Start is on the first screen", async () => {
    expect(jumpLink(await open(peopled(emptyRoom()), host))).toBeUndefined();
    onALaptop();
    expect(jumpLink(await open(planned(peopled(emptyRoom())), host))).toBeUndefined();
  });
});

describe("the invite link", () => {
  it("reads and copies whole, with the Room code kept as its own end", async () => {
    const wrapper = await open(planned(peopled(emptyRoom())), host);
    const link = wrapper.get(".dr-invite__link");
    const url = `${location.origin}/r/dwqrm6w4s7`;
    expect(link.text()).toBe(url);
    expect(link.attributes("title")).toBe(url);
    expect(link.get(".dr-invite__tail").text()).toBe("/r/dwqrm6w4s7");
  });

  // Selected by hand, its two parts would paste on two lines.
  it("copies as one line when it's selected and copied by hand", async () => {
    const wrapper = await open(planned(peopled(emptyRoom())), host);
    const clipboardData = { setData: vi.fn() };
    await wrapper.get(".dr-invite__link").trigger("copy", { clipboardData });
    expect(clipboardData.setData).toHaveBeenCalledWith(
      "text/plain",
      `${location.origin}/r/dwqrm6w4s7`,
    );
  });
});
