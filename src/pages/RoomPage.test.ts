// @vitest-environment jsdom
// A visitor at the Room's door: joining checks the nickname in the page and shows it's
// waiting on the Room, and the Host PIN form hands focus back to "I'm the Host" on Back.
// jsdom gaps UI SDK's disclosures need when they close (getAnimations).
import "../lib/testing/jsdom";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { nextTick, ref, shallowRef } from "vue";
import LineupEditor from "../components/LineupEditor.vue";
import { registerAsker, type Question } from "../lib/ask";
import type { Intent, Rejection, View } from "../room/room";

const room = {
  view: shallowRef<View | null>(null),
  rejection: shallowRef<Rejection | null>(null),
  status: ref<"connecting" | "open" | "reconnecting" | "missing" | "removed">("open"),
  recap: shallowRef(null),
  send: vi.fn<(intent: Intent) => void>(),
  reconnect: vi.fn(),
};

// Announcements are watched on their way to UI SDK's announcer, which still gets them.
const announced = vi.hoisted(() => vi.fn());
vi.mock("@ui-sdk/core", async (importOriginal) => {
  const core = await importOriginal<typeof import("@ui-sdk/core")>();
  return {
    ...core,
    announce: (...args: Parameters<typeof core.announce>) => {
      announced(...args);
      core.announce(...args);
    },
  };
});

// The Room's connection is the boundary: everything on this side of it is real.
vi.mock("../lib/useRoom", () => ({ useRoom: () => room }));

const { default: RoomPage } = await import("./RoomPage.vue");

// Each test's page goes away with it, so it doesn't keep reacting to the next test's Room.
enableAutoUnmount(afterEach);

const liveVisitorView: View = {
  phase: "live",
  you: { role: "visitor" },
  runsRoom: false,
  coHost: null,
  capacity: { joined: 1, limit: 15 },
  spectatorCapacity: { joined: 0, limit: 25 },
  waitingRoom: null,
  lineup: null,
  preview: null,
  visitorHost: null,
  roundUnderWay: null,
  stage: null,
  nextRoundId: null,
  upNext: null,
  roundsPlayed: 0,
  floor: null,
  seesRecap: false,
  expiresAt: Date.UTC(2026, 11, 6),
};

async function settle() {
  await nextTick();
  await new Promise((r) => setTimeout(r));
}

function visit() {
  room.view.value = liveVisitorView;
  return mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
}

const button = (wrapper: ReturnType<typeof visit>, name: string | RegExp) =>
  wrapper.findAll("button").find((b) => b.text().match(name))!;
const nicknameInput = (wrapper: ReturnType<typeof visit>) =>
  wrapper.findAll("input").find((i) => i.attributes("autocomplete") === "nickname")!;

