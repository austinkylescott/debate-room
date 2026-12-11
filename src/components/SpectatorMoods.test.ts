// @vitest-environment jsdom
// A Spectator's Mood on screen: the control under the Stage, which says it's for the Recap and
// isn't shown live, and the Recap's "Spectators" line, apart from the Moods of people Playing.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { Mood } from "../room/mood";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent, StageView } from "../room/room";
import MoodPanel from "./MoodPanel.vue";
import RecapMoods from "./RecapMoods.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

type Step = "positioning" | "revealed" | "summary";

async function panel(spectator: { mood: Mood | null } | null, step: Step = "positioning") {
  const stage = {
    format: "spectrum",
    spectrum: { step },
    playing: false,
    moods: {},
    checkIn: step === "summary" ? { status: "open", closesAt: 0, answered: [] } : null,
    spectator,
  } as unknown as StageView;
  const wrapper = mount(MoodPanel, {
    props: { stage, personId: "casey" },
    attachTo: document.body,
  });
  await settle();
  return wrapper;
}

const pressed = () =>
  [...document.querySelectorAll('[aria-pressed="true"]')].map((el) =>
    el.getAttribute("aria-label"),
  );

describe("a Spectator's Mood control", () => {
  it("says it's for the Recap and isn't shown live, and describes the Moods with it", async () => {
    await panel({ mood: null });
    const group = document.querySelector('[aria-label="Your Mood"]')!;
    const note = document.getElementById(group.getAttribute("aria-describedby")!)!;
    expect(note.textContent).toContain("Nobody sees it live");
    expect(note.textContent).toContain("Recap");
  });

  it("sends the Mood picked and marks the one the Room has", async () => {
    const wrapper = await panel({ mood: "amused" });
    expect(pressed()).toEqual(["Amused"]);
    await wrapper.get('[aria-label="Sad"]').trigger("click");
    expect(wrapper.emitted("send")).toEqual([[{ type: "set-mood", mood: "sad" }]]);
  });

  it("goes once the Prompt ends, and says their Mood is in the Recap", async () => {
    await panel({ mood: "thinking" }, "summary");
    expect(document.querySelector('[aria-label="Your Mood"]')).toBeNull();
    expect(document.body.textContent).toContain("🤔 Thinking, is in the Recap");
  });

  it("says nothing after the Prompt to a Spectator who set none", async () => {
    await panel({ mood: null }, "summary");
    expect(document.body.textContent).not.toContain("is in the Recap");
  });

  it("isn't shown to someone who joined mid-Prompt", async () => {
    await panel(null);
    expect(document.querySelector('[aria-label="Your Mood"]')).toBeNull();
  });
});

const night: RecapEvent[] = [
  { at: 0, type: "room-opened", hostNickname: "Robin" },
  { at: 1, type: "person-joined", personId: "a", nickname: "Ada", as: "participant" },
  { at: 2, type: "person-joined", personId: "c", nickname: "Casey", as: "spectator" },
  { at: 3, type: "person-joined", personId: "d", nickname: "Drew", as: "spectator" },
  { at: 10, type: "round-started", roundId: "r1", format: "spectrum", hostPlaying: false },
  { at: 11, type: "prompt-started", roundId: "r1", promptId: "p1", promptNumber: 1, text: "Cats" },
  { at: 20, type: "mood-changed", roundId: "r1", promptId: "p1", personId: "a", mood: "love" },
  {
    at: 30,
    type: "spectator-moods",
    roundId: "r1",
    promptId: "p1",
    moods: { c: "sad", d: "sad" },
  },
];

function recapMoods(events: RecapEvent[]) {
  const [prompt] = summarizeRecap(events, 40).rounds[0]!.prompts;
  return mount(RecapMoods, { props: { prompt: prompt! } });
}

describe("a Spectator's Mood in the Recap", () => {
  it("is tallied on a Spectators line, apart from the Moods of people Playing", () => {
    const [playing, spectators] = recapMoods(night).findAll(".dr-recap-moods__tally");
    expect(playing!.text()).toMatch(/Moods.*❤️\s*1/);
    expect(playing!.text()).not.toContain("😢");
    expect(spectators!.text()).toMatch(/Spectators.*😢\s*2/);
  });

  it("shows on a Prompt where only Spectators set one", () => {
    const wrapper = recapMoods(night.filter((e) => e.type !== "mood-changed"));
    expect(wrapper.findAll(".dr-recap-moods__tally")).toHaveLength(1);
    expect(wrapper.text()).toContain("Spectators");
  });

  it("has no Spectators line when none set one", () => {
    const wrapper = recapMoods(night.filter((e) => e.type !== "spectator-moods"));
    expect(wrapper.text()).not.toContain("Spectators");
  });
});
