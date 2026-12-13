// @vitest-environment jsdom
// The Ended screen: the end card leads with the night's standout Prompt, what was played and
// the cast, and offers one next step; the Recap after it marks your own lines and runs names
// together without a space before a comma.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { RecapEvent } from "../room/room";
import RecapEndCard from "./RecapEndCard.vue";
import RecapPanel from "./RecapPanel.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const night: RecapEvent[] = [
  { at: 0, type: "room-opened", hostNickname: "Robin" },
  { at: 1, type: "person-joined", personId: "a", nickname: "Ada", as: "participant" },
  { at: 2, type: "person-joined", personId: "l", nickname: "Linus", as: "participant" },
  { at: 10, type: "round-started", roundId: "r1", format: "spectrum", hostPlaying: false },
  {
    at: 11,
    type: "prompt-started",
    roundId: "r1",
    promptId: "p1",
    promptNumber: 1,
    text: "Cats beat dogs",
  },
  {
    at: 15,
    type: "prompt-ended",
    format: "spectrum",
    roundId: "r1",
    promptId: "p1",
    before: { a: 25, l: 75 },
    after: { a: 25, l: 75 },
  },
  {
    at: 16,
    type: "prompt-started",
    roundId: "r1",
    promptId: "p2",
    promptNumber: 2,
    text: "Pineapple belongs on pizza",
  },
  {
    at: 20,
    type: "positions-revealed",
    roundId: "r1",
    promptId: "p2",
    by: "everyone-locked-in",
    positions: { a: 25, l: 75 },
  },
  { at: 31, type: "mood-changed", roundId: "r1", promptId: "p2", personId: "a", mood: "amused" },
  {
    at: 40,
    type: "prompt-ended",
    format: "spectrum",
    roundId: "r1",
    promptId: "p2",
    before: { a: 25, l: 75 },
    after: { a: 50, l: 75 },
  },
  { at: 41, type: "round-ended", roundId: "r1" },
  { at: 50, type: "room-ended" },
];

function endCard(props: { youId?: string; isHost?: boolean } = {}) {
  return mount(RecapEndCard, {
    props: {
      roomId: "room",
      events: night,
      youId: props.youId ?? "",
      isHost: props.isHost ?? false,
      expiresOn: "December 10, 2026",
    },
    attachTo: document.body,
  });
}

describe("the Recap's end card", () => {
  it("holds the Prompt that changed the most minds, under what was played", () => {
    const card = endCard();
    expect(card.find("h1").text()).toBe("This Room has ended");
    expect(card.text()).toContain("1 Round · 2 Prompts · 3 people");
    expect(card.find(".dr-prompt__text").text()).toBe("Pineapple belongs on pizza");
    expect(card.find("figcaption").text()).toBe("Changed 1 person's mind.");
  });

  it("shows the cast with their final Moods, and marks you", () => {
    const card = endCard({ youId: "a" });
    const cast = card.find('[aria-label="The cast"]').findAll("li");
    expect(cast.map((li) => li.find(".dr-electron__name").text())).toEqual([
      "Robin",
      "Ada",
      "Linus",
    ]);
    expect(cast[1]!.text()).toContain("feeling Amused");
    expect(cast[1]!.find('[aria-label="You"]').exists()).toBe(true);
    expect(cast[0]!.find('[aria-label="You"]').exists()).toBe(false);
    expect(cast[0]!.text()).toContain("Host");
  });

  it("offers one next step: your own Room, or for the Host another night", () => {
    const visitor = endCard();
    const primary = visitor.findAll(".primary");
    expect(primary.map((b) => b.text())).toEqual(["Start your own Room"]);
    expect(primary[0]!.element.tagName).toBe("A");
    expect(primary[0]!.attributes("href")).toBe("/");
    const host = endCard({ isHost: true });
    expect(host.findAll(".primary").map((b) => b.text())).toEqual(["Run another night"]);
    expect(host.text()).toContain("Save the Recap");
    expect(host.text()).toContain("Save as JSON");
    expect(host.text()).toContain("The Recap stays here until December 10, 2026.");
  });
});

describe("the Recap, Prompt by Prompt", () => {
  it("leads each revealed Prompt with an atom of how the room split, in place of the notch row", () => {
    const log = mount(RecapPanel, { props: { roomId: "room", events: night, youId: "a" } });
    const [unrevealed, revealed] = log.findAll(".dr-recap__prompt");
    expect(unrevealed!.find('[role="img"]').exists()).toBe(false);
    const atom = revealed!.find('[role="img"]');
    expect(atom.attributes("aria-label")).toMatch(
      /^1 Neutral, 1 Agree; 1 changed their mind\. Strongly Disagree: 0 locked in, 0 at the end\. Disagree: 1 locked in, 0 at the end\./,
    );
    // Under the Prompt's title, ahead of what happened on it.
    expect(revealed!.element.children[1]).toBe(atom.element.parentElement);
    // Ada ended nearest Neutral: her electron carries the you star.
    const electrons = atom.findAll(".dr-atom-electron");
    expect(electrons.map((e) => e.text())).toEqual(["A", "L"]);
    expect(electrons.map((e) => e.find(".dr-glyph--you").exists())).toEqual([true, false]);
    expect(log.find(".dr-notch-row").exists()).toBe(false);
    log.unmount();
  });

  it("marks your own lines, and never puts a space before a comma", () => {
    const log = mount(RecapPanel, { props: { roomId: "room", events: night, youId: "a" } });
    const revealed = log.find(".dr-recap__names");
    expect(revealed.findAll(":scope > span").map((s) => s.text())).toEqual([
      "Ada (Disagree)",
      "Linus (Agree)",
    ]);
    expect(revealed.find(".is-yours").find('[aria-label="You"]').exists()).toBe(true);
    expect(log.text()).not.toMatch(/ ,/);
    log.unmount();
  });

  it("shows only the Moods people picked, without Prompt codes or a grid of zeros", () => {
    const log = mount(RecapPanel, { props: { roomId: "room", events: night } });
    expect(log.findAll(".dr-recap-moods__mood").map((m) => m.text())).toEqual(["😂 1"]);
    expect(log.text()).not.toMatch(/R\d·P\d/);
    expect(log.find("table").exists()).toBe(false);
    log.unmount();
  });
});
