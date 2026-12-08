// The Spectrum after the reveal, drawn as an orbit (docs/design/components/AtomicStage.md,
// HANDOFF.md "Spectrum Stage spec (revealed)"). Pure geometry for SpectrumOrbit.vue, in
// the 358×284 box the design draws it in: five notches on an arc, and each notch's
// people as electrons on a small orbit around it.
import { SPECTRUM_NOTCHES } from "../room/spectrum";

export const VIEW = { width: 358, height: 284 } as const;
/**
 * Room either side of the drawing's 358 for a crowd at a Strongly notch, whose first ring
 * reaches past the arc's end. The drawing is the arc's box with this much more each side.
 */
export const VIEW_PAD = 18;
/** The drawing's whole box (x starts at -VIEW_PAD), where every electron of every spread sits. */
export const BOX = { x: -VIEW_PAD, width: VIEW.width + 2 * VIEW_PAD, height: VIEW.height } as const;
export const CENTER = { x: 179, y: 230 } as const;
export const ARC_RADIUS = 136;
export const ELECTRON_RADIUS = 14;
/** Where the hairline atom sits, just above the arc's centre. */
export const NUCLEUS = { x: 179, y: 208, size: 46 } as const;

const NOTCH_DEGREES = [180, 135, 90, 45, 0];
/** How far apart two rings of the same orbit sit, at least: two electrons and their ink outlines, and a hair. */
const RING_GAP = 32;
/**
 * The first ring's radius, at least, when a second ring sits outside it: its electrons' marks
 * then face in, toward the notch, and this keeps them clear of the notch's glyph.
 */
const INNER_OF_TWO = 40;
/** Electrons per ring: the spec adds a second ring past six people. */
const FIRST_RING = 6;
const SECOND_RING = 8;
/** The second ring fans over the outward side only, clear of the notch's label inside the arc. */
const SECOND_SPREAD = (240 * Math.PI) / 180;
/** The second ring's dashes run this far past its outermost seats, so they read as one orbit. */
const OUTER_ARC_PAD = (12 * Math.PI) / 180;
/** Your open orbit fans out over this arc when its people fit on it. */
const OPEN_SPREAD = (170 * Math.PI) / 180;
/** Electrons are drawn with a 2px ink outline, half of it outside their radius. */
export const ELECTRON_REACH = ELECTRON_RADIUS + 1;
/** Seats keep this far apart, past their electrons' reach. */
const SEAT_GAP = 2;
/** From this many people a ring leaves the arc clear; fewer sit on it, the notch between them. */
const CLEARS_ARC_FROM = 5;
/** The most a first ring grows past its natural radius to clear the arc. */
const ARC_GROW_MAX = 40;
/** The ink ring on someone the Host might call on: this far outside their electron, or outside their Floor ring. */
export const CALLED_GAP = 6;
export const CALLED_SPEAKING_GAP = 10;
/** Thicker than the electron's 2px outline, with a clear gap between them, so it reads as a ring of its own. */
export const CALLED_STROKE = 3;
/** The spark ring on whoever has the Floor: this far outside the electron, 3px thick. */
export const SPEAKING_GAP = 5;
export const SPEAKING_STROKE = 3;

/**
 * How far an electron's drawing reaches from its centre: its outline, the spark ring while it
 * has the Floor, or the ink ring round someone called (outside the spark ring when both).
 */
export function electronReach(called: boolean, speaking: boolean): number {
  const spark = speaking ? ELECTRON_RADIUS + SPEAKING_GAP + SPEAKING_STROKE / 2 : 0;
  const ring = called
    ? ELECTRON_RADIUS + (speaking ? CALLED_SPEAKING_GAP : CALLED_GAP) + CALLED_STROKE / 2
    : 0;
  return Math.max(ELECTRON_REACH, spark, ring);
}

/**
 * An electron's marks (the you star, a hand, a Mood) face outward on a fanned orbit, so they
 * reach this far past it, where its name pill must not be.
 */
const MARKS_ROOM = 10;
/** A name pill keeps this far clear of its electron's reach and its marks. */
const PILL_GAP = 4;
const PILL_HEIGHT = 20;
/** The widest a pill gets before its name is cut with an ellipsis. */
export const PILL_MAX_WIDTH = 96;

