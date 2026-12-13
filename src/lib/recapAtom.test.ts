// The atom leading each Prompt in the Recap's Prompt by Prompt: how the room split, drawn
// (a Starburst for Spectrum, the Sides and the bowl for Middle Ground, the Center and the
// Chair for Surrounded), and named in words for screen readers.
import { describe, expect, it } from "vite-plus/test";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent } from "../room/room";
import { nearestNotch as nearestNotchOf } from "../room/spectrum";
import { recapAtom, toSegment } from "./recapAtom";

const joined = (ids: string[]): RecapEvent[] => [
  { at: 0, type: "room-opened", hostNickname: "Robin" },
  ...ids.map((id, i): RecapEvent => ({
    at: 1 + i / 100,
    type: "person-joined",
    personId: id,
    nickname: `${id.toUpperCase()} ${id}`,
    as: "participant",
  })),
];

const promptStarted = (format: "spectrum" | "middle-ground" | "surrounded"): RecapEvent[] => [
  { at: 10, type: "round-started", roundId: "r1", format, hostPlaying: false },
  {
    at: 11,
    type: "prompt-started",
    roundId: "r1",
    promptId: "p1",
    promptNumber: 1,
    text: "Pineapple belongs on pizza",
  },
];

/** A Spectrum Prompt that ended with these positions (locked in, then at the end). */
function spectrum(before: Record<string, number>, after: Record<string, number> = before) {
  const events: RecapEvent[] = [
    ...joined(Object.keys(after)),
    ...promptStarted("spectrum"),
    {
      at: 20,
      type: "positions-revealed",
      roundId: "r1",
      promptId: "p1",
      by: "everyone-locked-in",
      positions: before,
    },
    {
      at: 40,
      type: "prompt-ended",
      format: "spectrum",
      roundId: "r1",
      promptId: "p1",
      before,
      after,
    },
  ];
  return atomOf(events);
}

function atomOf(events: RecapEvent[], youId?: string) {
  const recap = summarizeRecap(events, 100);
  const round = recap.rounds[0]!;
  return recapAtom(recap, round, round.prompts[0]!, youId);
}

const NOTCH_ANGLES = [205, 147.5, 90, 32.5, -25];

describe("the Starburst, for a Spectrum Prompt", () => {
  it("puts each person on the spoke of the notch they ended nearest", () => {
    const atom = spectrum(
      { a: 0, b: 25, c: 50, d: 75, e: 100 },
      { a: 0, b: 0, c: 55, d: 80, e: 100 },
    );
    if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
    const { nucleus } = atom;
    const notchOf = (id: string) => {
      const e = atom.electrons.find((x) => x.personId === id)!;
      const angle = (Math.atan2(nucleus.y - e.y, e.x - nucleus.x) * 180) / Math.PI;
      const gaps = NOTCH_ANGLES.map((a) => Math.abs(((angle - a + 540) % 360) - 180));
      return gaps.indexOf(Math.min(...gaps));
    };
    expect(["a", "b", "c", "d", "e"].map(notchOf)).toEqual([0, 0, 2, 3, 4]);
  });
});

/** Every way to put n people on the five notches. */
function* mixes(n: number, notches = 5): Generator<number[]> {
  if (notches === 1) return yield [n];
  for (let here = 0; here <= n; here++) {
    for (const rest of mixes(n - here, notches - 1)) yield [here, ...rest];
  }
}

