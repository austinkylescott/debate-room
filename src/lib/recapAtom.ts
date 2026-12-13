// The atom leading each Prompt in the Recap's Prompt by Prompt (DESIGN.md, The Recap): how
// the room split, read off the Recap summary and laid out in one 240-unit square drawing.
// Spectrum is the Starburst: an ink nucleus with five spokes, one per notch, and everyone
// who ended with a position stacked outward along the spoke of the notch they ended
// nearest. Middle Ground is the two Sides as atoms over the avocado bowl that holds whoever
// ended stepped in. Surrounded is the Center as the nucleus, the Chair on its ring, and
// everyone else Playing on the dashed outer shell. Each is also named in one sentence, as
// the drawing is one image to a screen reader. Pure: RecapAtom.vue draws what this returns.
import { nearestNotch, SPECTRUM_NOTCHES, type Distribution } from "../room/spectrum";
import type { RecapPrompt, RecapRound, RecapSummary } from "../room/recap";
import { seatsInBowl, seatsOnOrbit, type Point } from "./atoms";

/** The drawing's box, in drawing units; it renders at about this many CSS px. */
export const ATOM_VIEW = { width: 240, height: 240 } as const;

/** An electron's radius: its initials render at 12px inside it. */
export const ATOM_ELECTRON = 12;

/** How far the dashed "changed their mind" ring sits outside an electron's rim. */
export const MOVED_RING = 3;

export type AtomFill = "disagree" | "agree" | "surface" | "raised";

/** One person drawn on the atom (or a "+N" electron standing in for the rest). */
export interface AtomElectron extends Point {
  key: string;
  /** Null for a "+N" electron. */
  personId: string | null;
  /** Their nickname, for the initials; "+N" for the rest. */
  name: string;
  fill: AtomFill;
  radius: number;
  /** Changed their mind on this Prompt: a dashed ink ring round them. */
  moved: boolean;
  /** The viewer: the you star on the upper-right rim. */
  you: boolean;
}

/** An ink spoke, from the nucleus out to the ball at its tip. */
export interface Spoke {
  from: Point;
  to: Point;
}

export type RecapAtom =
  | {
      format: "spectrum";
      nucleus: Point & { radius: number };
      /** One per notch, Strongly Disagree first. */
      spokes: Spoke[];
      electrons: AtomElectron[];
      /** The accessible name. */
      name: string;
    }
  | {
      format: "middle-ground";
      /** Each Side's atom: a small ink nucleus (drawn when its inner ring is empty) and orbit. */
      sides: (Point & { rx: number; ry: number; nucleus: boolean })[];
      bowl: Point & { radius: number };
      electrons: AtomElectron[];
      name: string;
    }
  | {
      format: "surrounded";
      center: Point & { radius: number };
      /** The Center's ring, with the Chair at its top. */
      ring: number;
      chair: Point;
      /** The dashed outer shell. */
      shell: number;
      electrons: AtomElectron[];
      /** Whether the nucleus and the Chair are empty: drawn as open, dashed seats. */
      open: { center: boolean; chair: boolean };
      name: string;
    };

interface Person {
  personId: string;
  nickname: string;
  moved: boolean;
}

/**
 * The atom for one Prompt, or null for a Prompt whose choices were never revealed (its
 * "not revealed" line stands alone). `youId` is the viewer, who carries the you star.
 */
