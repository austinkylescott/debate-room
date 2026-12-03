// @vitest-environment jsdom
// The Surrounded Stage: the atom carries the Exchange, so each person appears on it once,
// the Stage explains the Center, the Chair and an Exchange itself, and the Host is asked
// before ending the Prompt.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { registerAsker, type Question } from "../lib/ask";
import { settle } from "../lib/testing/jsdom";
import type { StageView } from "../room/room";
import SurroundedStage from "./SurroundedStage.vue";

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

  it("explains the Center, the Chair and how an Exchange ends", () => {
    const wrapper = mount(SurroundedStage, {
      props: { stage: stageWith(true), isHost: false, personId: "p3" },
    });
    const line = wrapper.find(".dr-surrounded__line").text();
    expect(line).toContain("is in an Exchange with Person 1");
    expect(line).toContain("2 of the other Challengers vote Person 2 out");
    expect(wrapper.text()).toContain("Vote Person out");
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