const characters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (text: string) => [...characters.segment(text)].map((part) => part.segment);

export interface Point {
  x: number;
  y: number;
}

/** The notch on the arc, from 0 (Strongly Disagree, on the left) to 4 (Strongly Agree). */
export function notchPoint(index: number, radius = ARC_RADIUS): Point {
  const angle = (NOTCH_DEGREES[index] * Math.PI) / 180;
  return { x: CENTER.x + Math.cos(angle) * radius, y: CENTER.y - Math.sin(angle) * radius };
}

/** The direction pointing away from the arc's centre at a notch, in SVG angles (y down). */
function outward(index: number): number {
  const p = notchPoint(index);
  return Math.atan2(p.y - CENTER.y, p.x - CENTER.x);
}

/** The first ring's radius: 22px for one person, 26px for two or three, 34px for four or more. */
export function ringRadius(count: number): number {
  return count > 3 ? 34 : count > 1 ? 26 : 22;
}

export interface Seat extends Point {
  angle: number;
  ring: 0 | 1;
  /** How far this electron's drawing reaches from its seat (electronReach). */
  reach: number;
}

export interface OrbitLayout {
  center: Point;
  /** How far the orbit's widest electron reaches from its seat. */
  reach: number;
  /** The dashed rings to draw, innermost first. */
  rings: number[];
  /** One seat per person shown, in the order given. */
  seats: Seat[];
  /** People the second ring has no seat for, shown as one "+N" electron. */
  overflow: number;
  /** Where the "+N" electron sits, when there is one. */
  extra: Seat | null;
  /** Whether the people fan out on one side (your open orbit), rather than all the way round. */
  fanned: boolean;
  /**
   * The second ring, when there is one, drawn only over the outward side its people sit on
   * (angles in radians, from < to), so it never runs under the notch's label inside the arc.
   */
  outerArc: { from: number; to: number } | null;
}

/** An electron's drawing keeps this far clear of the arc's stroke, so the arc always shows between them. */
const ARC_CLEAR = 3;

/** How far a point is from the arc's line (the arc is a circle about CENTER). */
function arcDistance(p: Point): number {
  return Math.abs(Math.hypot(p.x - CENTER.x, p.y - CENTER.y) - ARC_RADIUS);
}

/** How far apart neighbouring electrons of these reaches must sit (round the ring, when `circular`). */
function pairGap(reaches: readonly number[], circular: boolean): number {
  const n = reaches.length;
  let gap = 0;
  for (let i = 0; i + 1 < n; i++) gap = Math.max(gap, reaches[i] + reaches[i + 1] + SEAT_GAP);
  if (circular && n > 2) gap = Math.max(gap, reaches[n - 1] + reaches[0] + SEAT_GAP);
  return gap;
}

/**
 * Which person takes each slot of a ring. A few widely ringed electrons (called on, or with
 * the Floor) go into every other slot first, so they sit beside plain ones and never widen the
 * whole ring for their neighbours' sake. With nobody ringed it's just the order given.
 */
function slotOrder(reaches: readonly number[]): number[] {
  const n = reaches.length;
  const people = reaches.map((_, i) => i);
  if (reaches.every((r) => r === reaches[0])) return people;
  const widest = [...people].sort((a, b) => reaches[b] - reaches[a] || a - b);
  const slots = [
    ...Array.from({ length: Math.ceil(n / 2) }, (_, k) => 2 * k),
    ...Array.from({ length: Math.floor(n / 2) }, (_, k) => 2 * k + 1),
  ];
  const bySlot: number[] = Array(n);
  widest.forEach((person, k) => (bySlot[slots[k]] = person));
  return bySlot;
}

/**
 * The angles (radians) of a ring's slots about a notch, all the way round but for the two
 * bands where the ring crosses the arc: those are left empty, so the arc and the notch always
 * show, and the slots share what's left evenly (round the compressed circle with the bands
 * taken out), starting straight out, or half a step round when even. `clearance` is the least
 * gap between a slot's drawing (its reach) and the arc, and `chord` how far apart neighbouring
 * slots are, at least. `reaches` are the slots' reaches, in slot order.
 */