beforeEach(() => {
  room.rejection.value = null;
  room.recap.value = null;
  room.status.value = "open";
  room.send.mockReset();
  room.reconnect.mockReset();
  room.send.mockImplementation(() => (room.rejection.value = null));
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("joining a Live Room", () => {
  it("asks for a nickname in the page when it's left empty, and doesn't knock", async () => {
    const wrapper = visit();
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    expect(room.send).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Pick a nickname so people know who you are.");
    expect(document.activeElement).toBe(nicknameInput(wrapper).element);
  });

  it("shows it's joining until the Room answers, and sends only once", async () => {
    const wrapper = visit();
    await nicknameInput(wrapper).setValue("Ada");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    expect(room.send).toHaveBeenCalledTimes(1);
    expect(room.send).toHaveBeenCalledWith({ type: "join", nickname: "Ada", as: "participant" });
    const join = button(wrapper, /Joining the Room/);
    expect(join.attributes("aria-busy")).toBe("true");

    room.rejection.value = {
      code: "nickname-taken",
      message: 'Someone in this Room is already called "Ada". Pick another nickname.',
    };
    await settle();
    expect(button(wrapper, /^Join$/).attributes("aria-busy")).toBeUndefined();
    expect(nicknameInput(wrapper).attributes("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(nicknameInput(wrapper).element);
  });
});

describe("the welcome at the door", () => {
  it("says where you are, whose Room it is and who's in, before anything else", async () => {
    room.view.value = {
      ...liveVisitorView,
      visitorHost: "Robin",
      capacity: { joined: 3, limit: 15 },
      spectatorCapacity: { joined: 1, limit: 25 },
    };
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.get("h1").text()).toBe("You're invited to a Debate Room");
    const lead = wrapper.get(".dr-join__lead").text().replace(/\s+/g, " ");
    expect(lead).toBe(
      "Robin is hosting a discussion show for friends on a call. 3 Participants and 1 Spectator are in.",
    );
  });

  it("says when no Round is under way", () => {
    expect(visit().text()).toContain("No Round is under way right now.");
  });

  it("says which Round is under way, and when a Participant joining now takes part", async () => {
    room.view.value = { ...liveVisitorView, roundUnderWay: { number: 2, format: "middle-ground" } };
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.text()).toContain("Round 2 · Middle Ground is under way.");
    expect(wrapper.text()).toContain("Watch now, take part next Prompt.");
  });

  it("previews your nickname as your electron, and keeps the drawing from screen readers", async () => {
    const wrapper = visit();
    await nicknameInput(wrapper).setValue("Grace Hopper");
    await settle();
    const drawing = wrapper.get(".dr-join-atom svg");
    expect(drawing.attributes("aria-hidden")).toBe("true");
    expect(drawing.text()).toContain("GH");
  });
});

describe("a full Room's door", () => {
  const fullView: View = {
    ...liveVisitorView,
    capacity: { joined: 2, limit: 2 },
    spectatorCapacity: { joined: 25, limit: 25 },
  };
  const openedView: View = { ...fullView, spectatorCapacity: { joined: 24, limit: 25 } };
  const OPENED = "A place has opened. Pick a nickname to join.";
  const openedCalls = () => announced.mock.calls.filter(([text]) => text === OPENED);

  beforeEach(() => announced.mockClear());

  it("offers no form and no primary action, and says what happens next", async () => {
    room.view.value = fullView;
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.find("form").exists()).toBe(false);
    expect(wrapper.find("button.primary").exists()).toBe(false);
    expect(wrapper.text()).toContain("The Room is full right now");
    expect(wrapper.text()).toContain("when someone leaves, you can join from here");
  });

  it("brings the form back when a place opens, and says so politely once it stays open", async () => {
    vi.useFakeTimers();
    try {
      room.view.value = fullView;
      const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
      await nextTick();
      room.view.value = openedView;
      await nextTick();
      await nextTick();
      expect(wrapper.find("form").exists()).toBe(true);
      expect(button(wrapper, /^Join$/)).toBeDefined();
      expect(openedCalls()).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(3_000);
      expect(openedCalls()).toHaveLength(1);
      expect(openedCalls()[0]?.[1]?.priority).not.toBe("assertive");
    } finally {
      vi.useRealTimers();
    }
  });

  it("says nothing when a place opens and fills again within a few seconds", async () => {
    vi.useFakeTimers();
    try {
      room.view.value = fullView;
      mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
      await nextTick();
      room.view.value = openedView;
      await nextTick();
      await vi.advanceTimersByTimeAsync(1_000);
      room.view.value = fullView;
      await nextTick();
      await vi.advanceTimersByTimeAsync(5_000);
      expect(announced).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("hands focus to the nickname when a place opens, if it was on the wait", async () => {
    room.view.value = fullView;
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    (wrapper.get("h2[tabindex]").element as HTMLElement).focus();
    room.view.value = openedView;
    await settle();
    expect(document.activeElement).toBe(nicknameInput(wrapper).element);
  });

  it("leaves focus alone when a place opens and it wasn't on the wait", async () => {
    room.view.value = fullView;
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    (button(wrapper, "I'm the Host").element as HTMLElement).focus();
    room.view.value = openedView;
    await settle();
    expect(document.activeElement).toBe(button(wrapper, "I'm the Host").element);
  });

  it("says so, and moves focus to the wait, when the last place goes while you're typing", async () => {
    const wrapper = visit();
    await settle();
    (nicknameInput(wrapper).element as HTMLInputElement).focus();
    room.view.value = fullView;
    await settle();
    expect(wrapper.find("form").exists()).toBe(false);
    expect(document.activeElement?.textContent).toBe("The Room is full right now");
    const filled = announced.mock.calls.filter(([text]) => String(text).includes("filled up"));
    expect(filled).toHaveLength(1);
  });

  it("is quiet when you arrive at a Room that's already full", async () => {
    room.view.value = null;
    mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    room.view.value = fullView;
    await settle();
    expect(announced).not.toHaveBeenCalled();
  });

  it("keeps the Spectator way in when only the Participant places are taken", async () => {
    room.view.value = { ...fullView, spectatorCapacity: { joined: 3, limit: 25 } };
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.text()).toContain("you can watch as a Spectator");
    expect(button(wrapper, /^Join$/)).toBeDefined();
  });
});

describe("taking back Host control", () => {
  it("moves focus to the PIN as the form opens, and back to I'm the Host on Back", async () => {
    const wrapper = visit();
    await button(wrapper, "I'm the Host").trigger("click");
    await settle();
    expect(document.activeElement?.getAttribute("type")).toBe("password");

    await button(wrapper, /^Back$/).trigger("click");
    await settle();
    expect(document.activeElement).toBe(button(wrapper, "I'm the Host").element);
  });
});

describe("the Host's way back in", () => {
  it("sits at the foot of a Live Room's card, after Join, as a secondary button", () => {
    const wrapper = visit();
    const host = button(wrapper, "I'm the Host");
    // The classless button is DESIGN.md's secondary pill: more than a link, never the spark.
    expect(host.classes()).not.toContain("link");
    expect(host.classes()).not.toContain("primary");
    expect(button(wrapper, /^Join$/).classes()).toContain("primary");
    const card = wrapper.get("section.card");
    const controls = card.findAll("button");
    expect(controls.at(-1)!.element).toBe(host.element);
    expect(host.element.closest(".dr-card__foot")?.textContent).toContain("Created this Room?");
  });

  it("isn't offered on an Ended Room: a PIN unlocks nothing there", async () => {
    room.view.value = { ...liveVisitorView, phase: "ended", seesRecap: true };
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.text()).toContain("This Room has ended");
    expect(button(wrapper, "I'm the Host")).toBeUndefined();
    expect(wrapper.find('input[type="password"]').exists()).toBe(false);
  });
});

describe("when there's no Room to show", () => {
  function arrive(status: "missing" | "removed" | "connecting" | "reconnecting") {
    room.view.value = null;
    room.status.value = status;
    return mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
  }
  const pillLink = (wrapper: ReturnType<typeof arrive>, name: string) =>
    wrapper.findAll("a").find((a) => a.text() === name);

  it("sends a stranger back to whoever sent the link, shows the code, and offers a Room of their own", () => {
    const wrapper = arrive("missing");
    expect(wrapper.get("h1").text()).toBe("Room not found");
    expect(wrapper.text()).toContain("Ask whoever sent the link for a fresh one.");
    expect(wrapper.text()).toContain("abc123");
    expect(pillLink(wrapper, "Create a Room")?.attributes("href")).toBe("/");
    expect(document.title).toBe("Room not found · Debate Room");
  });

  it("lets someone the Host removed start their own Room", () => {
    const wrapper = arrive("removed");
    expect(wrapper.get("h1").text()).toMatch(/removed/);
    expect(wrapper.text()).not.toContain("this device");
    expect(pillLink(wrapper, "Start your own Room")?.attributes("href")).toBe("/");
    expect(document.title).toBe("Removed from the Room · Debate Room");
  });

  it("names the wait in the title, and Try again reconnects", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = arrive("connecting");
      expect(document.title).toBe("Connecting… · Debate Room");
      await vi.advanceTimersByTimeAsync(9000);
      await button(wrapper, "Try again").trigger("click");
      expect(room.reconnect).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes back to the plain title once the Room is showing", async () => {
    const wrapper = arrive("connecting");
    room.view.value = liveVisitorView;
    room.status.value = "open";
    await nextTick();
    expect(wrapper.text()).toContain("You're invited to a Debate Room");
    expect(document.title).toBe("Debate Room");
  });
});

describe("a dropped connection", () => {
  it("keeps the Room on show, says it's reconnecting, and Try again reconnects", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = visit();
      room.status.value = "reconnecting";
      await nextTick();
      await nextTick();
      expect(wrapper.text()).toContain("You're invited to a Debate Room");
      expect(wrapper.get(".dr-reconnecting").text()).toContain("Reconnecting to the Room…");
      expect(document.title).toBe("Reconnecting… · Debate Room");
      await vi.advanceTimersByTimeAsync(9000);
      await button(wrapper, "Try again").trigger("click");
      expect(room.reconnect).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the Preview opening into Join", () => {
  const planningVisitorView: View = {
    ...liveVisitorView,
    phase: "planning",
    preview: [{ id: "r1", setup: { format: "spectrum" }, prompts: [] }],
    visitorHost: "Robin",
  };
  const OPEN = "The Room is open. Pick a nickname to join.";
  const roomOpenAnnouncements = () => announced.mock.calls.filter(([text]) => text === OPEN);

  beforeEach(() => announced.mockClear());

  it("tells screen readers, politely and once, that the Room is open and they can join", async () => {
    room.view.value = planningVisitorView;
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    expect(wrapper.text()).toContain("This Room isn't open yet");
    expect(roomOpenAnnouncements()).toEqual([]);

    room.view.value = liveVisitorView;
    await settle();
    expect(wrapper.text()).toContain("You're invited to a Debate Room");
    room.view.value = { ...liveVisitorView, capacity: { joined: 2, limit: 15 } };
    await settle();
    expect(roomOpenAnnouncements()).toHaveLength(1);
    // Polite is the announcer's default: it waits for a pause, never interrupts.
    expect(roomOpenAnnouncements()[0]?.[1]?.priority).not.toBe("assertive");
  });

  it("says nothing to someone who arrives once the Room is already open", async () => {
    visit();
    await settle();
    expect(roomOpenAnnouncements()).toEqual([]);
  });

  it("says nothing to the Host or a Participant when the Room opens", async () => {
    for (const you of [
      { role: "host", personId: "host", nickname: "Robin" },
      { role: "participant", personId: "p1", nickname: "Ada" },
    ] as const) {
      announced.mockClear();
      const inRoom = { ...liveVisitorView, you, waitingRoom: { people: [], spectators: [] } };
      room.view.value = { ...inRoom, phase: "planning" };
      const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
      await settle();
      room.view.value = inRoom;
      await settle();
      expect(roomOpenAnnouncements()).toEqual([]);
      wrapper.unmount();
    }
  });
});

describe("the Floor between Rounds", () => {
  const people = [
    { id: "host", nickname: "Robin", isHost: true, isCoHost: false },
    { id: "p1", nickname: "Ada", isHost: false, isCoHost: false },
    { id: "p2", nickname: "Linus", isHost: false, isCoHost: true },
  ];
  const quietFloor = { holders: [], raisedHands: [], timerSeconds: 60 };
  const betweenRounds = (you: View["you"], over: Partial<View> = {}): View => ({
    ...liveVisitorView,
    you,
    waitingRoom: { people, spectators: [] },
    floor: quietFloor,
    ...over,
  });
  const open = (view: View) => {
    room.view.value = view;
    return mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
  };

  it("stays hidden while no one has it, and a Participant can still raise a hand", async () => {
    const wrapper = open(betweenRounds({ role: "participant", personId: "p1", nickname: "Ada" }));
    await settle();
    expect(wrapper.find(".dr-floor").exists()).toBe(false);
    await button(wrapper, "Raise your hand").trigger("click");
    expect(room.send).toHaveBeenCalledWith({ type: "raise-hand" });
  });

  it("offers no second Raise your hand once the hand is up: the Floor shows instead", async () => {
    const floor = { ...quietFloor, raisedHands: [{ personId: "p1", nickname: "Ada" }] };
    const wrapper = open(
      betweenRounds({ role: "participant", personId: "p1", nickname: "Ada" }, { floor }),
    );
    await settle();
    expect(wrapper.find(".dr-youre-in button").exists()).toBe(false);
    expect(wrapper.find(".dr-floor").exists()).toBe(true);
  });

  it("lets the Host and a Co-Host set the speaking timer in the Up next card", async () => {
    const views: View[] = [
      betweenRounds({ role: "host", personId: "host", nickname: "Robin" }),
      betweenRounds(
        { role: "participant", personId: "p2", nickname: "Linus" },
        { runsRoom: true, coHost: { playingNextRound: false } },
      ),
    ];
    for (const view of views) {
      const wrapper = open(view);
      await settle();
      expect(wrapper.find(".dr-floor").exists()).toBe(false);
      const field = wrapper.find(".dr-up-next__timer");
      expect(field.exists()).toBe(true);
      expect(field.text()).toContain("Speaking timer");
      expect(field.text()).toContain("1 minute");
      wrapper.unmount();
    }
  });
});

describe("the Waiting Room between Rounds", () => {
  const people = [
    { id: "host", nickname: "Robin", isHost: true, isCoHost: false },
    { id: "p1", nickname: "Ada", isHost: false, isCoHost: false },
    { id: "p2", nickname: "Grace Hopper", isHost: false, isCoHost: false },
    { id: "p3", nickname: "Linus", isHost: false, isCoHost: false },
  ];
  const spectators = [{ id: "s1", nickname: "Margaret", isHost: false, isCoHost: false }];
  const lineup = [
    {
      id: "r1",
      setup: { format: "spectrum" as const },
      prompts: [{ id: "q1", text: "Pineapple belongs on pizza", surprise: false }],
    },
  ];
  const waiting = (you: View["you"], over: Partial<View> = {}): View => ({
    ...liveVisitorView,
    you,
    capacity: { joined: 3, limit: 50 },
    spectatorCapacity: { joined: 1, limit: 25 },
    waitingRoom: { people, spectators },
    upNext: { number: 1, format: "spectrum" },
    floor: { holders: [], raisedHands: [], timerSeconds: null },
    seesRecap: true,
    ...over,
  });
  const ada: View["you"] = { role: "participant", personId: "p1", nickname: "Ada" };
  const robin: View["you"] = { role: "host", personId: "host", nickname: "Robin" };
  const asHost = (over: Partial<View> = {}) =>
    waiting(robin, { runsRoom: true, lineup, nextRoundId: "r1", ...over });
  const open = async (view: View) => {
    room.view.value = view;
    const wrapper = mount(RoomPage, { props: { roomId: "dwqrm6w4s7" }, attachTo: document.body });
    await settle();
    return wrapper;
  };
  const headings = (wrapper: Awaited<ReturnType<typeof open>>) =>
    wrapper.findAll("h1, h2").map((h) => h.text().replace(/\s+/g, " "));

  it("shows every role what's up next, in the green room's calm centre", async () => {
    for (const you of [ada, robin, { role: "spectator", personId: "s1", nickname: "Margaret" }]) {
      const wrapper = await open(
        waiting(you as View["you"], { upNext: { number: 2, format: "middle-ground" } }),
      );
      const centre = wrapper.get(".dr-green-room__calm").text().replace(/\s+/g, " ");
      expect(centre).toBe("Up next Round 2 Middle Ground");
      wrapper.unmount();
    }
  });

  it("says No Rounds left when the Lineup has none to play", async () => {
    const wrapper = await open(waiting(ada, { upNext: null, roundsPlayed: 2 }));
    expect(wrapper.get(".dr-green-room__calm").text()).toBe("No Rounds left");
    expect(wrapper.text()).toContain("You're in. That's every Round so far");
  });

  it("keeps a Participant's status line in step with the Rounds played", async () => {
    let wrapper = await open(waiting(ada));
    expect(wrapper.get(".dr-youre-in").text()).toContain("start the first Round soon");
    wrapper.unmount();
    wrapper = await open(
      waiting(ada, { roundsPlayed: 1, upNext: { number: 2, format: "middle-ground" } }),
    );
    expect(wrapper.get(".dr-youre-in").text()).toContain("start Round 2 soon");
  });

  it("counts the people it lists, the Host included", async () => {
    const wrapper = await open(waiting(ada));
    expect(headings(wrapper)).toContain("Waiting Room 4 in · 1 watching");
    expect(wrapper.findAll(".waiting-room li")).toHaveLength(5);
  });

  it("orders the Host's page for getting people in before Round 1: invite, people, Up next", async () => {
    const wrapper = await open(asHost());
    expect(headings(wrapper).slice(0, 3)).toEqual([
      "Invite your friends",
      "Waiting Room 4 in · 1 watching",
      "Up next: Round 1",
    ]);
    expect(wrapper.text()).toContain("4 in · 1 watching · you're not Playing");
  });

  it("lists everyone once on the Host's page", async () => {
    const wrapper = await open(asHost());
    const names = wrapper.findAll(".dr-electron__name").map((n) => n.text());
    expect(names.filter((n) => n === "Ada")).toHaveLength(1);
  });

  it("leads with Start once a Round has been played, saying only what's new, the invite folded away", async () => {
    const wrapper = await open(
      asHost({ roundsPlayed: 1, upNext: { number: 2, format: "spectrum" } }),
    );
    expect(headings(wrapper)[0]).toBe("Start Round 2");
    expect(wrapper.get(".dr-up-next__who").text()).toBe("Spectrum · 1 Prompt · you're not Playing");
    expect(wrapper.get(".dr-up-next").text()).not.toContain("4 in");
    expect(button(wrapper, "Invite your friends").attributes("aria-expanded")).toBe("false");
  });

  it("asks for the speaking timer before Start the Round", async () => {
    const wrapper = await open(asHost());
    const card = wrapper.get(".dr-up-next").element;
    const timer = card.querySelector(".dr-up-next__timer")!;
    const start = [...card.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Start"),
    )!;
    expect(timer.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the whole Room code to read, spells it out to screen readers, and the whole link", async () => {
    const wrapper = await open(asHost());
    const code = wrapper.get(".dr-invite__code");
    expect(code.get('[aria-hidden="true"]').text()).toBe("dwqrm 6w4s7");
    expect(code.get(".sr-only").text()).toBe("Room code d w q r m 6 w 4 s 7");
    expect(wrapper.get(".dr-invite__link").text()).toMatch(/\/r\/dwqrm6w4s7$/);
  });

  it("says politely that the link was copied, without the button's name changing too", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    announced.mockClear();
    try {
      const wrapper = await open(asHost());
      await button(wrapper, /^Copy link$/).trigger("click");
      await settle();
      expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/r\/dwqrm6w4s7$/));
      const copied = announced.mock.calls.filter(([text]) => text === "Invite link copied.");
      expect(copied).toHaveLength(1);
      expect(copied[0]?.[1]?.priority).not.toBe("assertive");
      expect(button(wrapper, /^Copy link$/).exists()).toBe(true);
      expect(wrapper.get(".dr-invite__copied").attributes("aria-hidden")).toBe("true");
    } finally {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("keeps a half-typed Participant limit while Room settings is folded and unfolded", async () => {
    const wrapper = await open(asHost());
    const trigger = () => button(wrapper, "Room settings");
    await trigger().trigger("click");
    await settle();
    await wrapper.get(".inline-form input").setValue("12");
    await trigger().trigger("click");
    await settle();
    await trigger().trigger("click");
    await settle();
    expect((wrapper.get(".inline-form input").element as HTMLInputElement).value).toBe("12");
  });

  it("names both limits in Room settings", async () => {
    const wrapper = await open(asHost());
    await button(wrapper, "Room settings").trigger("click");
    await settle();
    const text = wrapper.text().replace(/\s+/g, " ");
    expect(text).toContain("3 of 50 Participant places taken");
    expect(text).toContain("1 of 25 Spectator places taken");
  });

  it("opens the Lineup by itself when no Round is left, and leaves it closed if the Host closes it", async () => {
    const wrapper = await open(asHost());
    const lineup = () => button(wrapper, /^\s*Lineup\s*$/);
    expect(lineup().attributes("aria-expanded")).toBe("false");

    room.view.value = asHost({ nextRoundId: null, upNext: null, roundsPlayed: 1 });
    await settle();
    expect(lineup().attributes("aria-expanded")).toBe("true");

    await lineup().trigger("click");
    await settle();
    room.view.value = asHost({ nextRoundId: null, upNext: null, roundsPlayed: 1, expiresAt: 1 });
    await settle();
    expect(lineup().attributes("aria-expanded")).toBe("false");
  });

  it("puts the Floor after the Waiting Room, so a Participant's page starts at its h1", async () => {
    const floor = {
      holders: [],
      raisedHands: [{ personId: "p2", nickname: "Grace Hopper" }],
      timerSeconds: null,
    };
    const wrapper = await open(waiting(ada, { floor }));
    expect(wrapper.find("h1, h2").text()).toMatch(/^Waiting Room/);
    expect(wrapper.find(".dr-floor").exists()).toBe(true);
  });

  it("keeps Recap so far out of the Waiting Room until a Prompt has been revealed", async () => {
    room.recap.value = [
      { at: 1, type: "person-joined", personId: "p1", nickname: "Ada", as: "participant" },
    ] as never;
    try {
      const wrapper = await open(waiting(ada));
      expect(wrapper.text()).not.toContain("Recap so far");
    } finally {
      room.recap.value = null;
    }
  });

  it("offers Share only where the platform has a share sheet, and shares the invite", async () => {
    let wrapper = await open(asHost());
    expect(wrapper.findAll("button").some((b) => b.text() === "Share")).toBe(false);
    wrapper.unmount();

    const share = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    try {
      wrapper = await open(asHost());
      await button(wrapper, /^Share$/).trigger("click");
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringMatching(/\/r\/dwqrm6w4s7$/) }),
      );
    } finally {
      Reflect.deleteProperty(navigator, "share");
    }
  });

  it("puts a Co-Host's own card first, then the people", async () => {
    const wrapper = await open(
      waiting(ada, {
        runsRoom: true,
        coHost: { playingNextRound: true },
        lineup,
        nextRoundId: "r1",
      }),
    );
    expect(headings(wrapper).slice(0, 2)).toEqual([
      "Up next: Round 1",
      "Waiting Room 4 in · 1 watching",
    ]);
    expect(wrapper.find(".eyebrow").exists()).toBe(false);
    expect(wrapper.get(".dr-up-next").text()).toContain("You're a Co-Host");
    expect(wrapper.get(".dr-up-next").text()).toContain("I'm Playing the next Round");
  });
});

