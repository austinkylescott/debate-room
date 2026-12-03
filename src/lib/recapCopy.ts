// The Recap's words, shared by the Recap on screen (RecapPanel, RecapMoods) and the saved
// Recap (recapText.ts), so both tell the night the same way, in the Host's voice.
import { MOODS, type Mood } from "../room/mood";
import type { RecapPrompt, RecapRound } from "../room/recap";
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

/** "reached Neutral", "settled near Agree": a Spectrum move after the reveal. */
export function spectrumMove(move: { reason: "notch" | "settled"; to: number }): string {
  return `${move.reason === "notch" ? "reached" : "settled near"} ${notchLabel(move.to)}`;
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

/**
 * The Moods people picked on a Prompt, most first (Mood order breaks a tie): the Check-in
 * tally once it has closed, else every Mood change so far. Moods nobody picked are left out.
 */
export function promptMoods(prompt: RecapPrompt): { mood: Mood; count: number }[] {
  const counts = new Map<Mood, number>();
  if (prompt.moods.checkIn) {
    for (const m of MOODS) counts.set(m.id, prompt.moods.checkIn.tally.moods[m.id]);
  } else {
    for (const timeline of prompt.moods.timelines)
      for (const change of timeline.changes)
        counts.set(change.mood, (counts.get(change.mood) ?? 0) + 1);
  }
  return MOODS.map((m) => ({ mood: m.id, count: counts.get(m.id) ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);
}
