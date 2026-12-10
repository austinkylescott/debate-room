// @vitest-environment jsdom
// The Floor as a strip under the Prompt: whoever has it is the atom's nucleus, ringed there
// and nowhere else on the Stage; the queue rides the outer orbit, once; the Host gives the
// Floor to the next raised hand in one tap, and to anyone else from their Waiting Room row.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { provideFloorRings, useDiagramMarks, useRowMarks } from "../lib/floorRings";
import type { FloorView, WaitingRoomPerson } from "../room/room";
import Electron from "./Electron.vue";
import FloorPanel from "./FloorPanel.vue";
import SpectrumOrbit from "./SpectrumOrbit.vue";
import WaitingRoomList from "./WaitingRoomList.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const holder = (personId: string, nickname: string) => ({
  personId,
  nickname,
  endsAt: null,
  durationSeconds: null,
  timeUp: false,
});

const floor = (over: Partial<FloorView> = {}): FloorView => ({
  holders: [],
  raisedHands: [],
  timerSeconds: null,
  ...over,
});

/** A Stage as the Room page builds it: the Floor's strip, the orbit and a row under it. */
function stage(view: FloorView) {
  const people = ["Ada", "Linus", "Grace"].map((nickname, i) => ({
    personId: `p${i + 1}`,
    nickname,
    position: 50,
  }));
  const Room = defineComponent({
    setup() {
      provideFloorRings();
      return () => h(Stage);
    },
  });
  const Stage = defineComponent({
    setup() {
      const marks = useDiagramMarks(() => view);
      const rowMarks = useRowMarks(() => marks.value);
      return () =>
        h("div", [
          h(FloorPanel, { floor: view, youId: "p3", isHost: false, onStage: true }),
          h(SpectrumOrbit, {
            people,
            youId: "p3",
            yourPosition: 50,
            moods: {},
            marks: marks.value,
            crossedNotch: null,
          }),
          h(Electron, { name: "Ada", layout: "row", ...rowMarks.value("p1") }),
        ]);
    },
  });
  return mount(Room, { attachTo: document.body });
}

const sparkRings = () => document.querySelectorAll(".dr-atom-electron__speaking, .is-speaking");

describe("the Floor's strip", () => {
  it("rings the speaker once, at the nucleus, and nowhere else on the Stage", async () => {
    stage(floor({ holders: [holder("p1", "Ada")] }));
    await settle();
    expect(sparkRings()).toHaveLength(1);
    expect(document.querySelector(".dr-floor__atom .dr-atom-electron__speaking")).not.toBeNull();
    expect(document.querySelector(".dr-floor__name")?.textContent).toBe("Ada");
    // The row still says so in words.
    expect(document.querySelector(".dr-electron")?.textContent).toContain("has the Floor");
  });

  it("rings a second holder on the orbit, since the nucleus shows only the first", async () => {
    stage(floor({ holders: [holder("p1", "Ada"), holder("p2", "Linus")] }));
    await settle();
    expect(sparkRings()).toHaveLength(2);
    expect(document.querySelectorAll(".dr-orbit .dr-atom-electron__speaking")).toHaveLength(1);
    // Named on the strip too, without a second ring.
    const also = document.querySelector(".dr-floor__also .dr-electron")!;
    expect(also.getAttribute("title")).toBe("Linus");
    expect(also.classList).not.toContain("is-speaking");
  });

  it("shows the queue once, on its outer orbit, and no hand on the diagram", async () => {
    stage(
      floor({
        raisedHands: [
          { personId: "p2", nickname: "Linus" },
          { personId: "p3", nickname: "Grace" },
        ],
      }),
    );
    await settle();
    expect(document.querySelectorAll(".dr-floor__queued")).toHaveLength(2);
    expect(document.querySelectorAll(".dr-orbit .dr-atom-electron__hand")).toHaveLength(0);
    expect(document.querySelector(".dr-floor__next")?.textContent).toBe("Next: Linus, then Grace");
    expect(document.querySelector(".dr-floor__empty")).not.toBeNull();
  });
});

