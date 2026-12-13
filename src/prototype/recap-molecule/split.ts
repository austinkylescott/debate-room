// PROTOTYPE (#89), throwaway: how the room split on one Prompt, read off the Recap summary,
// in the shape every atom variant draws from.
import { nearestNotch } from "../../room/spectrum";
import type { RecapPrompt, RecapRound, RecapSummary } from "../../room/recap";

export interface SplitPerson {
  personId: string;
  nickname: string;
  initials: string;
  /** Changed their mind on this Prompt. */
  moved: boolean;
}

export type Split =
  | {
      format: "spectrum";
      /** People by the notch they ended nearest, Strongly Disagree first. */
      notches: (SplitPerson & { from: number })[][];
    }
  | {
      format: "middle-ground";
      sides: { name: string; stayed: SplitPerson[]; steppedIn: SplitPerson[] }[];
    }
  | {
      format: "surrounded";
      center: SplitPerson | null;
      /** Who held the Chair, in order (the last one sits in it). */
      chair: SplitPerson[];
      challengers: SplitPerson[];
      exchanges: number;
    };

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function splitOf(
  summary: RecapSummary,
  round: RecapRound,
  prompt: RecapPrompt,
): Split | null {
  const nick = (id: string) => summary.people.find((p) => p.personId === id)?.nickname ?? id;
  const person = (id: string, moved = false): SplitPerson => ({
    personId: id,
    nickname: nick(id),
    initials: initialsOf(nick(id)),
    moved,
  });
  const changed = new Set(prompt.mindsChanged);

  if (prompt.spectrum?.positions) {
    const notches: (SplitPerson & { from: number })[][] = [[], [], [], [], []];
    for (const [id, end] of Object.entries(prompt.spectrum.positions.after)) {
      if (end === null) continue;
      const start = prompt.spectrum.positions.before[id] ?? end;
      notches[nearestNotch(end)]!.push({
        ...person(id, changed.has(id)),
        from: nearestNotch(start),
      });
    }
    return { format: "spectrum", notches };
  }
  if (prompt.middleGround?.revealed) {
    const final = new Map(prompt.middleGround.revealed.choices.map((c) => [c.personId, c]));
    const steppedIn = new Map(
      prompt.middleGround.revealed.choices.map((c) => [c.personId, !!c.steppedIn]),
    );
    for (const s of prompt.middleGround.steps) steppedIn.set(s.personId, s.steppedIn);
    const names = prompt.middleGround.summary?.sides.map((s) => s.name) ?? [];
    return {
      format: "middle-ground",
      sides: names.map((name) => {
        const on = [...final.values()].filter((c) => c.side === name);
        return {
          name,
          stayed: on
            .filter((c) => !steppedIn.get(c.personId))
            .map((c) => person(c.personId, changed.has(c.personId))),
          steppedIn: on
            .filter((c) => steppedIn.get(c.personId))
            .map((c) => person(c.personId, changed.has(c.personId))),
        };
      }),
    };
  }
  if (prompt.surrounded) {
    const centerId = round.centers.at(-1)?.personId ?? null;
    const chair = prompt.surrounded.exchanges.map((e) => person(e.challengerId));
    const inChair = new Set(chair.map((c) => c.personId));
    const challengers = summary.people
      .filter((p) => p.joinedAs !== "host" && p.personId !== centerId && !inChair.has(p.personId))
      .filter((p) => p.joinedAt <= prompt.startedAt)
      .map((p) => person(p.personId));
    return {
      format: "surrounded",
      center: centerId ? person(centerId) : null,
      chair,
      challengers,
      exchanges: prompt.surrounded.exchanges.length,
    };
  }
  return null;
}

const NOTCH_WORDS = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];

/** The atom's accessible name: the Prompt and how the room split. */
export function splitLabel(text: string, split: Split | null): string {
  if (!split) return `${text}: not revealed`;
  if (split.format === "spectrum") {
    const parts = split.notches
      .map((people, i) => (people.length ? `${people.length} ${NOTCH_WORDS[i]}` : null))
      .filter(Boolean);
    const moved = split.notches.flat().filter((p) => p.moved).length;
    return `${text}: ${parts.join(", ")}${moved ? `; ${moved} changed their mind` : ""}`;
  }
  if (split.format === "middle-ground") {
    const stepped = split.sides.reduce((n, s) => n + s.steppedIn.length, 0);
    return `${text}: ${stepped} stepped into the middle; ${split.sides
      .map((s) => `${s.name} ${s.stayed.length} stayed`)
      .join(", ")}`;
  }
  return `${text}: ${split.center?.nickname ?? "Nobody"} in the Center, ${split.exchanges} Exchanges`;
}