export function recapAtom(
  recap: RecapSummary,
  round: RecapRound,
  prompt: RecapPrompt,
  youId?: string | null,
): RecapAtom | null {
  const nicknames = new Map(recap.people.map((p) => [p.personId, p.nickname]));
  const changed = new Set(prompt.mindsChanged);
  const person = (personId: string, nickname?: string): Person => ({
    personId,
    nickname: nicknames.get(personId) ?? nickname ?? personId,
    moved: changed.has(personId),
  });
  const you = (id: string | null) => !!youId && id === youId;

  if (prompt.spectrum) {
    const ends = spectrumEnds(prompt.spectrum);
    if (!ends) return null;
    const notches: Person[][] = SPECTRUM_NOTCHES.map(() => []);
    for (const [id, end] of Object.entries(ends)) {
      if (end !== null) notches[nearestNotch(end)]!.push(person(id));
    }
    return {
      format: "spectrum",
      ...starburst(notches, you),
      name: spectrumName(notches, prompt.spectrum.summary),
    };
  }
  if (prompt.middleGround) {
    const { revealed, steps, summary } = prompt.middleGround;
    if (!revealed) return null;
    const ends = new Map<string, { side: string; steppedIn: boolean }>();
    for (const c of revealed.choices) {
      if (c.side !== null) ends.set(c.personId, { side: c.side, steppedIn: !!c.steppedIn });
    }
    for (const s of steps) ends.set(s.personId, { side: s.side, steppedIn: s.steppedIn });
    // The Sides in their order: the summary's once the Prompt ends, else as people picked.
    const names = summary?.sides.map((s) => s.name) ?? [...new Set(round.sides.map((s) => s.side))];
    for (const end of ends.values()) if (!names.includes(end.side)) names.push(end.side);
    const sides = names.slice(0, 2).map((name) => {
      const on = [...ends].filter(([, end]) => end.side === name);
      return {
        name,
        stayed: on.filter(([, end]) => !end.steppedIn).map(([id]) => person(id)),
        steppedIn: on.filter(([, end]) => end.steppedIn).map(([id]) => person(id)),
      };
    });
    const everyone = sides.flatMap((s) => [...s.stayed, ...s.steppedIn]);
    return {
      format: "middle-ground",
      ...middleGroundAtom(sides, you),
      name: `${sides
        .map((s) => `${s.name}: ${s.stayed.length} stayed, ${s.steppedIn.length} stepped in.`)
        .join(" ")}${movedSentence(everyone)}`,
    };
  }
  if (prompt.surrounded) {
    const ended = prompt.endedAt ?? Infinity;
    const centerId = round.centers.filter((c) => c.at <= ended).at(-1)?.personId ?? null;
    const chairId = prompt.surrounded.exchanges.at(-1)?.challengerId ?? null;
    const shell = playingOn(recap, prompt)
      .filter((id) => id !== centerId && id !== chairId)
      .map((id) => person(id));
    const center = centerId ? person(centerId) : null;
    const chair = chairId ? person(chairId) : null;
    const exchanges = prompt.surrounded.exchanges.length;
    const challengers = `${shell.length} ${chair ? "other " : ""}${
      shell.length === 1 ? "Challenger" : "Challengers"
    }`;
    return {
      format: "surrounded",
      ...surroundedAtom(center, chair, shell, you),
      name: [
        center ? `${center.nickname} in the Center.` : "Nobody in the Center.",
        chair
          ? `${chair.nickname} last in the Chair. ${exchanges} ${exchanges === 1 ? "Exchange" : "Exchanges"}; ${challengers}.`
          : `Nobody took the Chair; ${challengers}.`,
      ].join(" "),
    };
  }
  return null;
}

/**
 * Who was Playing a Surrounded Prompt, in the order they joined. Its Mood Check-in asked
 * exactly them; before that closes, the Participants in the Room when the Prompt started,
 * and anyone it saw take part (the Center, a Challenger, a voter).
 */
function playingOn(recap: RecapSummary, prompt: RecapPrompt): string[] {
  const asked = prompt.moodEvents.find((e) => e.type === "mood-check-in-closed");
  const seen = new Set(
    asked?.type === "mood-check-in-closed"
      ? Object.keys(asked.moods)
      : (prompt.surrounded?.exchanges ?? []).flatMap((e) => [
          e.challengerId,
          ...e.votes.map((v) => v.personId),
        ]),
  );
  const inRoom = (p: RecapSummary["people"][number]) => {
    const since = p.joinedAs === "participant" ? p.joinedAt : p.becameParticipantAt;
    return (
      since !== null &&
      since <= prompt.startedAt &&
      (p.removedAt === null || p.removedAt > (prompt.endedAt ?? Infinity))
    );
  };
  return recap.people
    .filter((p) => seen.has(p.personId) || (!asked && inRoom(p)))
    .map((p) => p.personId);
}