function ringSeats(center: Point, out: number, reaches: readonly number[], radius: number) {
  const seats = reaches.length;
  // Where the ring crosses the arc, each side of straight out.
  const cross = Math.PI / 2 + Math.asin(Math.min(radius / (2 * ARC_RADIUS), 1));
  const half = Math.asin(Math.min((Math.max(...reaches) + ARC_CLEAR + 1) / radius, 1));
  const run = 2 * Math.PI - 4 * half;
  const step = run / Math.max(seats, 1);
  const offset = seats % 2 === 0 ? step / 2 : 0;
  const angles = reaches.map((_, j) => {
    // Position j along the compressed circle, folded to (-run/2, run/2], then past the band.
    let t = offset + j * step;
    t = t > run / 2 ? t - run : t;
    const angle = Math.abs(t) > cross - half ? t + Math.sign(t) * 2 * half : t;
    return out + angle;
  });
  const clearance = Math.min(
    ...angles.map(
      (a, j) =>
        arcDistance({ x: center.x + Math.cos(a) * radius, y: center.y + Math.sin(a) * radius }) -
        reaches[j],
    ),
  );
  return { angles, clearance, chord: 2 * radius * Math.sin(step / 2) };
}

/**
 * Where each of a notch's `count` people sits. Your open orbit fans them over 170°
 * facing outward, when they fit without touching; otherwise, and on every other
 * orbit, they go evenly all the way round, leaving the arc clear. Past six
 * people a second ring fans out over the outward side (keeping clear of the label), and
 * when that's full its last seat is a "+N" electron standing in for everyone else.
 * `reaches` is how far each person's drawing reaches (electronReach), one for everyone or
 * one per person: rings widen only as far as the electrons ringed for calling on need.
 */