// From 1024px the page is two zones (room-zones.css, front-door.css). What lands in which
// zone, and in what order, is the page's: the CSS only lays the zones side by side, so the
// DOM order is the reading order at every width.
describe("the laptop's two zones", () => {
  const people = [
    { id: "host", nickname: "Robin", isHost: true, isCoHost: false },
    { id: "p1", nickname: "Ada", isHost: false, isCoHost: false },
  ];
  const lineup = [
    {
      id: "r1",
      setup: { format: "spectrum" as const },
      prompts: [{ id: "q1", text: "Pineapple belongs on pizza", surprise: false }],
    },
  ];
  const inRoom = (you: View["you"], over: Partial<View> = {}): View => ({
    ...liveVisitorView,
    you,
    capacity: { joined: 2, limit: 50 },
    waitingRoom: { people, spectators: [] },
    upNext: { number: 1, format: "spectrum" },
    floor: { holders: [], raisedHands: [], timerSeconds: null },
    seesRecap: true,
    ...over,
  });
  const robin: View["you"] = { role: "host", personId: "host", nickname: "Robin" };
  const ada: View["you"] = { role: "participant", personId: "p1", nickname: "Ada" };
  const asHost = (over: Partial<View> = {}) =>
    inRoom(robin, { runsRoom: true, lineup, nextRoundId: "r1", ...over });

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
  afterEach(() => vi.unstubAllGlobals());

  const open = async (view: View) => {
    room.view.value = view;
    const wrapper = mount(RoomPage, { props: { roomId: "dwqrm6w4s7" }, attachTo: document.body });
    await settle();
    return wrapper;
  };
  const headings = (zone: { findAll: ReturnType<typeof mount>["findAll"] }) =>
    zone.findAll("h1, h2").map((h) => `${h.element.tagName} ${h.text().replace(/\s+/g, " ")}`);

  it("keeps the Host's Start the Round on the left before Round 1, the invite and the people beside it", async () => {
    onALaptop();
    const wrapper = await open(asHost());
    const stage = wrapper.get(".dr-zones__stage");
    expect(stage.classes()).toContain("dr-zones__stage--sticky");
    expect(headings(stage)[0]).toBe("H1 Up next: Round 1");
    expect(stage.text()).toContain("Start the Round");
    expect(headings(wrapper.get(".dr-zones__side")).slice(0, 2)).toEqual([
      "H2 Invite your friends",
      "H2 Waiting Room 2 in",
    ]);
    expect(wrapper.findAll(".dr-up-next")).toHaveLength(1);
  });

  /** A zone's folded sections, its own or teleported to an anchor in it. */
  const triggers = (zone: { findAll: ReturnType<typeof mount>["findAll"] }) =>
    zone
      .findAll(
        ":scope > .dr-disclosure > .dr-disclosure__trigger, :scope > .dr-zones__anchor > .dr-disclosure > .dr-disclosure__trigger",
      )
      .map((t) => t.text());

  it("puts the Host's work under Up next on a laptop: the Lineup, Room settings and Recap so far", async () => {
    onALaptop();
    const play = { type: "round-ended" as const };
    room.recap.value = [play] as never;
    const wrapper = await open(asHost({ roundsPlayed: 1 }));
    const stage = wrapper.get(".dr-zones__stage");
    expect(headings(stage)[0]).toBe("H1 Start Round 1");
    expect(triggers(stage)).toEqual(["Lineup", "Room settings", "Recap so far"]);
    expect(triggers(wrapper.get(".dr-zones__side"))).toEqual(["Invite your friends"]);
    expect(wrapper.findAllComponents(LineupEditor)).toHaveLength(1);
  });

  it("on a phone, leaves the Host's work at the foot of the people, in the order it always had", async () => {
    room.recap.value = [{ type: "round-ended" }] as never;
    const wrapper = await open(asHost({ roundsPlayed: 1 }));
    expect(triggers(wrapper.get(".dr-zones__stage"))).toEqual([]);
    expect(triggers(wrapper.get(".dr-zones__side"))).toEqual([
      "Invite your friends",
      "Lineup",
      "Room settings",
      "Recap so far",
    ]);
  });

  const refused: Rejection = { code: "not-host", message: "Only the Host can do that." };

  it("shows a refusal above both zones on a laptop, not at the top of the people", async () => {
    onALaptop();
    room.rejection.value = refused;
    const wrapper = await open(asHost());
    const zones = wrapper.get(".dr-zones").element;
    expect(zones.firstElementChild?.getAttribute("role")).toBe("alert");
    expect(zones.firstElementChild?.textContent).toContain("Only the Host can do that.");
    expect(wrapper.findAll("[role=alert]")).toHaveLength(1);
  });

  it("on a phone, shows that refusal where it always was: in the page after the people", async () => {
    room.rejection.value = refused;
    const wrapper = await open(asHost());
    const side = wrapper.get(".dr-zones__side").element;
    expect(side.lastElementChild?.getAttribute("role")).toBe("alert");
    expect(wrapper.get(".dr-zones").element.firstElementChild).toBe(
      wrapper.get(".dr-zones__stage").element,
    );
  });

  it("puts Recap so far after How a night goes beside a Participant's green room", async () => {
    onALaptop();
    room.recap.value = [{ type: "round-ended" }] as never;
    const wrapper = await open(inRoom(ada, { roundsPlayed: 1 }));
    const side = wrapper.get(".dr-zones__side").element;
    const night = side.querySelector("aside.dr-night")!;
    const recap = [...side.querySelectorAll(".dr-disclosure__trigger")].find((t) =>
      t.textContent?.includes("Recap so far"),
    )!;
    expect(night.compareDocumentPosition(recap) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  /**
   * A window whose width can change: its change listeners really fire, as the browser's do when
   * a window is resized across 1024px.
   */
  function resizableWindow(startWide: boolean) {
    const lists: { query: string; matches: boolean; listeners: Set<() => void> }[] = [];
    const wide = (query: string) => query.includes("min-width: 1024px");
    vi.stubGlobal("matchMedia", (query: string) => {
      const list = {
        query,
        matches: wide(query) ? startWide : false,
        listeners: new Set<() => void>(),
        media: query,
        addEventListener: (_: string, fn: () => void) => list.listeners.add(fn),
        removeEventListener: (_: string, fn: () => void) => list.listeners.delete(fn),
      };
      lists.push(list);
      return list as unknown as MediaQueryList;
    });
    return {
      cross: async (toWide: boolean) => {
        for (const list of lists.filter((l) => wide(l.query))) {
          list.matches = toWide;
          list.listeners.forEach((fn) => fn());
        }
        await settle();
        await settle();
      },
    };
  }

  it("keeps a rename in progress, the row and focus when the window crosses 1024px", async () => {
    const win = resizableWindow(false);
    const wrapper = await open(asHost());
    // Rename Ada from her row's actions.
    (wrapper.get('[aria-label="Actions for Ada"]').element as HTMLElement).click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find((i) => i.textContent?.includes("Rename"))!
      .click();
    await settle();
    await settle();
    const field = () => document.querySelector<HTMLInputElement>(".rename-row input")!;
    field().value = "Ada Lovelace";
    field().dispatchEvent(new Event("input"));
    await settle();
    expect(document.activeElement).toBe(field());

    await win.cross(true);
    expect(wrapper.get(".dr-zones__side").find(".rename-row").exists()).toBe(true);
    expect(field().value).toBe("Ada Lovelace");
    expect(document.activeElement).toBe(field());

    await win.cross(false);
    expect(field().value).toBe("Ada Lovelace");
    expect(document.activeElement).toBe(field());
  });

  it("keeps focus on the Host's Up next when the window crosses 1024px and it changes zone", async () => {
    const win = resizableWindow(false);
    const wrapper = await open(asHost());
    expect(wrapper.get(".dr-zones__side").find(".dr-up-next").exists()).toBe(true);
    const start = wrapper.get(".dr-up-next form button.primary").element as HTMLElement;
    start.focus();
    expect(document.activeElement).toBe(start);

    await win.cross(true);
    expect(wrapper.get(".dr-zones__stage").find(".dr-up-next").exists()).toBe(true);
    expect(document.activeElement?.textContent?.trim()).toBe("Start the Round");

    await win.cross(false);
    expect(wrapper.get(".dr-zones__side").find(".dr-up-next").exists()).toBe(true);
    expect(document.activeElement?.textContent?.trim()).toBe("Start the Round");
  });

  it("keeps a Participant's focus on their Waiting Room card when it changes zone", async () => {
    const win = resizableWindow(false);
    const wrapper = await open(inRoom(ada));
    const raise = [...wrapper.get(".dr-waiting-room").findAll("button")].find((b) =>
      b.text().includes("Raise your hand"),
    )!;
    raise.element.focus();
    expect(document.activeElement).toBe(raise.element);

    await win.cross(true);
    expect(wrapper.get(".dr-zones__stage").find(".dr-waiting-room").exists()).toBe(true);
    expect(document.activeElement?.tagName).toBe("BUTTON");
    expect(document.activeElement?.textContent?.trim()).toBe("Raise your hand");
  });

  it("keeps a half-typed Exchange timer in the Lineup, and focus, when the window crosses 1024px", async () => {
    const win = resizableWindow(false);
    const surrounded = [
      {
        id: "r1",
        setup: { format: "surrounded" as const, centerId: null, exchangeSeconds: 120 },
        prompts: [{ id: "q1", text: "Pineapple belongs on pizza", surprise: false }],
      },
    ];
    const wrapper = await open(asHost({ phase: "planning", lineup: surrounded }));
    const editor = wrapper.findComponent(LineupEditor);
    const timer = () =>
      [...document.querySelectorAll<HTMLInputElement>(".dr-rundown input")].find((i) =>
        i.labels?.[0]?.textContent?.includes("Exchange timer"),
      )!;
    const field = timer();
    field.focus();
    field.value = "95";
    field.dispatchEvent(new Event("input"));
    await settle();
    expect(wrapper.get(".dr-zones__side").element.contains(field)).toBe(true);

    await win.cross(true);
    expect(wrapper.get(".dr-zones__stage").element.contains(field)).toBe(true);
    expect(timer()).toBe(field);
    expect(field.value).toBe("95");
    expect(document.activeElement).toBe(field);
    expect(wrapper.findComponent(LineupEditor).vm.$.uid).toBe(editor.vm.$.uid);

    await win.cross(false);
    expect(wrapper.get(".dr-zones__side").element.contains(field)).toBe(true);
    expect(field.value).toBe("95");
    expect(document.activeElement).toBe(field);
  });

  it("keeps a half-typed Participant limit, and focus, when the window crosses 1024px", async () => {
    const win = resizableWindow(true);
    const wrapper = await open(asHost({ phase: "planning" }));
    const field = () => wrapper.get(".inline-form input").element as HTMLInputElement;
    const limit = field();
    limit.focus();
    limit.value = "12";
    limit.dispatchEvent(new Event("input"));
    await settle();
    expect(wrapper.get(".dr-zones__stage").element.contains(limit)).toBe(true);

    await win.cross(false);
    expect(wrapper.get(".dr-zones__side").element.contains(limit)).toBe(true);
    expect(field()).toBe(limit);
    expect(limit.value).toBe("12");
    expect(document.activeElement).toBe(limit);
  });

  it("keeps one Lineup from Planning into Live on a laptop too", async () => {
    onALaptop();
    const wrapper = await open(asHost({ phase: "planning", nextRoundId: "r1" }));
    const editor = wrapper.findComponent(LineupEditor);
    expect(editor.exists()).toBe(true);
    const rundown = editor.element;
    expect(wrapper.get(".dr-zones__stage").element.contains(rundown)).toBe(true);

    room.view.value = asHost();
    await settle();
    const after = wrapper.findComponent(LineupEditor);
    expect(after.vm.$.uid).toBe(editor.vm.$.uid);
    expect(after.element).toBe(rundown);
  });

  it("on a phone, keeps that page in its order for getting people in: invite, people, Up next", async () => {
    const wrapper = await open(asHost());
    expect(headings(wrapper).slice(0, 3)).toEqual([
      "H1 Invite your friends",
      "H2 Waiting Room 2 in",
      "H2 Up next: Round 1",
    ]);
  });

  it("gives a Participant's green room the wide zone between Rounds, how a night goes beside it", async () => {
    onALaptop();
    const wrapper = await open(inRoom(ada));
    const stage = wrapper.get(".dr-zones__stage");
    expect(stage.find(".dr-green-room").exists()).toBe(true);
    expect(headings(stage)[0]).toMatch(/^H1 Waiting Room/);
    expect(wrapper.findAll(".dr-waiting-room")).toHaveLength(1);
    expect(wrapper.get(".dr-zones__side").find("aside.dr-night").exists()).toBe(true);
  });

  it("on a phone, leaves a Participant's Stage zone empty between Rounds, so it takes no gap", async () => {
    const wrapper = await open(inRoom(ada));
    const stage = wrapper.get(".dr-zones__stage");
    expect(stage.element.children).toHaveLength(0);
    expect(stage.text()).toBe("");
    expect(wrapper.get(".dr-zones__side").find(".dr-waiting-room").exists()).toBe(true);
  });

  it("keeps one Lineup from Planning into Live, so a draft survives Open the Room", async () => {
    const wrapper = await open(asHost({ phase: "planning", nextRoundId: "r1" }));
    const editor = wrapper.findComponent(LineupEditor);
    expect(editor.exists()).toBe(true);
    const rundown = editor.element;

    room.view.value = asHost();
    await settle();
    const after = wrapper.findComponent(LineupEditor);
    expect(after.vm.$.uid).toBe(editor.vm.$.uid);
    expect(after.element).toBe(rundown);
  });

  it("tells a visitor at the door how a night goes, after the card: Lineup, Round, Recap", async () => {
    const wrapper = visit();
    await settle();
    const aside = wrapper.get("aside.dr-night");
    expect(aside.attributes("aria-labelledby")).toBe(aside.get("h2").attributes("id"));
    expect(aside.get("h2").text()).toBe("How a night goes");
    expect(aside.findAll("li h3").map((h) => h.text())).toEqual(["Lineup", "Round", "Recap"]);
    const front = wrapper.get(".dr-front").element;
    expect(front.firstElementChild?.querySelector("form")).not.toBeNull();
    expect(front.lastElementChild).toBe(aside.element);
  });
});

describe("the end of the night", () => {
  const people = [
    { id: "host", nickname: "Robin", isHost: true, isCoHost: false },
    { id: "p1", nickname: "Ada", isHost: false, isCoHost: false },
  ];
  const ending = (over: Partial<View> = {}): View => ({
    ...liveVisitorView,
    you: { role: "host", personId: "host", nickname: "Robin" },
    runsRoom: true,
    waitingRoom: { people, spectators: [] },
    lineup: [],
    nextRoundId: null,
    upNext: null,
    roundsPlayed: 2,
    floor: { holders: [], raisedHands: [], timerSeconds: null },
    seesRecap: true,
    ...over,
  });
  const open = async (view: View) => {
    room.view.value = view;
    room.recap.value = [{ at: 1, type: "prompt-ended" }] as never;
    const wrapper = mount(RoomPage, { props: { roomId: "abc123" }, attachTo: document.body });
    await settle();
    return wrapper;
  };
  const follows = (first: Element, second: Element) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

  it("leads the Host's page with End the Room, then Recap so far, ahead of the people", async () => {
    const wrapper = await open(ending());
    const end = button(wrapper, "End the Room").element;
    const recap = button(wrapper, "Recap so far").element;
    const firstControl = wrapper.get(".dr-zones").element.querySelector("button");
    expect(firstControl).toBe(end);
    expect(follows(end, recap)).toBe(true);
    expect(follows(recap, wrapper.get(".waiting-room").element)).toBe(true);
    expect(wrapper.findAll("h1, h2")[0]!.text()).toBe("No Rounds left to play");
    expect(button(wrapper, "Invite your friends").attributes("aria-expanded")).toBe("false");
  });

  it("offers End the Room once, and asks before it ends", async () => {
    const asked: Question[] = [];
    const unregister = registerAsker(async (question) => {
      asked.push(question);
      return true;
    });
    const wrapper = await open(ending());
    const ends = wrapper.findAll("button").filter((b) => b.text() === "End the Room");
    expect(ends).toHaveLength(1);
    await ends[0]!.trigger("click");
    await settle();
    expect(asked[0]?.title).toBe("End the Room for everyone?");
    expect(room.send).toHaveBeenCalledWith({ type: "end-room" });
    unregister();
  });

  it("still leads with the invite in a Room that never played a Round", async () => {
    const wrapper = await open(ending({ roundsPlayed: 0 }));
    expect(wrapper.findAll("h1, h2")[0]!.text()).toBe("Invite your friends");
    expect(wrapper.get(".dr-up-next").text()).not.toContain("End the Room");
  });

  it("goes back to Room settings' own End the Room once a Round is planned", async () => {
    const lineup = [{ id: "r3", setup: { format: "spectrum" as const }, prompts: [] }];
    const wrapper = await open(
      ending({ lineup, nextRoundId: "r3", upNext: { number: 3, format: "spectrum" } }),
    );
    expect(wrapper.get(".dr-up-next").text()).not.toContain("End the Room");
    expect(wrapper.findAll("button").filter((b) => b.text() === "End the Room")).toHaveLength(1);
  });
});
