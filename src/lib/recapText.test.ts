// The saved Recap, in words: what someone reads when they open the file after the night.
import { describe, expect, it } from "vite-plus/test";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent } from "../room/room";
import { promptMoods } from "./recapCopy";
import { recapText } from "./recapText";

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
    text: "Pineapple belongs on pizza",
  },
  {
    at: 20,
    type: "positions-revealed",
    roundId: "r1",
    promptId: "p1",
    by: "everyone-locked-in",
    positions: { a: 25, l: 75 },
  },
  {
    at: 30,
    type: "position-moved",
    roundId: "r1",
    promptId: "p1",
    personId: "a",
    position: 50,
    reason: "notch",
  },
  { at: 31, type: "mood-changed", roundId: "r1", promptId: "p1", personId: "a", mood: "amused" },
  { at: 32, type: "mood-changed", roundId: "r1", promptId: "p1", personId: "l", mood: "amused" },
  { at: 33, type: "mood-changed", roundId: "r1", promptId: "p1", personId: "l", mood: "love" },
  {
    at: 40,
    type: "prompt-ended",
    format: "spectrum",
    roundId: "r1",
    promptId: "p1",
    before: { a: 25, l: 75 },
    after: { a: 50, l: 75 },
  },
  { at: 41, type: "round-ended", roundId: "r1" },
  { at: 50, type: "room-ended" },
];

describe("the saved Recap", () => {
  it("tells the night in words, from the headline to each Prompt", () => {
    const text = recapText(summarizeRecap(night, 60), "December 3, 2026");
    expect(text).toBe(
      [
        "Debate Room · Recap",
        "Ended December 3, 2026",
        "1 Round · 1 Prompt · 3 people",
        "",
        "The night's standout: “Pineapple belongs on pizza”",
        "Changed 1 person's mind.",
        "",
        "Cast: Robin (Host), Ada (😂), Linus (❤️)",
        "",
        "Round 1 · Spectrum",
        "  Prompt 1: Pineapple belongs on pizza",
        "    Revealed once everyone locked in: Ada (Disagree), Linus (Agree)",
        "    Ada moved from Disagree to Neutral",
        "    Locked in → at the end: Strongly Disagree 0 → 0, Disagree 1 → 0, Neutral 0 → 1, Agree 1 → 1, Strongly Agree 0 → 0",
        "    Moods: 😂 2 · ❤️ 1",
        "",
      ].join("\n"),
    );
  });

  it("names the standout Prompt even on a night when nobody changed their mind", () => {
    const steady = night.map((e) =>
      e.type === "prompt-ended" && e.format === "spectrum" ? { ...e, after: e.before } : e,
    );
    const text = recapText(summarizeRecap(steady, 60), "December 3, 2026");
    expect(text).toContain(
      "The night's standout: “Pineapple belongs on pizza”\nNobody changed their mind, but this one stirred the most Moods.",
    );
  });

  it("lists only the Moods people picked, most first", () => {
    const [prompt] = summarizeRecap(night, 60).rounds[0]!.prompts;
    expect(promptMoods(prompt!)).toEqual([
      { mood: "amused", count: 2 },
      { mood: "love", count: 1 },
    ]);
  });
});

describe("Spectators' Moods in the saved Recap", () => {
  it("gets a line of its own, apart from the Moods of people Playing", () => {
    const watched: RecapEvent[] = [
      ...night.slice(0, -2),
      {
        at: 40,
        type: "spectator-moods",
        roundId: "r1",
        promptId: "p1",
        moods: { c: "sad", d: "angry", e: "sad" },
      },
      ...night.slice(-2),
    ];
    const text = recapText(summarizeRecap(watched, 60), "December 3, 2026");
    expect(text).toContain("    Moods: 😂 2 · ❤️ 1\n    Spectators' Moods: 😢 2 · 😠 1");
  });
});