/** Where everyone ended: from the summary once the Prompt ends, or the reveal and moves since. */
function spectrumEnds(
  spectrum: NonNullable<RecapPrompt["spectrum"]>,
): Record<string, number | null> | null {
  if (!spectrum.revealed) return null;
  if (spectrum.positions) return spectrum.positions.after;
  const ends: Record<string, number | null> = {};
  for (const p of spectrum.revealed.positions) ends[p.personId] = p.position;
  for (const m of spectrum.moves) ends[m.personId] = m.to;
  return ends;
}

// The Starburst. The nucleus sits a little below the middle, as the two Strongly spokes dip
// 25° under the horizontal and the middle one rises straight up.
const NUCLEUS = { x: ATOM_VIEW.width / 2, y: 140, radius: 12 };
/** Each notch's spoke, in degrees anticlockwise from 3 o'clock, Strongly Disagree first. */
const SPOKE_ANGLES = [205, 147.5, 90, 32.5, -25];
const NOTCH_FILLS: AtomFill[] = ["disagree", "disagree", "surface", "agree", "agree"];
/** Centre to centre between electrons: clear of each other's "changed their mind" ring. */
const SPACING = 30;
/** How far out along its spoke a notch's first electron sits. */
const FIRST_OUT = 30;
/** An empty notch's short spoke, and the ball at a spoke's tip. */
const EMPTY_SPOKE = 24;
export const BALL = 3.5;
/** The ball sits this far past a notch's farthest electron. */
const TIP_GAP = 8;
/** A populated spoke reaches at least this far, so even a quiet split reads as a starburst. */
const REACH = 96;
/** Electrons, with their "changed their mind" ring, keep this far inside the drawing. */
const EDGE = ATOM_ELECTRON + MOVED_RING + 2;
/** How much a seat further out along the spoke costs, against one off to its side. */
const ALONG_COST = 0.6;
/** A notch's share of the angle to a populated neighbour, tried in turn till everyone fits. */
const SHARES = [0.5, 0.7, 0.85];
/** How far past straight below a Strongly notch's crowd may wrap when the other is empty. */
const WRAP = 35;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const along = (degrees: number) => ({
  x: Math.cos(toRadians(degrees)),
  y: -Math.sin(toRadians(degrees)),
});
const at = (degrees: number, distance: number): Point => {
  const d = along(degrees);
  return { x: NUCLEUS.x + d.x * distance, y: NUCLEUS.y + d.y * distance };
};
/** A point's direction from the nucleus, in degrees within [-90, 270). */
const angleOf = (p: Point) => {
  const a = (Math.atan2(NUCLEUS.y - p.y, p.x - NUCLEUS.x) * 180) / Math.PI;
  return ((a + 90 + 360) % 360) - 90;
};

type Seat = Point & { out: number };

/** A seat `out` along a spoke and `off` to its side. */
function seatOn(degrees: number, out: number, off: number): Seat {
  const d = along(degrees);
  return {
    x: NUCLEUS.x + d.x * out - d.y * off,
    y: NUCLEUS.y + d.y * out + d.x * off,
    out,
  };
}

/**
 * The ways a notch's people stack along its spoke, tidiest first: single file on the spoke;
 * two abreast, zigzagging either side of it; and for a crowd, a wedge on a hex lattice laid
 * along the spoke, cheapest first (a seat costs its distance off the spoke plus some of its
 * distance out), so it grows wider rather than running off the drawing.
 */
function layoutsFor(degrees: number): Seat[][] {
  // In fine steps, so a file can start a little further out when its first seat is taken.
  const file = Array.from({ length: 40 }, (_, k) => seatOn(degrees, FIRST_OUT + k * 5, 0));
  const lane = (SPACING * Math.sqrt(3)) / 4;
  const pairs = Array.from({ length: 16 }, (_, k) =>
    seatOn(degrees, FIRST_OUT + (k * SPACING) / 2, k % 2 ? lane : -lane),
  );
  const wedge: (Seat & { cost: number })[] = [];
  for (let row = -4; row < 12; row++) {
    const out = FIRST_OUT + row * SPACING * (Math.sqrt(3) / 2);
    for (let column = -6; column <= 6; column++) {
      const off = (column + (row % 2) / 2) * SPACING;
      wedge.push({
        ...seatOn(degrees, out, off),
        cost: Math.abs(off) + ALONG_COST * Math.abs(out),
      });
    }
  }
  return [file, pairs, wedge.sort((a, b) => a.cost - b.cost)];
}
const LAYOUTS = SPOKE_ANGLES.map(layoutsFor);
/** Only the wedge: what every mix falls back to when the tidier stacks can't seat it. */
const WEDGE_ONLY = 2;