export function layoutOrbit(
  index: number,
  count: number,
  open: boolean,
  reaches: number | readonly number[] = ELECTRON_REACH,
): OrbitLayout {
  const center = notchPoint(index);
  const out = outward(index);
  const reachOf = (i: number) => (typeof reaches === "number" ? reaches : reaches[i]);
  // At a Strongly notch, outward is the drawing's edge, so a crowd has one ring only: past six,
  // its last slot is the "+N" electron standing in for everyone else.
  const ends = index === 0 || index === NOTCH_DEGREES.length - 1;
  const oneRing = ends && count > FIRST_RING;
  const inner = Math.min(count, FIRST_RING);
  const innerPersons = oneRing ? FIRST_RING - 1 : inner;
  const rest = oneRing ? 0 : Math.max(count - FIRST_RING, 0);
  const outerCount = rest > SECOND_RING ? SECOND_RING - 1 : rest;
  const overflow = oneRing ? count - innerPersons : rest - outerCount;
  const outerSlots = outerCount + (overflow > 0 && !oneRing ? 1 : 0);
  /** A slot of the first ring: a person, or the "+N" electron after them. */
  const slotReach = (i: number) => (i >= innerPersons && oneRing ? ELECTRON_REACH : reachOf(i));
  const innerPeople = Array.from({ length: inner }, (_, i) => i);
  const outerPeople = Array.from({ length: outerCount }, (_, i) => FIRST_RING + i);
  const widest = Math.max(
    ELECTRON_REACH,
    ...Array.from({ length: count }, (_, i) => (i < innerPersons || !oneRing ? reachOf(i) : 0)),
  );

  const banded = inner >= CLEARS_ARC_FROM;
  // Who takes which slot of the first ring: the widest spread apart, on a ring all the way round.
  const innerSlots = banded ? slotOrder(innerPeople.map(slotReach)) : innerPeople;
  const innerReaches = innerSlots.map(slotReach);
  const gap = pairGap(innerReaches, true) || widest * 2 + SEAT_GAP;
  const fanGap = pairGap(innerPeople.map(slotReach), false);

  // Wide enough for its electrons to sit round it without touching, and, inside a second ring, for their marks.
  const base = Math.max(
    ringRadius(count),
    inner > 1 ? gap / (2 * Math.sin(Math.PI / inner)) : 0,
    outerSlots > 0 ? INNER_OF_TWO + widest - ELECTRON_REACH : 0,
  );
  const fits = count > 1 && (OPEN_SPREAD * base) / (count - 1) >= fanGap;
  const fanned = open && count > 1 && count <= FIRST_RING && fits;
  // A ring all the way round also clears the arc: wide enough that none of its electrons touches it.
  let first = base;
  let ring = ringSeats(center, out, innerReaches, first);
  if (!fanned && banded) {
    // Grow the ring until its seats clear the arc and keep their spacing round the bands.
    while ((ring.clearance < ARC_CLEAR || ring.chord < gap) && first < base + ARC_GROW_MAX) {
      first += 1;
      ring = ringSeats(center, out, innerReaches, first);
    }
  }

  // The second ring: who sits where along it (the "+N" electron last), and how far apart.
  const outerSlotPeople = outerPeople.length
    ? slotOrder(outerPeople.map(reachOf)).map((k) => outerPeople[k])
    : [];
  const outerReaches = [...outerSlotPeople.map(reachOf), ...(overflow > 0 ? [ELECTRON_REACH] : [])];
  const outerGap = pairGap(outerReaches, false);
  const outerWidest = Math.max(0, ...outerReaches);
  // It fans as far round as its seats stay outside the arc, clear of it, and inside the drawing's box.
  const aim = out;
  const feasible = (radius: number, angle: number) => {
    const p = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
    const off = Math.hypot(p.x - CENTER.x, p.y - CENTER.y) - ARC_RADIUS;
    return (
      off >= outerWidest + ARC_CLEAR &&
      p.y + outerWidest <= VIEW.height &&
      p.x - outerWidest >= BOX.x &&
      p.x + outerWidest <= BOX.x + BOX.width
    );
  };
  const fanAt = (radius: number) => {
    const limit = SECOND_SPREAD / 2;
    const unit = Math.PI / 180;
    let lo = 0;
    let hi = 0;
    while (lo < limit && feasible(radius, aim - lo - unit)) lo += unit;
    while (hi < limit && feasible(radius, aim + hi + unit)) hi += unit;
    return { mid: aim + (hi - lo) / 2, spread: lo + hi };
  };
  let second = first + Math.max(RING_GAP, outerGap);
  let fan = outerSlots > 0 ? fanAt(second) : { mid: aim, spread: 0 };
  const crowded = () =>
    outerSlots > 1 &&
    (fan.spread === 0 || 2 * second * Math.sin(fan.spread / (outerSlots - 1) / 2) < outerGap);
  while (crowded() && second < first + 80) {
    second += 1;
    fan = fanAt(second);
  }
  const outerStep = outerSlots > 1 ? fan.spread / (outerSlots - 1) : 0;
  const rings = outerSlots > 0 ? [first, second] : [first];

  const bySlot = new Map<number, Seat>();
  const seatAt = (person: number, radius: number, ringIndex: 0 | 1, angle: number): Seat => ({
    x: center.x + Math.cos(angle) * radius,
    y: center.y + Math.sin(angle) * radius,
    angle,
    ring: ringIndex,
    reach: slotReach(person),
  });
  if (fanned) {
    const step = OPEN_SPREAD / (inner - 1);
    innerPeople.forEach((p, j) =>
      bySlot.set(p, seatAt(p, first, 0, out - OPEN_SPREAD / 2 + j * step)),
    );
  } else if (banded) {
    // Round the notch but for where the ring crosses the arc, so the arc and the notch show.
    // At a Strongly notch the ring is turned (people keep their order round it) so its widest
    // electrons sit where there's most room (furthest from the drawing's edges).
    const edge = (slot: number, shift: number) => {
      const angle = ring.angles[(slot + shift) % inner];
      const r = slotReach(innerSlots[slot]);
      const x = center.x + Math.cos(angle) * first;
      const y = center.y + Math.sin(angle) * first;
      const side = Math.cos(out) > 0 ? x + r - (BOX.x + BOX.width) : BOX.x - (x - r);
      return Math.max(side, y + r - VIEW.height);
    };
    let shift = 0;
    if (ends) {
      const worst = (k: number) => Math.max(...innerSlots.map((_, slot) => edge(slot, k)));
      for (let k = 1; k < inner; k++) if (worst(k) < worst(shift) - 1e-6) shift = k;
    }
    innerSlots.forEach((person, slot) =>
      bySlot.set(person, seatAt(person, first, 0, ring.angles[(slot + shift) % inner])),
    );
  } else {
    // Two to four sit evenly round, turned so none points inward at the notch's label.
    const step = (2 * Math.PI) / Math.max(inner, 1);
    const start = inner % 2 === 0 ? out + step / 2 : out;
    innerPeople.forEach((p, j) => bySlot.set(p, seatAt(p, first, 0, start + j * step)));
  }
  outerSlotPeople.forEach((person, slot) => {
    const angle = outerSlots === 1 ? fan.mid : fan.mid - fan.spread / 2 + slot * outerStep;
    bySlot.set(person, seatAt(person, second, 1, angle));
  });
  const seats = [...innerPeople.slice(0, innerPersons), ...outerPeople].map((person) =>
    bySlot.get(person)!,
  );
  let extra: Seat | null = null;
  if (oneRing) {
    extra = bySlot.get(innerPersons)!;
  } else if (overflow > 0) {
    const angle =
      outerSlots === 1 ? fan.mid : fan.mid - fan.spread / 2 + (outerSlots - 1) * outerStep;
    extra = { ...seatAt(0, second, 1, angle), reach: ELECTRON_REACH };
  }
  const span = fan.spread / 2 + OUTER_ARC_PAD;
  const outerArc = outerSlots > 0 ? { from: fan.mid - span, to: fan.mid + span } : null;
  return { center, reach: widest, rings, seats, overflow, extra, fanned, outerArc };
}

