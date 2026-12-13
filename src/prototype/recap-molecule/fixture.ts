// PROTOTYPE (#89), throwaway: a made-up night as Recap events, so the real Recap components
// (RecapEndCard, RecapPanel) render it. 1, 5 or 15 Prompts across Spectrum, Middle Ground and
// Surrounded Rounds, with people joining as the night goes on (2 to 16 on a Prompt).
import type { Mood } from "../../room/mood";
import type { RecapEvent } from "../../room/room";

const NAMES = [
  "Ada",
  "Linus",
  "Grace",
  "Kiki",
  "Dev",
  "Margaret",
  "Theo",
  "Rosa",
  "Alan",
  "Hedy",
  "Barbara",
  "Tim",
  "Joan",
  "Edsger",
  "Radia",
  "Ken",
];
const MOOD_IDS: Mood[] = ["happy", "love", "amused", "surprised", "thinking", "sad", "angry"];
const PROMPTS = [
  "Pineapple belongs on pizza",
  "A hot dog is a sandwich",
  "Cats make better roommates than dogs",
  "Remote work beats the office",
  "Cereal is a soup",
  "Everyone should learn to cook one great dish",
  "Tipping culture has gone too far",
  "Board games are better than video games",
  "Breakfast is the most important meal",
  "Socks with sandals is fine",
  "Reality TV is an art form",
  "Morning people have it easier",
  "The book is always better than the film",
  "Texting beats calling",
  "Summer is the best season",
];

/** A small seeded random, so a night looks the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

type Format = "spectrum" | "middle-ground" | "surrounded";

/** The night's plan: Rounds, each a Format and how many Prompts; and how many are in at each Round. */
function plan(n: 1 | 5 | 15): { format: Format; prompts: number; people: number }[] {
  if (n === 1) return [{ format: "spectrum", prompts: 1, people: 6 }];
  if (n === 5)
    return [
      { format: "spectrum", prompts: 3, people: 7 },
      { format: "middle-ground", prompts: 2, people: 8 },
    ];
  return [
    { format: "spectrum", prompts: 4, people: 3 },
    { format: "middle-ground", prompts: 3, people: 8 },
    { format: "spectrum", prompts: 4, people: 12 },
    { format: "surrounded", prompts: 2, people: 14 },
    { format: "spectrum", prompts: 2, people: 16 },
  ];
}

/** Each Prompt's split, so the night has a range: agreed, split down the middle, leaning, scattered. */
const SPLITS = ["split", "agree", "lean-disagree", "scatter", "lean-agree", "split", "neutral"];

function position(kind: string, r: () => number): number {
  const notch = (v: number) => v * 25;
  const pick = (weights: number[]) => {
    let x = r() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weights.length; i++) if ((x -= weights[i]!) < 0) return notch(i);
    return notch(4);
  };
  switch (kind) {
    case "split":
      return pick([5, 3, 0.4, 3, 5]);
    case "agree":
      return pick([0.2, 0.4, 1, 5, 4]);
    case "lean-disagree":
      return pick([3, 5, 2, 1, 0.3]);
    case "lean-agree":
      return pick([0.3, 1, 2, 5, 3]);
    case "neutral":
      return pick([0.3, 1.5, 6, 1.5, 0.3]);
    default:
      return pick([1, 1, 1, 1, 1]);
  }
}

export interface Night {
  events: RecapEvent[];
  /** The viewer, marked in the Recap. */
  youId: string;
}

