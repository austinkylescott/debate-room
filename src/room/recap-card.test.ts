// The Recap's end card: the night's standout Prompt, its counts and the cast.
import { describe, expect, it } from "vite-plus/test";
import type { Mood } from "./mood";
import type { MoodRecapEvent, RecapPerson, RecapPrompt, RecapRound, RecapSummary } from "./recap";
import { endCard } from "./recap-card";

function person(personId: string, nickname: string, extra: Partial<RecapPerson> = {}): RecapPerson {
  return {
    personId,
    nickname,
    joinedAs: "participant",
    joinedAt: 0,
    becameParticipantAt: null,
    removedAt: null,
    coHost: [],
    ...extra,
  };
}

const moodChanged = (personId: string, mood: Mood): MoodRecapEvent => ({
  at: 0,
  type: "mood-changed",
  roundId: "r",
  promptId: "p",
  personId,
  mood,
});

function prompt(
  promptNumber: number,
  text: string,
  { mindsChanged = [] as string[], moods = [] as MoodRecapEvent[] } = {},
): RecapPrompt {
  const changes = moods.flatMap((e) => (e.type === "mood-changed" ? [e] : []));
  return {
    promptId: `p${promptNumber}`,
    promptNumber,
    text,
    startedAt: 0,
    endedAt: 1,
    spectrum: null,
    middleGround: null,
    surrounded: null,
    moodEvents: moods,
    spectatorMoods: [],
    moods: {
      timelines: changes.map((e) => ({
        personId: e.personId,
        nickname: e.personId,
        changes: [{ at: e.at, mood: e.mood }],
      })),
      checkIn: null,
      links: [],
    },
    mindsChanged,
  };
}

function round(roundId: string, prompts: RecapPrompt[]): RecapRound {
  return {
    roundId,
    format: "spectrum",
    startedAt: 0,
    endedAt: 1,
    sides: [],
    centers: [],
    prompts,
  };
}

function summary(rounds: RecapRound[], people: RecapPerson[] = []): RecapSummary {
  return { people, floorTime: [], rounds, moodOverview: [], endedAt: 1 };
}

describe("the Recap's end card", () => {
  it("holds the Prompt that changed the most minds", () => {
    const card = endCard(
      summary([
        round("r1", [prompt(1, "Cats beat dogs", { mindsChanged: ["a"] })]),
        round("r2", [
          prompt(1, "Pineapple on pizza"),
          prompt(2, "Mornings are best", { mindsChanged: ["a", "b"] }),
        ]),
      ]),
    );
    expect(card.standout).toEqual({
      roundId: "r2",
      roundNumber: 2,
      promptNumber: 2,
      text: "Mornings are best",
      mindsChanged: 2,
      moods: 0,
    });
  });

  it("breaks a tie on changed minds by the most Moods", () => {
    const card = endCard(
      summary([
        round("r1", [
          prompt(1, "Cats beat dogs", { mindsChanged: ["a"] }),
          prompt(2, "Pineapple on pizza", {
            mindsChanged: ["b"],
            moods: [moodChanged("a", "amused"), moodChanged("b", "love")],
          }),
        ]),
      ]),
    );
    expect(card.standout).toMatchObject({ text: "Pineapple on pizza", mindsChanged: 1, moods: 2 });
  });

  it("counts only the minds of people still in the Room, like the cast", () => {
    const card = endCard(
      summary(
        [
          round("r1", [
            prompt(1, "Cats beat dogs", { mindsChanged: ["a", "gone"] }),
            prompt(2, "Pineapple on pizza", {
              mindsChanged: ["a"],
              moods: [moodChanged("a", "sad")],
            }),
          ]),
        ],
        [person("a", "Ada"), person("gone", "Linus", { removedAt: 5 })],
      ),
    );
    expect(card.standout).toMatchObject({ text: "Pineapple on pizza", mindsChanged: 1 });
  });

  it("breaks a tie on the most Moods, then on the earliest Prompt", () => {
    const tiedOnMinds = endCard(
      summary([
        round("r1", [
          prompt(1, "Cats beat dogs"),
          prompt(2, "Pineapple on pizza", { moods: [moodChanged("a", "amused")] }),
        ]),
      ]),
    );
    expect(tiedOnMinds.standout?.text).toBe("Pineapple on pizza");

    const quietNight = endCard(
      summary([round("r1", [prompt(1, "Cats beat dogs"), prompt(2, "Pineapple on pizza")])]),
    );
    expect(quietNight.standout).toMatchObject({ text: "Cats beat dogs", mindsChanged: 0 });
  });

  it("has no standout Prompt when none was played", () => {
    expect(endCard(summary([])).standout).toBeNull();
  });

  it("counts the Rounds, the Prompts and the people still in the Room", () => {
    const card = endCard(
      summary(
        [round("r1", [prompt(1, "A"), prompt(2, "B")]), round("r2", [prompt(1, "C")])],
        [
          person("host", "Robin", { joinedAs: "host" }),
          person("a", "Ada"),
          person("b", "Linus", { removedAt: 5 }),
          person("c", "Grace", { joinedAs: "spectator" }),
        ],
      ),
    );
    expect(card.counts).toEqual({ rounds: 2, prompts: 3, people: 3 });
    expect(card.cast.map((p) => [p.nickname, p.isHost])).toEqual([
      ["Robin", true],
      ["Ada", false],
      ["Grace", false],
    ]);
  });

  it("gives each of the cast the last Mood they picked all night", () => {
    const checkIn: MoodRecapEvent = {
      at: 0,
      type: "mood-check-in-closed",
      roundId: "r",
      promptId: "p",
      by: "everyone-answered",
      moods: { a: "love", b: null },
    };
    const card = endCard(
      summary(
        [
          round("r1", [
            prompt(1, "A", { moods: [moodChanged("a", "happy"), moodChanged("b", "sad")] }),
            prompt(2, "B", { moods: [checkIn] }),
          ]),
        ],
        [person("a", "Ada"), person("b", "Linus"), person("c", "Grace")],
      ),
    );
    expect(card.cast.map((p) => [p.nickname, p.mood])).toEqual([
      ["Ada", "love"],
      ["Linus", "sad"],
      ["Grace", null],
    ]);
  });
});
