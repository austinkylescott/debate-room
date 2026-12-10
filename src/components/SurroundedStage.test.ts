// @vitest-environment jsdom
// The Surrounded Stage: the atom carries the Exchange, so each person appears on it once,
// the Stage explains the Center, the Chair and an Exchange itself, and the Host is asked
// before ending the Prompt.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { h } from "vue";
import { registerAsker, type Question } from "../lib/ask";
import { settle } from "../lib/testing/jsdom";
import type { StageView } from "../room/room";
import SurroundedStage from "./SurroundedStage.vue";

const { announce } = vi.hoisted(() => ({ announce: vi.fn() }));
vi.mock("@ui-sdk/core", async (original) => ({
  ...(await original<typeof import("@ui-sdk/core")>()),
  announce,
}));

type SurroundedStageView = Extract<StageView, { format: "surrounded" }>;

const ref = (i: number) => ({ personId: `p${i}`, nickname: `Person ${i}` });

function stageWith(chair: boolean): SurroundedStageView {
  return {
    format: "surrounded",
    prompt: "Pineapple belongs on pizza",
    roundId: "r1",
    promptNumber: 1,
    promptCount: 2,
    playing: true,
    moods: {},
    checkIn: null,
    surrounded: {
      step: "exchanges",
      center: ref(1),
      exchangeSeconds: 90,
      challengers: [2, 3, 4].map(ref),
      chair: chair
        ? { challenger: ref(2), startedAt: 0, endsAt: 90_000, votes: [], votesNeeded: 2 }
        : null,
      cooldown: null,
      exchanges: [],
      summary: null,
    },
  } as unknown as SurroundedStageView;
}

let unregister = () => {};
afterEach(() => {
  unregister();
  document.body.innerHTML = "";
});

describe("the Surrounded Stage", () => {
  it("names the Center and the Challenger in the Chair once, on the atom", () => {
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: false, personId: "p3" },
    });
    const names = wrapper.findAll(".dr-atoms__name").map((n) => n.attributes("title"));
    expect(names).toEqual(["Person 2", "Person 1"]);
    expect(wrapper.find(".seat").exists()).toBe(false);
    expect(wrapper.find('[role="timer"]').attributes("aria-label")).toMatch(/^Exchange time:/);
  });

  it("opens with its Format and place as a sentence-case line, not an eyebrow", () => {
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: false, personId: "p3" },
    });
    expect(wrapper.find(".eyebrow").exists()).toBe(false);
    expect(wrapper.get(".dr-stage-meta").text()).toMatch(/^Surrounded · Prompt 1 of \d+$/);
  });

  it("explains the Center, the Chair and how an Exchange ends", () => {
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: false, personId: "p3" },
    });
    const line = wrapper.find(".dr-surrounded__line").text();
    expect(line).toContain("is in an Exchange with Person 1");
    expect(line).toContain("2 other Challengers vote them out");
    expect(wrapper.find(".dr-surrounded__vote").text()).toBe("Vote Person 2 out");
  });

  it("names the Challenger whole on the vote, so Ada K and Ada L stay apart", async () => {
    const vote = async (nickname: string) => {
      const stage = stageWith(true);
      const surrounded = stage.surrounded;
      const chair = surrounded.chair && {
        ...surrounded.chair,
        challenger: { personId: "p2", nickname },
      };
      const wrapper = mount(SurroundedStage, {
        props: {
          stage: { ...stage, surrounded: { ...surrounded, chair } },
          isHost: false,
          personId: "p3",
        },
      });
      const button = wrapper.find(".dr-surrounded__vote");
      return [button.text(), button.attributes("title")];
    };
    expect(await vote("Ada K")).toEqual(["Vote Ada K out", "Vote Ada K out"]);
    expect(await vote("Ada L")).toEqual(["Vote Ada L out", "Vote Ada L out"]);
  });

  it("says once, politely, when a Challenger is voted out", async () => {
    announce.mockReset();
    const stage = stageWith(true);
    const wrapper = mount(SurroundedStage, {
      props: { stage, isHost: false, personId: "p3" },
    });
    expect(wrapper.find(".dr-surrounded__ended").exists()).toBe(false);

    const votedOut = {
      ...stage,
      surrounded: {
        ...stage.surrounded,
        chair: null,
        cooldown: { personId: "p2", nickname: "Person 2" },
        exchanges: [{ challengerId: "p2", endedBy: "vote" as const, nickname: "Person 2" }],
      },
    };
    // The Stage updates, then updates again with nothing new: still said only once.
    await wrapper.setProps({ stage: votedOut } as never);
    await wrapper.setProps({ stage: { ...votedOut } } as never);
    await settle();

    expect(wrapper.find(".dr-surrounded__ended").text()).toBe(
      "Person 2 was voted out. Person 2 sits out the next Exchange.",
    );
    // Polite (no priority given), and once, however often the Stage updates after.
    expect(announce.mock.calls).toEqual([
      ["Person 2 was voted out. Person 2 sits out the next Exchange."],
    ]);
  });

  it("asks the Host before ending the Prompt, and keeps going on Cancel", async () => {
    const asked: Question[] = [];
    let answer = false;
    unregister = registerAsker(async (question) => {
      asked.push(question);
      return answer;
    });
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: true, personId: "host" },
    });
    const end = wrapper.findAll("button").find((b) => b.text() === "End this Prompt");

    await end?.trigger("click");
    await settle();
    expect(asked[0]?.title).toBe("End this Prompt?");
    expect(wrapper.emitted("send")).toBeUndefined();

    answer = true;
    await end?.trigger("click");
    await settle();
    expect(wrapper.emitted("send")).toEqual([[{ type: "advance" }]]);
  });

  it("hands the Floor's strip the Exchange to clock, and nothing once the Chair is open", () => {
    const floorSlot = (props: { exchange: { endsAt: number } | null }) =>
      h("i", { class: "floor-slot", "data-ends": props.exchange?.endsAt ?? "none" });
    const strip = (chair: boolean) =>
      mount(SurroundedStage, {
        props: { stage: stageWith(chair), isHost: false, personId: "p3" },
        slots: { floor: floorSlot },
      })
        .get(".floor-slot")
        .attributes("data-ends");
    expect(strip(true)).toBe("90000");
    expect(strip(false)).toBe("none");
  });

  it("says Wrap up beside the bond in an Exchange's last 10 seconds", async () => {
    const stage = (secondsLeft: number) => {
      const view = stageWith(true);
      view.surrounded.chair!.endsAt = Date.now() + secondsLeft * 1000;
      view.surrounded.chair!.startedAt = Date.now() - 60_000;
      return view;
    };
    const mountWith = (secondsLeft: number) =>
      mount(SurroundedStage, {
        props: { stage: stage(secondsLeft), isHost: false, personId: "p3" },
      });
    expect(mountWith(30).find(".dr-wrap-up").exists()).toBe(false);
    expect(mountWith(8).get(".dr-wrap-up").text()).toBe("Wrap up");
  });

  it("puts End this Exchange first among the Host's controls", () => {
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: true, personId: "host" },
    });
    const controls = wrapper.find(".dr-surrounded__host").text();
    expect(controls.indexOf("End this Exchange")).toBeLessThan(
      controls.indexOf("Put in the Chair"),
    );
    expect(controls.indexOf("Put in the Chair")).toBeLessThan(
      controls.indexOf("Replace the Center"),
    );
  });
});