export function night(n: 1 | 5 | 15): Night {
  const r = rng(89 + n);
  const events: RecapEvent[] = [];
  let at = 1_000_000;
  const tick = (ms = 4_000) => (at += ms);
  const ids = NAMES.map((_, i) => `p${i + 1}`);
  let joined = 0;

  events.push({ at: tick(), type: "room-opened", hostNickname: "Robin" });
  let promptIndex = 0;

  plan(n).forEach((round, ri) => {
    while (joined < round.people) {
      events.push({
        at: tick(500),
        type: "person-joined",
        personId: ids[joined]!,
        nickname: NAMES[joined]!,
        as: "participant",
      });
      joined++;
    }
    const playing = ids.slice(0, joined);
    const roundId = `r${ri + 1}`;
    events.push({
      at: tick(),
      type: "round-started",
      roundId,
      format: round.format,
      hostPlaying: false,
    });

    const sides: [string, string] = ["Team Cats", "Team Dogs"];
    const sideOf: Record<string, string> = {};
    if (round.format === "middle-ground") {
      playing.forEach((id, i) => {
        sideOf[id] = sides[i % 2]!;
        events.push({
          at: tick(300),
          type: "side-picked",
          roundId,
          personId: id,
          side: sideOf[id]!,
        });
      });
    }
    let center = "";
    if (round.format === "surrounded") {
      center = playing[2]!;
      events.push({
        at: tick(),
        type: "center-chosen",
        roundId,
        personId: center,
        by: "volunteer",
      });
    }

    for (let pi = 0; pi < round.prompts; pi++) {
      const promptId = `${roundId}-q${pi + 1}`;
      const text = PROMPTS[promptIndex % PROMPTS.length]!;
      const kind = SPLITS[promptIndex % SPLITS.length]!;
      promptIndex++;
      events.push({
        at: tick(),
        type: "prompt-started",
        roundId,
        promptId,
        promptNumber: pi + 1,
        text,
      });

      if (round.format === "spectrum") {
        const before: Record<string, number | null> = {};
        const after: Record<string, number | null> = {};
        for (const id of playing) before[id] = position(kind, r);
        events.push({
          at: tick(30_000),
          type: "positions-revealed",
          roundId,
          promptId,
          by: "everyone-locked-in",
          positions: { ...before },
        });
        for (const id of playing) {
          let end = before[id]!;
          // A few move a notch or two after hearing each other out.
          if (r() < 0.28)
            end = Math.max(0, Math.min(100, end + (r() < 0.5 ? -25 : 25) * (r() < 0.3 ? 2 : 1)));
          after[id] = end;
          if (end !== before[id])
            events.push({
              at: tick(20_000),
              type: "position-moved",
              roundId,
              promptId,
              personId: id,
              position: end,
              reason: "settled",
            });
        }
        moods(events, tick, r, roundId, promptId, playing);
        events.push({
          at: tick(),
          type: "prompt-ended",
          format: "spectrum",
          roundId,
          promptId,
          before,
          after,
        });
      } else if (round.format === "middle-ground") {
        const choices: Record<string, boolean | null> = {};
        const share = [0.2, 0.5, 0.35][pi % 3]!;
        for (const id of playing) choices[id] = r() < share;
        events.push({
          at: tick(30_000),
          type: "choices-revealed",
          roundId,
          promptId,
          by: "everyone-chose",
          choices,
        });
        const final = { ...choices };
        for (const id of playing) {
          if (r() < 0.15) {
            final[id] = !final[id];
            events.push({
              at: tick(15_000),
              type: final[id] ? "stepped-in" : "stepped-back",
              roundId,
              promptId,
              personId: id,
              side: sideOf[id]!,
            });
          }
        }
        moods(events, tick, r, roundId, promptId, playing);
        events.push({
          at: tick(),
          type: "prompt-ended",
          format: "middle-ground",
          roundId,
          promptId,
          sides: sides.map((name) => {
            const on = playing.filter((id) => sideOf[id] === name);
            return { name, steppedIn: on.filter((id) => final[id]).length, onSide: on.length };
          }),
        });
      } else {
        const challengers = playing.filter((id) => id !== center);
        const exchanges = [] as {
          challengerId: string;
          endedBy: "timer" | "vote" | "yield";
          yieldedBy?: "center" | "challenger";
        }[];
        const count = 2 + pi;
        for (let e = 0; e < count; e++) {
          const challengerId = challengers[(e * 3 + pi) % challengers.length]!;
          events.push({
            at: tick(),
            type: "chair-taken",
            roundId,
            promptId,
            personId: challengerId,
            by: "challenger",
          });
          const endedBy = (["timer", "vote", "yield"] as const)[e % 3]!;
          if (endedBy === "vote")
            for (const voter of challengers
              .filter((c) => c !== challengerId)
              .slice(0, Math.ceil(challengers.length / 2)))
              events.push({
                at: tick(1_000),
                type: "removal-vote",
                roundId,
                promptId,
                personId: voter,
                challengerId,
                remove: true,
              });
          const ended =
            endedBy === "yield"
              ? { challengerId, endedBy, yieldedBy: "challenger" as const }
              : { challengerId, endedBy };
          exchanges.push(ended);
          events.push({ at: tick(45_000), type: "exchange-ended", roundId, promptId, ...ended });
        }
        moods(events, tick, r, roundId, promptId, playing);
        events.push({
          at: tick(),
          type: "prompt-ended",
          format: "surrounded",
          roundId,
          promptId,
          exchanges,
        });
      }
    }
    events.push({ at: tick(), type: "round-ended", roundId });

    // Someone takes the Floor between Rounds, so Floor time has bars.
    const speaker = playing[ri % playing.length]!;
    events.push({ at: tick(), type: "floor-given", personId: speaker });
    events.push({ at: tick(40_000 + ri * 25_000), type: "floor-taken", personId: speaker });
  });

  events.push({ at: tick(), type: "room-ended" });
  return { events, youId: "p2" };
}

function moods(
  events: RecapEvent[],
  tick: (ms?: number) => number,
  r: () => number,
  roundId: string,
  promptId: string,
  playing: string[],
) {
  const answers: Record<string, Mood | null> = {};
  for (const id of playing)
    answers[id] = r() < 0.8 ? MOOD_IDS[Math.floor(r() * MOOD_IDS.length)]! : null;
  events.push({
    at: tick(15_000),
    type: "mood-check-in-closed",
    roundId,
    promptId,
    by: "everyone-answered",
    moods: answers,
  });
}