/** The SVG path of an orbit's ring: the first a full circle, the second only its outward arc. */
export function ringPath(layout: OrbitLayout, ring: number): string {
  const { center } = layout;
  const radius = layout.rings[ring];
  const arc = ring === 1 ? layout.outerArc : null;
  const at = (angle: number) =>
    `${(center.x + Math.cos(angle) * radius).toFixed(2)},${(center.y + Math.sin(angle) * radius).toFixed(2)}`;
  if (!arc) {
    // Two half circles: one arc command can't draw a whole circle.
    return `M${at(0)} A${radius},${radius} 0 1 1 ${at(Math.PI)} A${radius},${radius} 0 1 1 ${at(0)}`;
  }
  const large = arc.to - arc.from > Math.PI ? 1 : 0;
  return `M${at(arc.from)} A${radius},${radius} 0 ${large} 1 ${at(arc.to)}`;
}

/**
 * Which way an electron's marks should face (radians, for electronMarks' `away`): out of
 * the orbit, except on an inner ring with a second ring outside it, where outward is
 * crowded and the free side is in, toward the notch.
 */
export function markAway(layout: OrbitLayout, seat: Seat): number {
  return seat.ring === 0 && layout.rings.length > 1 ? seat.angle + Math.PI : seat.angle;
}

/** The name on a pill in your open orbit: "You", or a first name and last initial. */
export function pillName(name: string, you: boolean): string {
  if (you) return "You";
  const [first, second] = name.trim().split(/\s+/);
  return second ? `${first} ${graphemes(second)[0]}.` : first;
}

export interface Pill extends Point {
  width: number;
}

/** A generous guess at a pill's width: Jost 600 at 12px, plus its padding and border. */
function pillWidth(text: string): number {
  return Math.min(graphemes(text).length * 7.5 + 22, PILL_MAX_WIDTH);
}

/**
 * Name pills for a fanned (open) orbit, placed radially outside each electron and
 * kept inside the box. Null when they'd overlap each other: the names go in a list instead.
 */
