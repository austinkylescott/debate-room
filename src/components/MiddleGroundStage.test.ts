// @vitest-environment jsdom
// The Middle Ground Stage: the drawing is the list (names on tap), the reveal is a moment
// (a starburst, a headline and a word for screen readers), and before the reveal nothing
// says which way anyone Playing chose: only who has chosen.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
  chooseMiddle,
  pickSide,
  startMiddleGround,
  viewMiddleGround,
  type MiddleGround,
  type MiddleGroundPersonView,
  type MiddleGroundView,
} from "../room/middle-ground";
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
    spectator: null,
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

  it("opens with its Format and place as a sentence-case line, not an eyebrow", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: choosing(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.find(".eyebrow").exists()).toBe(false);
    expect(wrapper.get(".dr-stage-meta").text()).toMatch(/^Middle Ground · Prompt \d+ of \d+$/);
  });

  it("closes the bowl under a dashed lid and shows only how many have chosen", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: choosing(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.find(".dr-mg__lid").exists()).toBe(true);
    expect(wrapper.text()).toContain("3 of 4 have chosen");
    expect(wrapper.text()).not.toMatch(/stepped into|stepping in|staying|in the middle:/i);
    expect(wrapper.find(".dr-mg__burst").exists()).toBe(false);
  });

  it("asks whether to step in, saying the choice stays hidden until the reveal", async () => {
    const view = choosing();
    view.middleGround.yours = { side: 0, playing: true, inMiddle: null };
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: view, isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.text()).toContain(
      "Do you step into the middle? Your choice stays hidden until the reveal.",
    );
  });
});

/** Applies a Middle Ground rule, failing the test on a refusal. */
function apply(outcome: { middleGround: MiddleGround } | { rejection: { message: string } }) {
  if ("rejection" in outcome) throw new Error(outcome.rejection.message);
  return outcome.middleGround;
}

/**
 * The Room before the reveal: Ada, Linus, Grace and Theo Playing, alternating Sides, Ada in the
 * middle; the others chose `others` (Linus, Grace, Theo). Ivy joined mid-Prompt.
 */
function roomBeforeTheReveal(others: [boolean, boolean, boolean]): MiddleGround {
  let room = startMiddleGround(["Cat people", "Dog people"], ["p0", "p1", "p2", "p3"]);
  for (const [i, id] of ["p0", "p1", "p2", "p3"].entries()) {
    room = apply(pickSide(room, id, i % 2));
  }
  room = apply(chooseMiddle(room, "p0", true));
  for (const [i, id] of ["p1", "p2", "p3"].entries()) {
    room = apply(chooseMiddle(room, id, others[i]));
  }
  return room;
}

const ROLES = {
  "someone Playing": { personId: "p0", isSpectator: false },
  "a Spectator": { personId: null, isSpectator: true },
  "someone who joined mid-Prompt": { personId: "p9", isSpectator: false },
} as const;

describe("before the reveal, whichever way the others chose", () => {
  const nicknames = new Map(
    ["Ada", "Linus", "Grace", "Theo", "Ivy"].map((n, i) => [`p${i === 4 ? 9 : i}`, n]),
  );

  for (const [role, viewer] of Object.entries(ROLES)) {
    it(`shows ${role} exactly the same Stage, names and labels`, async () => {
      const render = async (others: [boolean, boolean, boolean]) => {
        const middleGround = viewMiddleGround(
          roomBeforeTheReveal(others),
          { personId: viewer.personId, seesHidden: false },
          ["p0", "p1", "p2", "p3", "p9"],
          nicknames,
        );
        const view = stage({});
        view.middleGround = middleGround;
        view.playing = viewer.personId === "p0";
        const wrapper = mount(MiddleGroundStage, {
          props: {
            stage: view,
            isHost: false,
            personId: viewer.personId ?? "spectator",
            isSpectator: viewer.isSpectator,
          },
        });
        await settle();
        const labels = wrapper.findAll("[aria-label]").map((e) => e.attributes("aria-label"));
        const html = wrapper.html();
        wrapper.unmount();
        return { html, labels };
      };
      const one = await render([true, false, true]);
      const other = await render([false, true, false]);
      expect(one.labels.length).toBeGreaterThan(0);
      expect(other.labels).toEqual(one.labels);
      expect(other.html).toBe(one.html);
    });
  }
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
    expect(wrapper.find(".dr-mg__lid").exists()).toBe(false);
    expect(wrapper.find(".dr-mg-headline").text()).toBe("2 people stepped into the middle");
    expect(wrapper.find(".dr-mg-headline").classes()).toContain("is-arriving");
    expect(announce).toHaveBeenCalledWith("Choices are out. 2 people stepped into the middle.");
    expect(targets(wrapper)).toContain("The middle, 2 people: You, Linus");
  });

  it("doesn't play the moment again for someone who arrives after it", async () => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: revealed(), isHost: false, personId: "p0" },
    });
    await settle();
    expect(wrapper.find(".dr-mg__burst").exists()).toBe(false);
    expect(wrapper.find(".dr-mg-headline").classes()).not.toContain("is-arriving");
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

describe("after the reveal, the names carry only what the drawing doesn't", () => {
  const mountRevealed = async (view = revealed(), isHost = false) => {
    const wrapper = mount(MiddleGroundStage, {
      props: { stage: view, isHost, personId: isHost ? "host" : "p0" },
    });
    await settle();
    return wrapper;
  };

  it("names the open cluster's people, with no second set of electrons and no count", async () => {
    const wrapper = await mountRevealed();
    const names = wrapper.get(".dr-mg__names");
    expect(names.get(".dr-cluster__title").text()).toBe("The middle");
    expect(names.findAll(".dr-cluster__name").map((n) => n.text())).toEqual(["Ada", "Linus"]);
    expect(names.find(".dr-electron").exists()).toBe(false);
    expect(names.find(".dr-cluster__count").exists()).toBe(false);
  });

  it("keeps the electron of someone the drawing bundled into a +N, with their Mood", async () => {
    const crowd = Array.from({ length: 30 }, (_, i) => person(i, { chosen: true, inMiddle: true }));
    const view = revealed();
    view.middleGround.people = crowd;
    view.moods = Object.fromEntries(crowd.map((p) => [p.personId, "amused" as const]));
    const wrapper = await mountRevealed(view);
    const names = wrapper.get(".dr-mg__names");
    const bundled = names.findAll(".dr-electron");
    expect(bundled.length).toBeGreaterThan(0);
    expect(names.findAll(".dr-cluster__name").length + bundled.length).toBe(30);
    expect(bundled[0]!.text()).toContain("😂");
  });

  it("leaves the Host's list its Side and Move, without repeating the middle or the Mood", async () => {
    const view = revealed();
    view.moods = { p0: "amused" };
    const wrapper = await mountRevealed(view, true);
    expect(wrapper.findAll(".dr-mg-roster__place").map((p) => p.text())).toEqual([
      "Cat people",
      "Dog people",
      "Cat people",
      "Dog people",
    ]);
    const first = wrapper.get(".dr-mg-roster li");
    expect(first.text()).not.toContain("😂");
    expect(first.get("button").attributes("aria-label")).toBe("Move Ada to Dog people");
  });
});
