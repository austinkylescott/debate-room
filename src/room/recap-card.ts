// The Recap's end card (the Ended screen's first view): the night's standout Prompt, its
// headline counts and the cast with their final Moods. Derived from the Recap summary
// (./recap.ts), never stored. Pure and dependency-free like the rest of the Room module.

import type { Mood } from "./mood";
import type { RecapSummary } from "./recap";

export interface EndCard {
  /** The Prompt that changed the most minds, or null if no Prompt was played. */
  standout: Standout | null;
  /** Rounds played, Prompts played, and everyone in the Room at the end. */
  counts: { rounds: number; prompts: number; people: number };
  /** Everyone still in the Room at the end, in the order they joined, the Host first. */
  cast: CastMember[];
}

export interface Standout {
  roundId: string;
  /** 1-based, in the order the Rounds were played. */
  roundNumber: number;
  promptNumber: number;
  text: string;
  /** How many people still in the Room changed their mind on it. */
  mindsChanged: number;
  /** How many times someone picked a Mood on it. */
  moods: number;
}

export interface CastMember {
  personId: string;
  nickname: string;
  isHost: boolean;
  /** The last Mood they picked all night, or null if they never picked one. */
  mood: Mood | null;
}

export function endCard(summary: RecapSummary): EndCard {
  const prompts = summary.rounds.flatMap((round, r) =>
    round.prompts.map((prompt) => ({ round, roundNumber: r + 1, prompt })),
  );

  // Counted among the people still in the Room, so the count matches the cast.
  const removed = new Set(
    summary.people.filter((p) => p.removedAt !== null).map((p) => p.personId),
  );

  // The most minds changed wins; then the most Mood changes; then the earliest.
  let standout: Standout | null = null;
  let best = { minds: -1, moods: -1 };
  for (const { round, roundNumber, prompt } of prompts) {
    const minds = prompt.mindsChanged.filter((id) => !removed.has(id)).length;
    const moods = prompt.moods.timelines.reduce((n, t) => n + t.changes.length, 0);
    if (minds < best.minds || (minds === best.minds && moods <= best.moods)) continue;
    best = { minds, moods };
    standout = {
      roundId: round.roundId,
      roundNumber,
      promptNumber: prompt.promptNumber,
      text: prompt.text,
      mindsChanged: minds,
      moods,
    };
  }

  const lastMood = new Map<string, Mood>();
  for (const { prompt } of prompts) {
    for (const event of prompt.moodEvents) {
      if (event.type === "mood-changed") lastMood.set(event.personId, event.mood);
      else
        for (const [personId, mood] of Object.entries(event.moods))
          if (mood !== null) lastMood.set(personId, mood);
    }
  }

  const cast = summary.people
    .filter((person) => person.removedAt === null)
    .map((person) => ({
      personId: person.personId,
      nickname: person.nickname,
      isHost: person.joinedAs === "host",
      mood: lastMood.get(person.personId) ?? null,
    }));

  return {
    standout,
    counts: { rounds: summary.rounds.length, prompts: prompts.length, people: cast.length },
    cast,
  };
}
