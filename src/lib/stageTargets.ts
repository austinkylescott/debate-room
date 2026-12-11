// Where a Host or Co-Host can tap on a Stage's diagram (StageTargets.vue, #88). Pure: the
// diagrams say where their electrons are, in drawing units, and this says what to tap. Every
// target is at least 44px as rendered. Electrons whose targets would collide are one crowd, with
// one target that opens a list of everyone in it, so a tap never lands on the wrong person.
// A crowd never crosses orbits (a notch, a Side's atom, the bowl, the shell).

/** The smallest a target renders, in CSS px (DESIGN.md Layout). */
export const TARGET_SIZE = 44;

export interface TargetPerson {
  personId: string;
  nickname: string;
}

export interface TargetSeat {
  /** The orbit it sits on: a crowd gathers within one. */
  group: string;
  x: number;
  y: number;
  /** The electron's radius, in drawing units. */
  radius: number;
  /** One person, or everyone behind a "+N" electron. */
  people: TargetPerson[];
  /** Surrounded's Center and Chair: only the Floor can be taken back from them. */
  floorOnly?: boolean;
  /** What it goes round (a nucleus, a notch), which its menu would rather not cover. */
  hub?: Point;
}

export interface Point {
  x: number;
  y: number;
}

export interface Target {
  key: string;
  /** Centre and size, in drawing units. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The widest electron inside, in drawing units: the orbit menu's ring clears it. */
  radius: number;
  people: TargetPerson[];
  floorOnly: boolean;
  /** The orbit's own centre; the target's where there is none. */
  hub: Point;
}

/** `scale` is how many CSS px one drawing unit renders at. */
export function stageTargets(seats: readonly TargetSeat[], scale: number): Target[] {
  const size = (seat: TargetSeat) => Math.max(TARGET_SIZE / scale, 2 * seat.radius);
  const crowds: TargetSeat[][] = [];
  for (const seat of seats) {
    const touching = crowds.filter((crowd) =>
      crowd.some(
        (other) =>
          other.group === seat.group &&
          Math.hypot(other.x - seat.x, other.y - seat.y) < (size(other) + size(seat)) / 2 - 1e-6,
      ),
    );
    const [first, ...rest] = touching;
    if (!first) {
      crowds.push([seat]);
      continue;
    }
    // This one joins them up: one crowd from here on.
    for (const crowd of rest) {
      first.push(...crowd);
      crowds.splice(crowds.indexOf(crowd), 1);
    }
    first.push(seat);
  }
  return crowds.map((crowd) => {
    const left = Math.min(...crowd.map((s) => s.x - size(s) / 2));
    const right = Math.max(...crowd.map((s) => s.x + size(s) / 2));
    const top = Math.min(...crowd.map((s) => s.y - size(s) / 2));
    const bottom = Math.max(...crowd.map((s) => s.y + size(s) / 2));
    const people = crowd.flatMap((s) => s.people);
    return {
      key: people[0]!.personId,
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      width: right - left,
      height: bottom - top,
      radius: Math.max(...crowd.map((s) => s.radius)),
      people,
      floorOnly: crowd.every((s) => s.floorOnly),
      hub: crowd[0]!.hub ?? { x: crowd[0]!.x, y: crowd[0]!.y },
    };
  });
}

/** Which side of a target its menu opens on. */
export type Face = "left" | "right" | "bottom";

/**
 * The side to try first for a lone electron is away from what it goes round, and for a crowd
 * away from the drawing's middle, so its card is beside the cluster rather than over it. Then
 * below, then toward the middle: the first that `fits`.
 */
export function menuFace(target: Target, middle: number, fits: (face: Face) => boolean): Face {
  const inward = target.x > middle ? "left" : "right";
  const dx = target.x - target.hub.x;
  const dy = target.y - target.hub.y;
  let outward: Face = inward;
  if (target.people.length > 1) outward = target.x < middle ? "left" : "right";
  else if (dy > Math.abs(dx)) outward = "bottom";
  else if (Math.abs(dx) >= 1) outward = dx < 0 ? "left" : "right";
  const order: Face[] = [outward, "bottom", inward];
  return order.find(fits) ?? inward;
}

const LIST = new Intl.ListFormat("en-GB", { style: "long", type: "conjunction" });

/** A target's accessible name: "Ada, actions", or everyone in a crowd. */
export function actionsName(people: readonly TargetPerson[]): string {
  return `${LIST.format(people.map((p) => p.nickname))}, actions`;
}