describe("the Host giving the Floor", () => {
  it("gives it to the next raised hand in one tap", async () => {
    const wrapper = mount(FloorPanel, {
      props: {
        floor: floor({
          raisedHands: [
            { personId: "p2", nickname: "Linus" },
            { personId: "p3", nickname: "Grace" },
          ],
        }),
        youId: "host",
        isHost: true,
      },
      attachTo: document.body,
    });
    const give = wrapper.findAll("button").find((b) => b.text() === "Give it to Linus")!;
    await give.trigger("click");
    expect(wrapper.emitted("send")).toEqual([[{ type: "give-floor", personId: "p2" }]]);
    // No list of everyone in the Room to give it to: that's the Waiting Room's job.
    expect(wrapper.findAll("li")).toHaveLength(0);
  });

  it("gives it to anyone else from their row in the Waiting Room, and takes it back there", async () => {
    const person = (id: string, nickname: string) =>
      ({ id, nickname, isHost: false, isCoHost: false }) as WaitingRoomPerson;
    const wrapper = mount(WaitingRoomList, {
      props: {
        people: [person("p1", "Ada"), person("p2", "Linus")],
        youId: "host",
        canManage: true,
        isHost: true,
        floorHolders: ["p1"],
      },
      attachTo: document.body,
    });
    const choose = async (name: string, item: string) => {
      document.querySelector<HTMLElement>(`[aria-label="Actions for ${name}"]`)!.click();
      await settle();
      [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .find((i) => i.textContent?.trim() === item)!
        .click();
      await settle();
    };
    await choose("Linus", "Give the Floor");
    await choose("Ada", "Take the Floor back");
    expect(wrapper.emitted("giveFloor")).toEqual([["p2"]]);
    expect(wrapper.emitted("takeFloor")).toEqual([["p1"]]);
  });

  it("gives a Co-Host the same Give and Take back on each row", async () => {
    const person = (id: string, nickname: string) =>
      ({ id, nickname, isHost: false, isCoHost: false }) as WaitingRoomPerson;
    mount(WaitingRoomList, {
      props: {
        people: [person("p1", "Ada"), person("p2", "Linus")],
        youId: "cohost",
        canManage: true,
        isHost: false,
        floorHolders: ["p1"],
      },
      attachTo: document.body,
    });
    const items = async (name: string) => {
      document.querySelector<HTMLElement>(`[aria-label="Actions for ${name}"]`)!.click();
      await settle();
      const found = [...document.querySelectorAll('[role="menuitem"]')].map((i) =>
        i.textContent?.trim(),
      );
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await settle();
      return found;
    };
    expect(await items("Linus")).toContain("Give the Floor");
    expect(await items("Ada")).toContain("Take the Floor back");
  });
});

describe("the Floor's clock", () => {
  const strip = (
    over: Partial<FloorView>,
    exchange: { startedAt: number; endsAt: number } | null,
  ) =>
    mount(FloorPanel, {
      props: { floor: floor(over), youId: "p3", isHost: false, onStage: true, exchange },
    });
  const timed = (secondsLeft: number) => ({
    ...holder("p1", "Ada"),
    endsAt: Date.now() + secondsLeft * 1000,
    durationSeconds: 60,
  });
  const exchangeWith = (secondsLeft: number) => ({
    startedAt: Date.now() - 60_000,
    endsAt: Date.now() + secondsLeft * 1000,
  });

  it("shows the Exchange's clock during an Exchange, as a repeat of the atom's timer", async () => {
    const wrapper = strip({ holders: [holder("p1", "Linus")] }, exchangeWith(30));
    await settle();
    expect(wrapper.get(".dr-floor__count").text()).toBe("0:30");
    expect(wrapper.get(".dr-floor__clock-label").text()).toBe("Exchange time");
    expect(wrapper.find(".dr-floor__arc").exists()).toBe(true);
    // The atom holds the one real timer: this copy is for the eyes only.
    expect(wrapper.find('[role="timer"]').exists()).toBe(false);
    expect(wrapper.get(".dr-floor__clock").attributes("aria-hidden")).toBe("true");
    wrapper.unmount();
  });

  it("keeps the speaker's own timer outside an Exchange", async () => {
    const wrapper = strip({ holders: [timed(30)] }, null);
    await settle();
    expect(wrapper.get(".dr-floor__count").attributes("role")).toBe("timer");
    expect(wrapper.find(".dr-floor__clock-label").exists()).toBe(false);
    wrapper.unmount();
  });

  it("says Wrap up in the last 10 seconds, and not before", async () => {
    const quiet = strip({ holders: [timed(30)] }, null);
    const low = strip({ holders: [timed(8)] }, null);
    const exchange = strip({ holders: [] }, exchangeWith(8));
    await settle();
    expect(quiet.find(".dr-floor__wrap-up").exists()).toBe(false);
    expect(low.get(".dr-floor__wrap-up").text()).toBe("Wrap up");
    expect(exchange.get(".dr-floor__wrap-up").text()).toBe("Wrap up");
    for (const wrapper of [quiet, low, exchange]) wrapper.unmount();
  });
});