const NOTCH_VALUES = [0, 25, 50, 75, 100];
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${String(i).padStart(2, "0")}`);

/** Electrons touching (outlines included), or leaving the drawing with their ring. */
function crowding(electrons: { x: number; y: number; radius: number }[]) {
  const problems: string[] = [];
  electrons.forEach((e, i) => {
    const reach = e.radius + 1 + 4;
    if (e.x < reach || e.y < reach || e.x > 240 - reach || e.y > 240 - reach) {
      problems.push(`off the drawing at ${e.x.toFixed(0)},${e.y.toFixed(0)}`);
    }
    for (const o of electrons.slice(i + 1)) {
      if (Math.hypot(e.x - o.x, e.y - o.y) < e.radius + o.radius + 2) problems.push("overlap");
    }
  });
  return problems;
}

/** How far someone sits off the line of their own notch's spoke, and how far out along it. */
function offSpoke(
  atom: { nucleus: { x: number; y: number } },
  e: { x: number; y: number },
  notch: number,
) {
  const a = (NOTCH_ANGLES[notch]! * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a), -Math.sin(a)];
  const [px, py] = [e.x - atom.nucleus.x, e.y - atom.nucleus.y];
  return { off: Math.abs(px * dy - py * dx), out: px * dx + py * dy };
}

describe("the Starburst, stacked along its spokes", () => {
  it("puts a notch's people in single file on its spoke while there's room", () => {
    for (let n = 2; n <= 10; n++) {
      for (const mix of mixes(n)) {
        if (mix.some((count) => count > 3)) continue;
        const ends: Record<string, number> = {};
        let next = 0;
        mix.forEach((count, notch) => {
          for (let k = 0; k < count; k++) ends[ids(n)[next++]!] = NOTCH_VALUES[notch]!;
        });
        const atom = spectrum(ends);
        if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
        for (const e of atom.electrons) {
          const { off, out } = offSpoke(atom, e, nearestNotchOf(ends[e.personId!]!));
          expect(off, mix.join(",")).toBeLessThan(1);
          expect(out).toBeGreaterThan(0);
        }
      }
    }
  });

  it("stacks a crowded notch two abreast along its spoke", () => {
    const ends = Object.fromEntries(ids(6).map((id) => [id, 50]));
    const atom = spectrum(ends);
    if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
    for (const e of atom.electrons) {
      const { off, out } = offSpoke(atom, e, 2);
      expect(off).toBeLessThanOrEqual(15);
      expect(out).toBeGreaterThan(0);
    }
  });
});

describe("the Starburst with a crowd", () => {
  it("seats 2 to 16 people at any mix of notches, none touching, all inside the drawing", () => {
    for (let n = 2; n <= 16; n++) {
      const people = ids(n);
      for (const mix of mixes(n)) {
        const ends: Record<string, number> = {};
        let next = 0;
        mix.forEach((count, notch) => {
          for (let k = 0; k < count; k++) ends[people[next++]!] = NOTCH_VALUES[notch]!;
        });
        const atom = spectrum(ends);
        if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
        expect(atom.electrons).toHaveLength(n);
        expect(crowding(atom.electrons), mix.join(",")).toEqual([]);
        // No spoke runs under someone on another notch.
        atom.spokes.forEach((spoke, notch) => {
          const others = atom.electrons.filter((e) => nearestNotchOf(ends[e.personId!]!) !== notch);
          for (const e of others) {
            expect(toSegment(e, spoke.from, spoke.to), mix.join(",")).toBeGreaterThan(e.radius);
          }
        });
      }
    }
  }, 60_000); // Every mix of 2 to 16 people: about 15,000 Starbursts.
});

describe("the Starburst's marks", () => {
  const ended = () =>
    spectrum({ a: 0, b: 0, c: 25, d: 75, e: 75, f: 75 }, { a: 0, b: 0, c: 0, d: 75, e: 75, f: 50 });

  it("rings the people who changed their mind", () => {
    const atom = ended();
    const moved = atom?.electrons.filter((e) => e.moved).map((e) => e.personId);
    expect(moved?.sort()).toEqual(["c", "f"]);
  });

  it("marks your own electron", () => {
    const events = [...joined(["a", "b"]), ...promptStarted("spectrum")];
    const atom = atomOf(
      [
        ...events,
        {
          at: 20,
          type: "positions-revealed",
          roundId: "r1",
          promptId: "p1",
          by: "everyone-locked-in",
          positions: { a: 0, b: 100 },
        },
      ],
      "b",
    );
    expect(atom?.electrons.filter((e) => e.you).map((e) => e.personId)).toEqual(["b"]);
  });

  it("dips the two Strongly spokes below the horizontal, the middle one straight up", () => {
    const atom = ended();
    if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
    const [sd, , neutral, , sa] = atom.spokes;
    expect(sd!.to.y).toBeGreaterThan(atom.nucleus.y);
    expect(sd!.to.x).toBeLessThan(atom.nucleus.x);
    expect(sa!.to.y).toBeGreaterThan(atom.nucleus.y);
    expect(sa!.to.x).toBeGreaterThan(atom.nucleus.x);
    expect(neutral!.to.x).toBeCloseTo(atom.nucleus.x);
    expect(neutral!.to.y).toBeLessThan(atom.nucleus.y);
  });

  it("keeps a short spoke for an empty notch", () => {
    const atom = ended();
    if (atom?.format !== "spectrum") throw new Error("expected a Starburst");
    const length = (s: { from: { x: number; y: number }; to: { x: number; y: number } }) =>
      Math.hypot(s.to.x - atom.nucleus.x, s.to.y - atom.nucleus.y);
    expect(length(atom.spokes[1]!)).toBeGreaterThan(atom.nucleus.radius);
    expect(length(atom.spokes[1]!)).toBeLessThan(length(atom.spokes[0]!));
  });

  it("is named with the split, who changed their mind, and the counts the notch row showed", () => {
    expect(ended()?.name).toBe(
      "3 Strongly Disagree, 1 Neutral, 2 Agree; 2 changed their mind. " +
        "Strongly Disagree: 2 locked in, 3 at the end. Disagree: 1 locked in, 0 at the end. " +
        "Neutral: 0 locked in, 1 at the end. Agree: 3 locked in, 2 at the end. " +
        "Strongly Agree: 0 locked in, 0 at the end.",
    );
  });

  it("draws no atom for a Prompt that was never revealed", () => {
    expect(atomOf([...joined(["a", "b"]), ...promptStarted("spectrum")])).toBeNull();
    const endedUnrevealed: RecapEvent[] = [
      ...joined(["a", "b"]),
      ...promptStarted("spectrum"),
      {
        at: 40,
        type: "prompt-ended",
        format: "spectrum",
        roundId: "r1",
        promptId: "p1",
        before: { a: 25, b: 75 },
        after: { a: 25, b: 75 },
      },
    ];
    expect(atomOf(endedUnrevealed)).toBeNull();
  });
});

/**
 * A Middle Ground Prompt between Cats and Dogs: each person's Side, whether they stepped in
 * at the reveal, and the step-ins and step-backs after it.
 */
function middleGround(
  people: Record<string, { side: "Cats" | "Dogs"; steppedIn: boolean }>,
  steps: { personId: string; steppedIn: boolean }[] = [],
  { ended = true, youId }: { ended?: boolean; youId?: string } = {},
) {
  const ids = Object.keys(people);
  const final = new Map(ids.map((id) => [id, people[id]!.steppedIn]));
  for (const s of steps) final.set(s.personId, s.steppedIn);
  const events: RecapEvent[] = [
    ...joined(ids),
    ...promptStarted("middle-ground"),
    ...ids.map((id): RecapEvent => ({
      at: 12,
      type: "side-picked",
      roundId: "r1",
      personId: id,
      side: people[id]!.side,
    })),
    {
      at: 20,
      type: "choices-revealed",
      roundId: "r1",
      promptId: "p1",
      by: "everyone-chose",
      choices: Object.fromEntries(ids.map((id) => [id, people[id]!.steppedIn])),
    },
    ...steps.map((s): RecapEvent => ({
      at: 30,
      type: s.steppedIn ? "stepped-in" : "stepped-back",
      roundId: "r1",
      promptId: "p1",
      personId: s.personId,
      side: people[s.personId]!.side,
    })),
  ];
  if (ended) {
    const side = (name: string) => ({
      name,
      steppedIn: ids.filter((id) => people[id]!.side === name && final.get(id)).length,
      onSide: ids.filter((id) => people[id]!.side === name).length,
    });
    events.push({
      at: 40,
      type: "prompt-ended",
      format: "middle-ground",
      roundId: "r1",
      promptId: "p1",
      sides: [side("Cats"), side("Dogs")],
    });
  }
  return atomOf(events, youId);
}

/** Whether a disc of radius r (and its 1-unit outline) lies wholly inside the bowl. */
const inBowl = (
  bowl: { x: number; y: number; radius: number },
  e: { x: number; y: number; radius: number },
) =>
  e.y - (e.radius + 1) >= bowl.y &&
  Math.hypot(e.x - bowl.x, e.y - bowl.y) + e.radius + 1 <= bowl.radius;

describe("the Middle Ground atom", () => {
  it("puts who stayed on their Side's atom, in its fill, and who stepped in in the bowl", () => {
    const atom = middleGround(
      {
        a: { side: "Cats", steppedIn: false },
        b: { side: "Cats", steppedIn: true },
        c: { side: "Dogs", steppedIn: false },
        d: { side: "Dogs", steppedIn: false },
      },
      [{ personId: "d", steppedIn: true }],
    );
    if (atom?.format !== "middle-ground") throw new Error("expected Middle Ground");
    const [cats, dogs] = atom.sides;
    const of = (id: string) => atom.electrons.find((e) => e.personId === id)!;
    expect(cats!.x).toBeLessThan(dogs!.x);
    expect(of("a").fill).toBe("disagree");
    expect(Math.hypot(of("a").x - cats!.x, of("a").y - cats!.y)).toBeGreaterThan(0);
    expect(of("a").x).toBeLessThan(atom.bowl.x);
    expect(of("c").fill).toBe("agree");
    expect(of("c").x).toBeGreaterThan(atom.bowl.x);
    expect(of("b").fill).toBe("disagree");
    expect(of("d").fill).toBe("agree");
    expect(inBowl(atom.bowl, of("b"))).toBe(true);
    expect(inBowl(atom.bowl, of("d"))).toBe(true);
    expect(of("d").moved).toBe(true);
  });

  it("holds all 16 people Playing wholly inside the bowl when they all step in", () => {
    const people = Object.fromEntries(
      ids(16).map((id, i) => [id, { side: i % 2 ? "Dogs" : "Cats", steppedIn: true }] as const),
    );
    const atom = middleGround(people);
    if (atom?.format !== "middle-ground") throw new Error("expected Middle Ground");
    expect(new Set(atom.electrons.map((e) => e.personId))).toEqual(new Set(ids(16)));
    for (const e of atom.electrons) expect(inBowl(atom.bowl, e), e.personId!).toBe(true);
    expect(crowding(atom.electrons)).toEqual([]);
  });

  it("seats 2 to 16 people at any split, none touching, all inside the drawing", () => {
    for (let n = 2; n <= 16; n++) {
      const people = ids(n);
      for (const [cats, catsIn, dogsIn] of mixes(n, 3)) {
        const sides = people.map((id, i) => ({
          id,
          side: i < cats! + catsIn! ? ("Cats" as const) : ("Dogs" as const),
          steppedIn: i >= cats! && i < cats! + catsIn! + dogsIn!,
        }));
        const atom = middleGround(
          Object.fromEntries(sides.map((s) => [s.id, { side: s.side, steppedIn: s.steppedIn }])),
        );
        if (atom?.format !== "middle-ground") throw new Error("expected Middle Ground");
        expect(crowding(atom.electrons), `${cats},${catsIn},${dogsIn}`).toEqual([]);
        for (const e of atom.electrons.filter(
          (x) => sides.find((s) => s.id === x.personId)?.steppedIn,
        )) {
          expect(inBowl(atom.bowl, e)).toBe(true);
        }
      }
    }
  });

  it("is named with each Side's split and who changed their mind", () => {
    const atom = middleGround(
      {
        a: { side: "Cats", steppedIn: false },
        b: { side: "Cats", steppedIn: true },
        c: { side: "Dogs", steppedIn: false },
      },
      [{ personId: "c", steppedIn: true }],
    );
    expect(atom?.name).toBe(
      "Cats: 1 stayed, 1 stepped in. Dogs: 0 stayed, 1 stepped in. 1 changed their mind.",
    );
  });

  it("draws the live split before the Prompt ends", () => {
    const atom = middleGround(
      { a: { side: "Cats", steppedIn: true }, b: { side: "Dogs", steppedIn: false } },
      [],
      { ended: false },
    );
    expect(atom?.name).toBe("Cats: 0 stayed, 1 stepped in. Dogs: 1 stayed, 0 stepped in.");
  });

  it("draws no atom before the choices are revealed", () => {
    expect(atomOf([...joined(["a", "b"]), ...promptStarted("middle-ground")])).toBeNull();
  });
});

/**
 * A Surrounded Prompt with these people Playing: a Center, the Challengers who took the
 * Chair in turn, and a Mood Check-in that asked everyone Playing.
 */
function surrounded(
  playing: string[],
  { center, chair = [] as string[], youId }: { center?: string; chair?: string[]; youId?: string },
) {
  const events: RecapEvent[] = [...joined([...playing, "watcher"]), ...promptStarted("surrounded")];
  if (center) {
    events.push({ at: 12, type: "center-chosen", roundId: "r1", personId: center, by: "host" });
  }
  chair.forEach((id, i) => {
    events.push(
      {
        at: 20 + i,
        type: "chair-taken",
        roundId: "r1",
        promptId: "p1",
        personId: id,
        by: "challenger",
      },
      {
        at: 20.5 + i,
        type: "exchange-ended",
        roundId: "r1",
        promptId: "p1",
        challengerId: id,
        endedBy: "timer",
      },
    );
  });
  events.push(
    {
      at: 40,
      type: "prompt-ended",
      format: "surrounded",
      roundId: "r1",
      promptId: "p1",
      exchanges: chair.map((id) => ({ challengerId: id, endedBy: "timer" })),
    },
    {
      at: 45,
      type: "mood-check-in-closed",
      roundId: "r1",
      promptId: "p1",
      by: "everyone-answered",
      moods: Object.fromEntries(playing.map((id) => [id, null])),
    },
  );
  return atomOf(events, youId);
}

describe("the Surrounded atom", () => {
  it("holds the Center in the nucleus, the last Challenger in the Chair, and the rest on the shell", () => {
    const atom = surrounded(["a", "b", "c", "d", "e"], {
      center: "a",
      chair: ["b", "c"],
      youId: "d",
    });
    if (atom?.format !== "surrounded") throw new Error("expected Surrounded");
    const of = (id: string) => atom.electrons.find((e) => e.personId === id);
    expect(of("a")).toMatchObject({ x: atom.center.x, y: atom.center.y });
    expect(of("c")).toMatchObject({ x: atom.chair.x, y: atom.chair.y });
    expect(atom.chair.y).toBeLessThan(atom.center.y);
    for (const id of ["b", "d", "e"]) {
      const e = of(id)!;
      expect(e.fill).toBe("surface");
      expect(Math.hypot(e.x - atom.center.x, e.y - atom.center.y)).toBeCloseTo(atom.shell);
    }
    expect(of("watcher")).toBeUndefined();
    expect(of("d")!.you).toBe(true);
    expect(atom.open).toEqual({ center: false, chair: false });
  });

  it("leaves the Chair open when nobody took it", () => {
    const atom = surrounded(["a", "b", "c"], { center: "a" });
    if (atom?.format !== "surrounded") throw new Error("expected Surrounded");
    expect(atom.open.chair).toBe(true);
    expect(atom.electrons).toHaveLength(3);
  });

  it("seats 2 to 16 people Playing, none touching, all inside the drawing", () => {
    for (let n = 2; n <= 16; n++) {
      const people = ids(n);
      const atom = surrounded(people, { center: people[0], chair: [people[1]!] });
      expect(atom?.electrons).toHaveLength(n);
      expect(crowding(atom!.electrons)).toEqual([]);
    }
  });

  it("is named with the Center, the Chair and the Exchanges", () => {
    expect(surrounded(["a", "b", "c", "d"], { center: "a", chair: ["b", "c"] })?.name).toBe(
      "A a in the Center. C c last in the Chair. 2 Exchanges; 2 other Challengers.",
    );
    expect(surrounded(["a", "b"], { center: "a" })?.name).toBe(
      "A a in the Center. Nobody took the Chair; 1 Challenger.",
    );
  });
});