/** The distance from p to the segment ab. */
export function toSegment(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

type NotchSpoke = Spoke & { notch: number };

/**
 * Seats each notch's people, the most crowded notch first, each in the tidiest layout from
 * `layout` on that holds them all. Each notch keeps to its sector: the angles nearer its
 * spoke than a populated neighbour's (a crowded notch gets more of the angle between them),
 * and the Strongly notches may run down to straight below. Nobody sits on another notch's
 * spoke. Null when someone has no seat.
 */
function seatNotches(
  counts: number[],
  share: number,
  layout: number,
  /** Populated notches' spokes already found running under someone on another notch. */
  keptClear: NotchSpoke[],
): Seat[][] | null {
  const populated = counts.flatMap((n, i) => (n > 0 ? [i] : []));
  const spokesToClear = SPOKE_ANGLES.flatMap((a, notch) =>
    counts[notch] ? [] : [{ notch, from: at(a, 0), to: at(a, EMPTY_SPOKE + BALL) }],
  ).concat(keptClear);
  const placed: Point[] = [];
  const seats: Seat[][] = counts.map(() => []);
  const last = SPOKE_ANGLES.length - 1;
  for (const i of [...populated].sort((a, b) => counts[b]! - counts[a]!)) {
    const k = populated.indexOf(i);
    const spoke = SPOKE_ANGLES[i]!;
    const towards = (j: number, angle = SPOKE_ANGLES[j]!) => {
      const mine = Math.min(share, Math.max(1 - share, counts[i]! / (counts[i]! + counts[j]!)));
      return spoke + (angle - spoke) * mine;
    };
    // The two Strongly notches meet below the nucleus, round the far side from the others:
    // with the other one empty, a crowd may wrap on under the nucleus.
    const before = populated[k - 1];
    const after = populated[k + 1];
    let upTo = before !== undefined ? towards(before) : counts[last] ? 270 : 270 + WRAP;
    let downTo = after !== undefined ? towards(after) : counts[0] ? -90 : -90 - WRAP;
    if (i === 0 && counts[last]) upTo = towards(last, SPOKE_ANGLES[last]! + 360);
    if (i === last && counts[0]) downTo = towards(0, SPOKE_ANGLES[0]! - 360);
    const free = (seat: Point, taken: Point[]) => {
      const turn = ((angleOf(seat) - spoke + 540) % 360) - 180;
      return (
        turn <= upTo - spoke &&
        turn >= downTo - spoke &&
        insideBox(seat, EDGE) &&
        Math.hypot(seat.x - NUCLEUS.x, seat.y - NUCLEUS.y) >= FIRST_OUT - 0.01 &&
        taken.every((p) => Math.hypot(seat.x - p.x, seat.y - p.y) >= SPACING - 0.01) &&
        spokesToClear.every(
          (s) => s.notch === i || toSegment(seat, s.from, s.to) >= ATOM_ELECTRON + 1.5,
        )
      );
    };
    for (const option of LAYOUTS[i]!.slice(layout)) {
      const mine: Seat[] = [];
      for (const seat of option) {
        if (mine.length === counts[i]) break;
        if (free(seat, [...placed, ...mine])) mine.push(seat);
      }
      if (mine.length === counts[i]) {
        seats[i] = mine;
        placed.push(...mine);
        break;
      }
    }
    if (seats[i]!.length < counts[i]!) return null;
  }
  return seats;
}

/** Each notch's spoke: out past its farthest electron to the ball, or short when it's empty. */
function spokesFor(seats: Seat[][]): Spoke[] {
  return SPOKE_ANGLES.map((angle, i) => {
    const farthest = Math.max(0, ...seats[i]!.map((s) => s.out));
    let reach = farthest ? Math.max(farthest + ATOM_ELECTRON + TIP_GAP, REACH) : EMPTY_SPOKE;
    // Keep the ball inside the drawing.
    while (!insideBox(at(angle, reach), BALL + 1)) reach -= 1;
    return { from: at(angle, NUCLEUS.radius), to: at(angle, reach) };
  });
}

/**
 * Seats everyone, then checks that no spoke runs under someone on another notch; when one
 * does, seats everyone again keeping that spoke clear. Tidy stacks first, wedges after.
 */
function seatEveryone(counts: number[]): { seats: Seat[][]; spokes: Spoke[] } {
  for (const layout of [0, WEDGE_ONLY]) {
    for (const share of SHARES) {
      const keptClear: NotchSpoke[] = [];
      for (let attempt = 0; attempt < 5; attempt++) {
        const seats = seatNotches(counts, share, layout, keptClear);
        if (!seats) break;
        const spokes = spokesFor(seats);
        const crossed = spokes
          .map((spoke, notch) => ({ ...spoke, notch }))
          .filter((spoke) =>
            seats.some(
              (mine, notch) =>
                notch !== spoke.notch &&
                mine.some((seat) => toSegment(seat, spoke.from, spoke.to) <= ATOM_ELECTRON + 1),
            ),
          );
        if (crossed.length === 0) return { seats, spokes };
        keptClear.push(...crossed);
      }
    }
  }
  throw new Error(`No room on the Starburst for ${counts.join(", ")}`);
}

function starburst(notches: Person[][], you: (id: string) => boolean) {
  const { seats, spokes } = seatEveryone(notches.map((people) => people.length));
  const electrons = notches.flatMap((people, i) =>
    people.map((p, j) => electronAt(seats[i]![j]!, p, NOTCH_FILLS[i]!, you)),
  );
  return { nucleus: NUCLEUS, spokes, electrons };
}

const insideBox = (p: Point, margin: number) =>
  p.x >= margin &&
  p.x <= ATOM_VIEW.width - margin &&
  p.y >= margin &&
  p.y <= ATOM_VIEW.height - margin;

const NOTCH_WORDS = SPECTRUM_NOTCHES.map((n) => n.label);

const movedCount = (people: Person[]) => people.filter((p) => p.moved).length;
const movedClause = (people: Person[]) =>
  movedCount(people) ? `; ${movedCount(people)} changed their mind` : "";
const movedSentence = (people: Person[]) =>
  movedCount(people) ? ` ${movedCount(people)} changed their mind.` : "";

function spectrumName(
  notches: Person[][],
  summary: { before: Distribution; after: Distribution } | null,
): string {
  const split = notches
    .map((people, i) => (people.length ? `${people.length} ${NOTCH_WORDS[i]}` : null))
    .filter((part): part is string => part !== null);
  const head = `${split.length ? split.join(", ") : "Nobody placed"}${movedClause(notches.flat())}.`;
  if (!summary) return head;
  const counts = NOTCH_WORDS.map(
    (word, i) => `${word}: ${summary.before[i]} locked in, ${summary.after[i]} at the end.`,
  );
  return [head, ...counts].join(" ");
}

// Middle Ground: the two Sides as atoms, upper left and upper right, over the avocado bowl.
const SIDE_ATOMS = [
  { x: 62, y: 70 },
  { x: 178, y: 70 },
];
/** Each Side's orbit, and the inner ring that takes the rest when it's full. */
const SIDE_ORBIT = { rx: 44, ry: 52 };
const SIDE_INNER = { rx: 15, ry: 23 };
const SIDE_FILLS = ["disagree", "agree"] as const;
/** A half-disc hanging from its rim, between and below the Sides, room for all 16 people. */
const BOWL = { x: ATOM_VIEW.width / 2, y: 140, radius: 96 };
/** A Side's small ink nucleus. */
export const SIDE_NUCLEUS = 6;

/** A drawn electron for someone, or a "+N" for the rest when `person` is a count. */
function electronAt(
  seat: Point,
  who: Person | number,
  fill: AtomFill,
  you: (id: string) => boolean,
  radius = ATOM_ELECTRON,
): AtomElectron {
  if (typeof who === "number") {
    const name = `+${who}`;
    return {
      key: `${fill}${name}`,
      personId: null,
      name,
      ...seat,
      fill,
      radius,
      moved: false,
      you: false,
    };
  }
  return {
    key: who.personId,
    personId: who.personId,
    name: who.nickname,
    ...seat,
    fill,
    radius,
    moved: who.moved,
    you: you(who.personId),
  };
}

/** Seats on an orbit for as many as it holds, then the inner ring (with a "+N" past that). */
function seatSide(center: Point, people: Person[], start: number) {
  const outer = seatsOnOrbit(
    center,
    SIDE_ORBIT.rx,
    SIDE_ORBIT.ry,
    people.length,
    ATOM_ELECTRON,
    start,
  );
  if (!outer.extra) return { seats: outer.seats, inner: false, overflow: null };
  const holds = outer.seats.length + 1;
  const full = seatsOnOrbit(center, SIDE_ORBIT.rx, SIDE_ORBIT.ry, holds, ATOM_ELECTRON, start);
  const inner = seatsOnOrbit(
    center,
    SIDE_INNER.rx,
    SIDE_INNER.ry,
    people.length - holds,
    ATOM_ELECTRON,
    start,
  );
  return {
    seats: [...full.seats, ...inner.seats],
    inner: true,
    overflow: inner.extra ? { at: inner.extra, count: inner.overflow } : null,
  };
}

function middleGroundAtom(
  sides: { stayed: Person[]; steppedIn: Person[] }[],
  you: (id: string) => boolean,
) {
  const electrons: AtomElectron[] = [];
  const atoms = SIDE_ATOMS.map((center, i) => {
    const fill = SIDE_FILLS[i]!;
    const people = sides[i]?.stayed ?? [];
    // Each Side's people start on its outer edge, away from the other.
    const { seats, inner, overflow } = seatSide(center, people, i === 0 ? Math.PI : 0);
    seats.forEach((seat, j) => electrons.push(electronAt(seat, people[j]!, fill, you)));
    if (overflow) electrons.push(electronAt(overflow.at, overflow.count, fill, you));
    return { ...center, ...SIDE_ORBIT, nucleus: !inner };
  });

  const middle = sides.flatMap((side, i) =>
    side.steppedIn.map((p) => ({ p, fill: SIDE_FILLS[i]! })),
  );
  const seating = seatsInBowl(BOWL, middle.length, ATOM_ELECTRON);
  seating.seats.forEach((seat, j) =>
    electrons.push(electronAt(seat, middle[j]!.p, middle[j]!.fill, you)),
  );
  if (seating.extra) electrons.push(electronAt(seating.extra, seating.overflow, "surface", you));

  return { sides: atoms, bowl: BOWL, electrons };
}

// Surrounded: the Center as the nucleus, the Chair on its ring, the rest on the dashed shell.
const CENTER = { x: ATOM_VIEW.width / 2, y: 120, radius: 20 };
const RING = 52;
const CHAIR = { x: CENTER.x, y: CENTER.y - RING };
const SHELL = 102;

function surroundedAtom(
  center: Person | null,
  chair: Person | null,
  shell: Person[],
  you: (id: string) => boolean,
) {
  const electrons: AtomElectron[] = [];
  if (center) electrons.push(electronAt(CENTER, center, "surface", you, CENTER.radius));
  if (chair) electrons.push(electronAt(CHAIR, chair, "raised", you));
  // Clockwise from just past the top, so nobody sits straight over the Chair.
  const seating = seatsOnOrbit(
    CENTER,
    SHELL,
    SHELL,
    shell.length,
    ATOM_ELECTRON,
    -Math.PI / 2 + 0.3,
  );
  seating.seats.forEach((seat, i) => electrons.push(electronAt(seat, shell[i]!, "surface", you)));
  if (seating.extra) electrons.push(electronAt(seating.extra, seating.overflow, "surface", you));
  return {
    center: CENTER,
    ring: RING,
    chair: CHAIR,
    shell: SHELL,
    electrons,
    open: { center: !center, chair: !chair },
  };
}