export function placePills(layout: OrbitLayout, names: string[]): Pill[] | null {
  if (!layout.fanned && layout.seats.length > 1) return null;
  const pills = layout.seats.map((seat, i) => {
    const width = pillWidth(names[i]);
    const [cos, sin] = [Math.cos(seat.angle), Math.sin(seat.angle)];
    // Straight out from its electron, far enough that the pill's nearest edge clears it.
    const away =
      seat.reach +
      MARKS_ROOM +
      PILL_GAP +
      Math.max(Math.abs(cos) * (width / 2), Math.abs(sin) * (PILL_HEIGHT / 2));
    const x = seat.x + cos * away;
    const y = seat.y + sin * away;
    return {
      width,
      x: clamp(x, BOX.x + width / 2, BOX.x + BOX.width - width / 2),
      y: clamp(y, PILL_HEIGHT / 2, VIEW.height - PILL_HEIGHT / 2),
    };
  });
  for (let i = 0; i < pills.length; i++) {
    for (let j = i + 1; j < pills.length; j++) {
      const a = pills[i];
      const b = pills[j];
      const apartX = Math.abs(a.x - b.x) >= (a.width + b.width) / 2 + 2;
      const apartY = Math.abs(a.y - b.y) >= PILL_HEIGHT + 2;
      if (!apartX && !apartY) return null;
    }
  }
  return pills;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Label text at its design size, in CSS px: Jost 600 at 12px, its lines 1.15em apart, and the
 * count in Righteous at 15px, a little generous. Drawn smaller than its box, it grows by the
 * diagram's text unit (design/diagramText.ts). */
const LABEL_CHAR = 6.4;
const LABEL_LINE = 13.8;
const LABEL_ASCENT = 11;
const COUNT_CHAR = 10;

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Where a notch's label goes, and whether its count drops to a line of its own under it. */
export interface LabelPlace extends Point {
  stacked: boolean;
}

/**
 * Whether a notch's count starts on a line of its own under its label: at the two Strongly
 * notches, where an orbit on one side and the hairline atom on the other leave no room for
 * "Disagree 12" on one line. Elsewhere a count drops only when a crowd leaves no room.
 */
function stacksFirst(index: number): boolean {
  return index === 0 || index === SPECTRUM_NOTCHES.length - 1;
}

/**
 * A generous guess at the box a notch's label covers, anchored (centred, first baseline) at
 * `at`: one line per word, and the count after the last, or on a line of its own when stacked.
 * `unit` is the diagram's text unit: drawing units per CSS px of text (1 at full width).
 */
export function labelBox(index: number, count: number, at: Point, stacked: boolean, unit = 1): Box {
  const words = SPECTRUM_NOTCHES[index].label.split(" ");
  const countWidth = String(count).length * COUNT_CHAR;
  const widths = words.map((word, w) => {
    const text = word.length * LABEL_CHAR;
    return w === words.length - 1 && !stacked ? text + 4 + countWidth : text;
  });
  const width = Math.max(...widths, countWidth) * unit;
  const top = at.y - LABEL_ASCENT * unit;
  return {
    left: at.x - width / 2,
    right: at.x + width / 2,
    top,
    bottom: top + (words.length + (stacked ? 1 : 0)) * LABEL_LINE * unit,
  };
}

/**
 * The air a label box keeps all round it: from any electron's reach (`air`, so "Agree 6" never
 * touches a neighbour), and from the lighter marks, the dashed rings, other labels and the
 * hairline atom (`ring`, `tidy`). The roomy margins come first; a crowd that leaves the labels
 * no room at them gets the tight ones.
 */
interface Margins {
  air: number;
  ring: number;
  tidy: number;
  /** Past stepping in from home, try everywhere inside the arc (the last resort: slower). */
  scan?: boolean;
}
const ROOMY: Margins = { air: 9, ring: 3, tidy: 4 };
const TIGHT: Margins = { air: 5, ring: 2, tidy: 2 };
const TIGHTEST: Margins = { air: 2, ring: 1, tidy: 1, scan: true };

/** Whether a ring or electron of this orbit runs into a label box, with its margins. */
function crowds(layout: OrbitLayout, box: Box, margins: Margins): boolean {
  const near = (p: Point, reach: number) => {
    const x = Math.min(Math.max(p.x, box.left), box.right);
    const y = Math.min(Math.max(p.y, box.top), box.bottom);
    return Math.hypot(p.x - x, p.y - y) <= reach;
  };
  // Nothing of this orbit reaches a box further off than its outer ring and an electron.
  const outer = layout.rings.at(-1)! + layout.reach + margins.air;
  if (!near(layout.center, outer)) return false;
  const seats = layout.extra ? [...layout.seats, layout.extra] : layout.seats;
  if (seats.some((seat) => near(seat, seat.reach + margins.air))) return true;
  // The box's corners: a ring misses it if it passes wholly inside or wholly outside them all.
  const { x, y } = layout.center;
  const far = Math.max(
    ...[box.left - margins.ring, box.right + margins.ring].flatMap((cx) =>
      [box.top - margins.ring, box.bottom + margins.ring].map((cy) => Math.hypot(cx - x, cy - y)),
    ),
  );
  return layout.rings.some((radius, r) => {
    if (!near(layout.center, radius + margins.ring) || radius > far) return false;
    const arc = r === 1 && layout.outerArc ? layout.outerArc : { from: 0, to: 2 * Math.PI };
    for (let a = arc.from; a <= arc.to; a += Math.PI / 180) {
      const p = {
        x: layout.center.x + Math.cos(a) * radius,
        y: layout.center.y + Math.sin(a) * radius,
      };
      const inside =
        p.x >= box.left - margins.ring &&
        p.x <= box.right + margins.ring &&
        p.y >= box.top - margins.ring &&
        p.y <= box.bottom + margins.ring;
      if (inside) return true;
    }
    return false;
  });
}

/** The furthest a crowded label steps in from where the design places it. */
const LABEL_STEP_MAX = 80;

/**
 * Where the design places a notch's label, inside the arc, before any crowd moves it
 * (labelPoints steps it clear, so a crowd never runs its rings through "Neutral 15").
 */
export function labelPoint(index: number): LabelPlace {
  const ends = index === 0 || index === 4;
  const inset = index === 2 ? 64 : ends ? 78 : 58;
  const p = notchPoint(index, ARC_RADIUS - inset);
  return { x: p.x, y: p.y + (ends ? -8 : 0), stacked: stacksFirst(index) };
}

/**
 * A notch's label, stepped from home until it's clear of its own orbit, the other orbits, the
 * labels already placed and (while it's drawn) the hairline atom; null when nowhere is.
 */
function placeLabel(
  index: number,
  layout: OrbitLayout,
  others: {
    layouts: OrbitLayout[];
    taken: Box[];
    nucleus: boolean;
    unit: number;
    margins: Margins;
  },
): LabelPlace | null {
  const home = labelPoint(index);
  const count = layout.seats.length + layout.overflow;
  const notch = notchPoint(index);
  const inward = Math.atan2(CENTER.y - notch.y, CENTER.x - notch.x);
  const clear = (box: Box) =>
    !crowds(layout, box, others.margins) &&
    others.layouts.every((other) => !crowds(other, box, others.margins)) &&
    others.taken.every((taken) => !overlaps(taken, box, others.margins.tidy)) &&
    !(others.nucleus && onNucleus(box, others.margins.tidy)) &&
    inArc(box, others.margins.scan ? BELOW_BASELINE_LAST : 16);
  // On one line first (except at the Strongly notches), then with the count dropped under it.
  for (const stacked of home.stacked ? [true] : [false, true]) {
    for (let step = 0; step <= LABEL_STEP_MAX; step += 2) {
      for (const turn of LABEL_TURNS) {
        const angle = inward + turn;
        const at = { x: home.x + Math.cos(angle) * step, y: home.y + Math.sin(angle) * step };
        if (clear(labelBox(index, count, at, stacked, others.unit))) return { ...at, stacked };
        if (step === 0) break;
      }
    }
  }
  if (!others.margins.scan) return null;
  // Last resort: anywhere inside the arc, nearest to home first.
  const spots: Point[] = [];
  for (let x = CENTER.x - ARC_RADIUS; x <= CENTER.x + ARC_RADIUS; x += SCAN_STEP) {
    for (let y = CENTER.y - ARC_RADIUS; y <= CENTER.y + BELOW_BASELINE_LAST; y += SCAN_STEP)
      spots.push({ x, y });
  }
  const far = (p: Point) => Math.hypot(p.x - home.x, p.y - home.y);
  spots.sort((a, b) => far(a) - far(b));
  // (The Strongly labels, which stack their count, may then run on one line.)
  for (const stacked of home.stacked ? [true, false] : [false, true]) {
    for (const at of spots) {
      if (clear(labelBox(index, count, at, stacked, others.unit))) return { ...at, stacked };
    }
  }
  return null;
}

/** The last resort lets a label drop this far under the arc's baseline, where nothing else is drawn. */
const BELOW_BASELINE_LAST = 50;

/** Spacing of the places a label tries when nothing near home is clear. */
const SCAN_STEP = 5;

/** Labels are placed in this order: the middle and the ends hold still; the sides step round them. */
const LABEL_ORDER = [2, 0, 4, 1, 3];

export interface OrbitLabels {
  /** Each notch's label, in notch order. */
  places: LabelPlace[];
  /**
   * Whether the hairline atom at the arc's centre is drawn: it's decoration, so it gives way
   * when a crowd's labels need its room.
   */
  nucleus: boolean;
  /** Whether every label found a place clear of the crowds (false: some sit at home, over a crowd). */
  placed: boolean;
}

/**
 * Every notch's label, given the five orbits: each clear of every orbit's rings and
 * electrons, of the labels placed before it and of the hairline atom, with roomy margins.
 * When a crowd leaves the labels no room, the margins tighten first, and then the hairline atom
 * steps aside (`nucleus: false`).
 */
export function labelPoints(layouts: OrbitLayout[], unit = 1): OrbitLabels {
  const place = (nucleus: boolean, margins: Margins) => {
    const places: (LabelPlace | null)[] = [];
    const taken: Box[] = [];
    for (const index of LABEL_ORDER) {
      const layout = layouts[index];
      const others = layouts.filter((_, i) => i !== index);
      const at = placeLabel(index, layout, { layouts: others, taken, nucleus, unit, margins });
      places[index] = at;
      if (at) {
        taken.push(labelBox(index, layout.seats.length + layout.overflow, at, at.stacked, unit));
      }
    }
    return places;
  };
  // The atom is kept in preference to the roomiest margins, which tighten before it goes.
  for (const nucleus of [true, false]) {
    for (const margins of nucleus ? [ROOMY, TIGHT] : [ROOMY, TIGHT, TIGHTEST]) {
      const places = place(nucleus, margins);
      if (places.every((p) => p !== null)) return { places, nucleus, placed: true };
    }
  }
  const last = place(false, TIGHTEST);
  return { places: last.map((p, i) => p ?? labelPoint(i)), nucleus: false, placed: false };
}

function overlaps(a: Box, b: Box, gap: number): boolean {
  return (
    a.left < b.right + gap &&
    b.left < a.right + gap &&
    a.top < b.bottom + gap &&
    b.top < a.bottom + gap
  );
}

/** Ways a crowded label may step: straight in first, then turned a little either side. */
const LABEL_TURNS = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2].map((t) => t * (Math.PI / 2));

