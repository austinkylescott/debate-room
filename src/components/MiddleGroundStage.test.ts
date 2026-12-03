// @vitest-environment jsdom
// The Middle Ground Stage: the drawing is the list (names on tap), the reveal is a moment
// (a starburst, a headline and a word for screen readers), and before the reveal nothing
// says which way anyone Playing chose: only who has chosen.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { MiddleGroundPersonView, MiddleGroundView } from "../room/middle-ground";
import type { StageView } from "../room/room";
import MiddleGroundStage from "./MiddleGroundStage.vue";

const announce = vi.hoisted(() => vi.fn());
vi.mock("@ui-sdk/core", async (original) => ({
  ...(await original<typeof import("@ui-sdk/core")>()),
  announce,
}));

afterEach(() => {
  document.body.innerHTML = "";
  announce.mockClear();
});

const NAMES = ["Ada", "Linus", "Grace", "Theo", "Bartholomew Fitzwick"];

function person(i: number, over: Partial<MiddleGroundPersonView> = {}): MiddleGroundPersonView {
  return {
    personId: `p${i}`,
    nickname: NAMES[i] ?? `Person ${i}`,
    side: i % 2 ? 1 : 0,
    playing: true,
    chosen: false,
    inMiddle: null,
    ...over,
  };
}

function stage(middle: Partial<MiddleGroundView>): Extract<StageView, { format: "middle-ground" }> {
  return {
    format: "middle-ground",
    roundId: "r1",
    prompt: { id: "q1", text: "Pineapple belongs on pizza", spicy: false },
    promptNumber: 1,
    promptCount: 2,
    hostPlaying: false,
    playing: true,
    moods: {},
    checkIn: null,
    middleGround: {
      sides: ["Cat people", "Dog people"],
      step: "choosing",
      choicesVisible: false,
      people: [],
      yours: null,
      summary: null,
      ...middle,
    },
  };
}

/** Ada (p0) Playing, before the reveal: Linus and Grace have chosen, Theo hasn't. */
const choosing = () =>
  stage({
    people: [
      person(0, { chosen: true }),
      person(1, { chosen: true }),
      person(2, { chosen: true }),
      person(3),
    ],
    yours: { side: 0, playing: true, inMiddle: true },
  });

const revealed = () =>
  stage({
    step: "revealed",
    choicesVisible: true,
    people: [
      person(0, { chosen: true, inMiddle: true }),
      person(1, { chosen: true, inMiddle: true }),
      person(2, { chosen: true, inMiddle: false }),
      person(3, { chosen: false, inMiddle: false }),
    ],
    yours: { side: 0, playing: true, inMiddle: true },
  });

const targets = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll(".dr-mg__target").map((t) => t.attributes("aria-label") ?? "");

describe("the Middle Ground Stage before the reveal, for someone Playing", () => {
  it("names the Sides on tap, with who has chosen, and has nothing to tap in the middle", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: choosing(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(targets(wrapper)).toEqual([
      "Cat people, 2 people: You (has chosen), Grace (has chosen)",
      "Dog people, 2 people: Linus (has chosen), Theo",
    ]);
    // Your own Side is open to begin with.
    expect(wrapper.find(".dr-mg__names").text()).toContain("Cat people");
  });

  it("closes the bowl under the dashed shell and shows only how many have chosen", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: choosing(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.find(".dr-mg__shell").exists()).toBe(true);
    expect(wrapper.text()).toContain("3 of 4 have chosen");
    expect(wrapper.text()).not.toMatch(/stepped into|stepping in|staying|in the middle:/i);
    expect(wrapper.find(".dr-mg__burst").exists()).toBe(false);
  });

  it("is the same picture whichever way anyone chose, so the choices can't be read off it", async () => {
    // The view hides every choice from someone Playing: here it differs only in Ada's own.
    const html = async (inMiddle: boolean) => {
      const view = choosing();
      view.middleGround.yours = { side: 0, playing: true, inMiddle };
      const wrapper = mount(MiddleGroundStage, {
        props: { stage: view, isHost: false, personId: "p0" },
      });
      await settle();
      return wrapper.find(".dr-mg").html();
    };
    expect(await html(true)).toBe(await html(false));
  });
});

describe("the reveal", () => {
  it("is a moment: a starburst, the headline count, and a word for screen readers", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: choosing(), isHost: false, personId: "p0" },
    });
    await settle();
    await wrapper.setProps({ stage: revealed() } as never);
    await settle();
    expect(wrapper.find(".dr-mg__burst").exists()).toBe(true);
    expect(wrapper.find(".dr-mg__shell").exists()).toBe(false);
    expect(wrapper.find(".dr-mg-headline").text()).toBe("2 people stepped into the middle");
    expect(announce).toHaveBeenCalledWith("Choices are out. 2 people stepped into the middle.");
    expect(targets(wrapper)).toContain("The middle, 2 people: You, Linus");
  });

  it("doesn't play the moment again for someone who arrives after it", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: revealed(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.find(".dr-mg__burst").exists()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });
});

describe("the Host's list", () => {
  it("lists everyone once, in Waiting Room order, with a Move to the other Side", async () => {
    const view = stage({
      choicesVisible: true,
      people: [
        person(4, { chosen: true, inMiddle: true }),
        person(1, { chosen: true, inMiddle: false }),
        person(2),
      ],
    });
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: view, isHost: true, personId: "host" },
    });
    await settle();
    const rows = wrapper.findAll(".dr-mg-roster li");
    expect(rows.map((row) => row.find(".dr-electron__name").text())).toEqual([
      "Bartholomew Fitzwick",
      "Linus",
      "Grace",
    ]);
    expect(rows.map((row) => row.find(".dr-mg-roster__place").text())).toEqual([
      "Cat people · stepping in",
      "Dog people · staying",
      "Cat people · deciding",
    ]);
    expect(rows[0].find("button").attributes("aria-label")).toBe(
      "Move Bartholomew Fitzwick to Dog people",
    );
  });

  it("shows only who has chosen to a Host who is Playing", async () => {
    const view = choosing();
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: view, isHost: true, personId: "p0" },
    });
    await settle();
    const places = wrapper.findAll(".dr-mg-roster__place").map((p) => p.text());
    expect(places).toEqual([
      "Cat people · has chosen",
      "Dog people · has chosen",
      "Cat people · has chosen",
      "Dog people · deciding",
    ]);
  });
});
