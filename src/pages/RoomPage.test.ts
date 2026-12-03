// @vitest-environment jsdom
// A visitor at the Room's door: joining checks the nickname in the page and shows it's
// waiting on the Room, and the Host PIN form hands focus back to "I'm the Host" on Back.
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { nextTick, ref, shallowRef } from "vue";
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
  previewHost: null,
  stage: null,
  nextRoundId: null,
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
  it("sits at the foot of a Live Room's card, after Join, as a quiet link", () => {
    const wrapper = visit();
    const host = button(wrapper, "I'm the Host");
    expect(host.classes()).toContain("link");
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
    expect(wrapper.text()).toContain("Join the Room");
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
      expect(wrapper.text()).toContain("Join the Room");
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
    previewHost: "Robin",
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
    expect(wrapper.text()).toContain("Join the Room");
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