/** Whether a label box runs into the hairline atom at the arc's centre. */
function onNucleus(box: Box, gap: number): boolean {
  const reach = NUCLEUS.size / 2 + gap;
  const x = Math.min(Math.max(NUCLEUS.x, box.left), box.right);
  const y = Math.min(Math.max(NUCLEUS.y, box.top), box.bottom);
  return Math.hypot(NUCLEUS.x - x, NUCLEUS.y - y) <= reach;
}

/** Whether a label box stays inside the arc and above its baseline. */
function inArc(box: Box, below = 16): boolean {
  const corners = [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.left, y: box.bottom },
    { x: box.right, y: box.bottom },
  ];
  return corners.every(
    (c) => Math.hypot(c.x - CENTER.x, c.y - CENTER.y) < ARC_RADIUS - 4 && c.y < CENTER.y + below,
  );
}

/** "4 people", "1 person", "nobody". */
function people(count: number): string {
  return count === 0 ? "nobody" : count === 1 ? "1 person" : `${count} people`;
}

/** The orbit's accessible name: every count, and which notch is yours. */
export function orbitSummary(counts: number[], yours: number | null): string {
  const parts = SPECTRUM_NOTCHES.map(
    (notch, i) => `${counts[i]} ${notch.label}${i === yours ? " including you" : ""}`,
  );
  return `Spectrum: ${parts.join(", ")}`;
}

/** One orbit's button: "Agree, 4 people: Priya, You, Kiki, Marcus Okonkwo-Hale". */
export function orbitLabel(index: number, names: string[]): string {
  const head = `${SPECTRUM_NOTCHES[index].label}, ${people(names.length)}`;
  return names.length ? `${head}: ${names.join(", ")}` : head;
}
