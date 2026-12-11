// The Recap's words, shared by the Recap on screen (RecapPanel, RecapMoods) and the saved
// Recap (recapText.ts), so both tell the night the same way, in the Host's voice.
import { MOODS, type Mood } from "../room/mood";
import type { RecapPrompt, RecapRound } from "../room/recap";
import type { MoodLink } from "../room/recap-moods";
import type { RevealCause } from "../room/round";
import { notchLabel as labelOf } from "../room/spectrum";
import type { ExchangeEnd, Yielder } from "../room/surrounded";

/** "1:05": minutes and seconds. */
export function duration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** "3 Rounds · 5 Prompts · 6 people". */
export function headline(counts: { rounds: number; prompts: number; people: number }): string {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return [
    count(counts.rounds, "Round", "Rounds"),
    count(counts.prompts, "Prompt", "Prompts"),
    count(counts.people, "person", "people"),
  ].join(" · ");
}

const REVEALED_BY: Record<RevealCause, string> = {
  host: "by the Host or a Co-Host",
  "everyone-locked-in": "once everyone locked in",
  "everyone-chose": "once everyone chose",
};

/** "Revealed once everyone locked in". */
export function revealed(by: RevealCause): string {
  return `Revealed ${REVEALED_BY[by]}`;
}

/** A Prompt with no reveal: still being played, or ended before one. */
export function notRevealed(prompt: Pick<RecapPrompt, "endedAt">): string {
  return prompt.endedAt === null ? "Not revealed yet." : "Ended before the reveal.";
}

export function notchLabel(position: number | null): string {
  return position === null ? "no position" : labelOf(position);
}

/** A line of the Recap about one person: who, and what they did (after their name). */
export interface PersonLine {
  personId: string;
  nickname: string;
  did: string;
}

/**
 * Each move after the reveal, told once per person: where they started and where they ended
 * ("moved from Agree to Neutral"), leaving out anyone who ended at the notch they started at
 * and anyone a Mood line already tells (moodLine).
 */
export function spectrumMoves(prompt: RecapPrompt): PersonLine[] {
  const told = toldByMoods(prompt);
  const moved = new Map<string, { nickname: string; from: number | null; to: number }>();
  for (const m of prompt.spectrum?.moves ?? []) {
    const seen = moved.get(m.personId);
    moved.set(m.personId, { nickname: m.nickname, from: seen ? seen.from : m.from, to: m.to });
  }
  return [...moved]
    .filter(([personId, m]) => !told.has(personId) && notchLabel(m.from) !== notchLabel(m.to))
    .map(([personId, m]) => ({
      personId,
      nickname: m.nickname,
      did: `moved from ${notchLabel(m.from)} to ${notchLabel(m.to)}`,
    }));
}

/** Middle Ground step-ins and step-backs after the reveal, less any a Mood line tells. */
export function middleSteps(prompt: RecapPrompt): PersonLine[] {
  const told = toldByMoods(prompt);
  return (prompt.middleGround?.steps ?? [])
    .filter((step) => !told.has(step.personId))
    .map((step) => ({
      personId: step.personId,
      nickname: step.nickname,
      did: `(${step.side}) ${step.steppedIn ? "stepped in" : "stepped back"}`,
    }));
}

const toldByMoods = (prompt: RecapPrompt) =>
  new Set(prompt.moods.links.map((link) => link.personId));

/** "went 😮, then moved from Agree to Neutral": a Mood right before a change of position. */
export function moodLine(link: MoodLink): string {
  return `went ${moodOf(link.mood).emoji}, then ${didNext(link)}`;
}

function didNext(link: MoodLink): string {
  const first = link.changes[0]!;
  const last = link.changes.at(-1)!;
  if (first.kind === "moved" && last.kind === "moved") {
    const from = notchLabel(first.from);
    const to = notchLabel(last.to);
    return from === to ? `moved, then came back to ${to}` : `moved from ${from} to ${to}`;
  }
  return link.changes.map(describeChange).join(", then ");
}

function describeChange(change: MoodLink["changes"][number]): string {
  if (change.kind === "moved") return `moved to ${notchLabel(change.to)}`;
  if (change.kind === "stepped-in") return "stepped into the middle";
  return `stepped back to ${change.side}`;
}

/** Why the end card's Prompt stands out, as a sentence under it. */
export function standoutReason(standout: { mindsChanged: number; moods: number }): string {
  const n = standout.mindsChanged;
  if (n > 0) return n === 1 ? "Changed 1 person's mind." : `Changed ${n} people's minds.`;
  if (standout.moods > 0) return "Nobody changed their mind, but this one stirred the most Moods.";
  return "Nobody changed their mind tonight. This is where the night began.";
}

/** How someone became the Center, after their name. */
export function centerMove(center: RecapRound["centers"][number]): string {
  if (center.replaced) return `replaced ${center.replaced.nickname} as the Center`;
  return center.by === "volunteer" ? "stepped up as the Center" : "was picked as the Center";
}

/** A Middle Ground Side pick or move, after the name. */
export function sideMove(pick: RecapRound["sides"][number]): string {
  return pick.from === null ? `picked ${pick.side}` : `moved from ${pick.from} to ${pick.side}`;
}

const EXCHANGE_ENDED: Record<ExchangeEnd, string> = {
  timer: "time ran out",
  vote: "voted out",
  yield: "yielded",
  host: "ended by the Host",
  left: "left the Room",
};

/** How a Surrounded Exchange went, after the Challenger's name. */
export function exchange(
  e: Pick<
    NonNullable<RecapPrompt["surrounded"]>["exchanges"][number],
    "takenBy" | "endedBy" | "yieldedBy"
  >,
): string {
  return `${e.takenBy === "host" ? "was put in the Chair" : "took the Chair"}: ${exchangeEnded(e.endedBy, e.yieldedBy)}`;
}

function exchangeEnded(endedBy: ExchangeEnd | null, yieldedBy: Yielder | null): string {
  if (endedBy === null) return "still in the Chair";
  if (endedBy === "yield" && yieldedBy) {
    return yieldedBy === "center" ? "the Center yielded" : "yielded the Chair";
  }
  return EXCHANGE_ENDED[endedBy];
}

export const moodOf = (mood: Mood) => MOODS.find((m) => m.id === mood)!;

/** How many picked each Mood, listing only the Moods someone picked, most first. */
export type MoodTally = { mood: Mood; count: number }[];

/**
 * The Moods people picked on a Prompt, most first (Mood order breaks a tie): the Check-in
 * tally once it has closed, else every Mood change so far. Moods nobody picked are left out.
 */
export function promptMoods(prompt: RecapPrompt): MoodTally {
  const counts = new Map<Mood, number>();
  if (prompt.moods.checkIn) {
    for (const m of MOODS) counts.set(m.id, prompt.moods.checkIn.tally.moods[m.id]);
  } else {
    for (const timeline of prompt.moods.timelines)
      for (const change of timeline.changes)
        counts.set(change.mood, (counts.get(change.mood) ?? 0) + 1);
  }
  return ranked(counts);
}

/** The Spectators' Moods on a Prompt, tallied apart from `promptMoods`, most first. */
export function spectatorTally(prompt: RecapPrompt): MoodTally {
  const counts = new Map<Mood, number>();
  for (const { mood } of prompt.spectatorMoods) counts.set(mood, (counts.get(mood) ?? 0) + 1);
  return ranked(counts);
}

function ranked(counts: Map<Mood, number>): MoodTally {
  return MOODS.map((m) => ({ mood: m.id, count: counts.get(m.id) ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);
}
