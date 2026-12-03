// The Floor's atom (FloorPanel.vue, DESIGN.md "The Floor"): a small kidney carrying a surface
// face, and on it whoever has the Floor as the nucleus, the speaking timer's arc ringing them
// and the raised-hand queue as numbered electrons on the outer orbit. Drawn at its design
// size in CSS px and never scaled down (a laptop draws it 1.5x), so its text is set in px and
// stays 12px or more.
import { initials } from "../lib/electron";
import { electronMarks, SHAPES, shapeFill, type ShapeFill } from "./shapes";
import { promptFill, type PromptPlace } from "./promptAmoeba";

/** The drawing's box, and the atom's radii, in px. */
export const FLOOR_ATOM = {
  width: 200,
  height: 148,
  /** The face's centre: where the kidney is deepest, so the face sits clear of its edge. */
  cx: 119,
  cy: 77,
  /** The surface face everything sits on (it carries a 2px on-fill edge). */
  face: 60,
  /** The outer orbit the queue rides. */
  queue: 48,
  /** A queued electron. */
  electron: 11,
  /** The timer's arc. */
  timer: 29,
  /** The speaker's electron at the nucleus, and the 3px spark ring around it. */
  nucleus: 16,
  ring: 21.5,
} as const;

/** Every part of the kidney's path stays this far, at least, outside the face's edge. */
export const KIDNEY_RIM = 8;

// The kidney's bounds in its 100-box, so it fills the drawing's box exactly.
const KIDNEY_BOUNDS = { x: -40.36, y: -35.7, width: 83.74, height: 71.13 };

/** The kidney's path, and the transform that stretches it to fill the drawing's box. */
export const FLOOR_KIDNEY = {
  d: SHAPES.kidney,
  transform: `scale(${(FLOOR_ATOM.width / KIDNEY_BOUNDS.width).toFixed(4)} ${(
    FLOOR_ATOM.height / KIDNEY_BOUNDS.height
  ).toFixed(4)}) translate(${-KIDNEY_BOUNDS.x} ${-KIDNEY_BOUNDS.y})`,
};

/**
 * The queue's slots, clockwise from the upper left: four seats at most (the last a "+N" past
 * that), each with its hand diamond in a slot of its own, half a step on along the orbit. The
 * eight slots spread over the whole orbit, every diamond clear of every disc, and each seat's
 * you star (upper right, as on every electron) clear of the diamonds and the timer's arc.
 */
const QUEUE_START = -165;
const QUEUE_STEP = 80;
export const QUEUE_SEATS = 4;
/** The hand diamond's half-diagonals at a 12px number. */
export const QUEUE_HAND = { rx: 8, ry: 10 };
/** The you star on a queued electron: upper right, on its rim, clear of its initials. */
export const QUEUE_YOU = { size: 16, ...electronMarks(FLOOR_ATOM.electron).you };
/** The you star on the nucleus, the same way, clear of its 13px initials. */
export const NUCLEUS_YOU = { size: 16, ...electronMarks(FLOOR_ATOM.nucleus, 13 / 12).you };

export interface QueueSeat {
  personId: string;
  x: number;
  y: number;
  /** Initials, or "+N" for everyone past the last seat. */
  label: string;
  /** The place in the queue, from 1, on the sky diamond; null for the "+N". */
  number: number | null;
  /** The diamond's centre, in its own slot next along the orbit (clockwise). */
  hand: { x: number; y: number };
  /** The you star's centre, on the electron's upper-right rim, when it's yours. */
  you: { x: number; y: number } | null;
}

const at = (degrees: number, r: number) => {
  const a = (degrees * Math.PI) / 180;
  return { x: FLOOR_ATOM.cx + Math.cos(a) * r, y: FLOOR_ATOM.cy + Math.sin(a) * r };
};

/** Where each raised hand sits on the outer orbit, in the order hands went up. */
export function queueSeats(
  hands: readonly { personId: string; nickname: string }[],
  youId: string,
): QueueSeat[] {
  const overflow = hands.length > QUEUE_SEATS;
  const seated = overflow ? hands.slice(0, QUEUE_SEATS - 1) : hands;
  const place = (i: number) => {
    const degrees = QUEUE_START + i * QUEUE_STEP;
    const centre = at(degrees, FLOOR_ATOM.queue);
    const hand = at(degrees + QUEUE_STEP / 2, FLOOR_ATOM.queue);
    return { ...centre, hand, out: { x: centre.x + QUEUE_YOU.x, y: centre.y + QUEUE_YOU.y } };
  };
  const seats: QueueSeat[] = seated.map((raised, i) => {
    const { x, y, hand, out } = place(i);
    return {
      personId: raised.personId,
      x,
      y,
      label: initials(raised.nickname),
      number: i + 1,
      hand,
      you: raised.personId === youId ? out : null,
    };
  });
  if (overflow) {
    const { x, y, hand } = place(QUEUE_SEATS - 1);
    const rest = hands.length - seated.length;
    seats.push({ personId: "rest", x, y, label: `+${rest}`, number: null, hand, you: null });
  }
  return seats;
}

/**
 * The kidney's fill (the Varying Fill Rule): it sits right under the Prompt's amoeba, so it is
 * never the amoeba's fill (or anything the amoeba steps around), never pink (the amoeba may be
 * the screen's one pink) and never sky (the raised-hand diamonds are sky). Outside a Round,
 * with no Prompt, it is the Floor's familiar teal.
 */
export function floorFill(
  place: PromptPlace | null,
  { avoid = [] }: { avoid?: readonly ShapeFill[] } = {},
): ShapeFill {
  if (!place) return "teal";
  const amoeba = promptFill(place, { avoid });
  return shapeFill(place.promptNumber, { pinkOnScreen: true, avoid: [...avoid, amoeba, "sky"] });
}
