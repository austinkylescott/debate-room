// The Spectrum after the reveal, drawn as an orbit (docs/design/components/AtomicStage.md,
// HANDOFF.md "Spectrum Stage spec (revealed)"). Pure geometry for SpectrumOrbit.vue, in
// the 358×284 box the design draws it in: five notches on an arc, and each notch's
// people as electrons on a small orbit around it.
import { SPECTRUM_NOTCHES } from "../room/spectrum";

export const VIEW = { width: 358, height: 284 } as const;
export const CENTER = { x: 179, y: 230 } as const;
export const ARC_RADIUS = 136;
export const ELECTRON_RADIUS = 14;
/** Where the hairline atom sits, just above the arc's centre. */
export const NUCLEUS = { x: 179, y: 208, size: 46 } as const;

const NOTCH_DEGREES = [180, 135, 90, 45, 0];
/** How far apart two rings of the same orbit sit: two electrons and their ink outlines, and a hair. */
const RING_GAP = 32;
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
const MIN_GAP = ELECTRON_REACH * 2 + 2;
/** Name pills sit this far outside their electron's orbit. */
const PILL_OFFSET = 27;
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
}

export interface OrbitLayout {
  center: Point;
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

/**
 * Where each of a notch's `count` people sits. Your open orbit fans them over 170°
 * facing outward, when they fit without touching; otherwise, and on every other
 * orbit, they go evenly all the way round, starting outward. Past six people a
 * second ring fans out over the outward side (keeping clear of the label), and when
 * that's full its last seat is a "+N" electron standing in for everyone else.
 */
export function layoutOrbit(index: number, count: number, open: boolean): OrbitLayout {
  const center = notchPoint(index);
  const out = outward(index);
  const first = ringRadius(count);
  const fits = count > 1 && (OPEN_SPREAD * first) / (count - 1) >= MIN_GAP;
  const fanned = open && count > 1 && count <= FIRST_RING && fits;

  const inner = Math.min(count, FIRST_RING);
  const rest = Math.max(count - FIRST_RING, 0);
  const outerCount = rest > SECOND_RING ? SECOND_RING - 1 : rest;
  const overflow = rest - outerCount;
  const outerSlots = outerCount + (overflow > 0 ? 1 : 0);
  const rings = outerSlots > 0 ? [first, first + RING_GAP] : [first];

  const seats: Seat[] = [];
  const place = (n: number, radius: number, ring: 0 | 1, start: number, step: number) => {
    for (let j = 0; j < n; j++) {
      const angle = start + j * step;
      seats.push({
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
        angle,
        ring,
      });
    }
  };
  if (fanned) {
    place(inner, first, 0, out - OPEN_SPREAD / 2, OPEN_SPREAD / (inner - 1));
  } else {
    // An even ring would put one electron straight inward, onto the notch's label: turn it half a step.
    const step = (2 * Math.PI) / Math.max(inner, 1);
    place(inner, first, 0, inner % 2 === 0 ? out + step / 2 : out, step);
  }
  if (outerSlots === 1) {
    place(1, first + RING_GAP, 1, out, 0);
  } else if (outerSlots > 1) {
    place(
      outerSlots,
      first + RING_GAP,
      1,
      out - SECOND_SPREAD / 2,
      SECOND_SPREAD / (outerSlots - 1),
    );
  }
  const extra = overflow > 0 ? seats.pop()! : null;
  const span = SECOND_SPREAD / 2 + OUTER_ARC_PAD;
  const outerArc = outerSlots > 0 ? { from: out - span, to: out + span } : null;
  return { center, rings, seats, overflow, extra, fanned, outerArc };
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
  const radius = layout.rings[0] + PILL_OFFSET;
  const pills = layout.seats.map((seat, i) => {
    const width = pillWidth(names[i]);
    const x = layout.center.x + Math.cos(seat.angle) * radius;
    const y = layout.center.y + Math.sin(seat.angle) * radius;
    return {
      width,
      x: clamp(x, width / 2, VIEW.width - width / 2),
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

/** How far a label keeps from any electron, past its ink outline. */
const LABEL_GAP = 5;

/** Whether a ring or electron of this orbit runs into a label box (rings with a 2px margin). */
function crowds(layout: OrbitLayout, box: Box): boolean {
  const near = (p: Point, reach: number) => {
    const x = Math.min(Math.max(p.x, box.left), box.right);
    const y = Math.min(Math.max(p.y, box.top), box.bottom);
    return Math.hypot(p.x - x, p.y - y) <= reach;
  };
  // Nothing of this orbit reaches a box further off than its outer ring and an electron.
  const outer = layout.rings.at(-1)! + ELECTRON_REACH + LABEL_GAP;
  if (!near(layout.center, outer)) return false;
  const seats = layout.extra ? [...layout.seats, layout.extra] : layout.seats;
  if (seats.some((seat) => near(seat, ELECTRON_REACH + LABEL_GAP))) return true;
  // The box's corners: a ring misses it if it passes wholly inside or wholly outside them all.
  const { x, y } = layout.center;
  const far = Math.max(
    ...[box.left - 2, box.right + 2].flatMap((cx) =>
      [box.top - 2, box.bottom + 2].map((cy) => Math.hypot(cx - x, cy - y)),
    ),
  );
  return layout.rings.some((radius, r) => {
    if (!near(layout.center, radius + 2) || radius > far) return false;
    const arc = r === 1 && layout.outerArc ? layout.outerArc : { from: 0, to: 2 * Math.PI };
    for (let a = arc.from; a <= arc.to; a += Math.PI / 180) {
      const p = {
        x: layout.center.x + Math.cos(a) * radius,
        y: layout.center.y + Math.sin(a) * radius,
      };
      const inside =
        p.x >= box.left - 2 && p.x <= box.right + 2 && p.y >= box.top - 2 && p.y <= box.bottom + 2;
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
  others: { layouts: OrbitLayout[]; taken: Box[]; nucleus: boolean; unit: number },
): LabelPlace | null {
  const home = labelPoint(index);
  const count = layout.seats.length + layout.overflow;
  const notch = notchPoint(index);
  const inward = Math.atan2(CENTER.y - notch.y, CENTER.x - notch.x);
  const clear = (box: Box) =>
    !crowds(layout, box) &&
    others.layouts.every((other) => !crowds(other, box)) &&
    others.taken.every((taken) => !overlaps(taken, box)) &&
    !(others.nucleus && onNucleus(box)) &&
    inArc(box);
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
  return null;
}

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
}

/**
 * Every notch's label, given the five orbits: each clear of every orbit's rings and
 * electrons, of the labels placed before it and of the hairline atom, which steps aside
 * (`nucleus: false`) only when a crowd leaves the labels no other room.
 */
export function labelPoints(layouts: OrbitLayout[], unit = 1): OrbitLabels {
  const place = (nucleus: boolean) => {
    const places: (LabelPlace | null)[] = [];
    const taken: Box[] = [];
    for (const index of LABEL_ORDER) {
      const layout = layouts[index];
      const others = layouts.filter((_, i) => i !== index);
      const at = placeLabel(index, layout, { layouts: others, taken, nucleus, unit });
      places[index] = at;
      if (at) {
        taken.push(labelBox(index, layout.seats.length + layout.overflow, at, at.stacked, unit));
      }
    }
    return places;
  };
  const withNucleus = place(true);
  if (withNucleus.every((p) => p !== null)) return { places: withNucleus, nucleus: true };
  const without = place(false);
  return { places: without.map((p, i) => p ?? labelPoint(i)), nucleus: false };
}

function overlaps(a: Box, b: Box): boolean {
  const gap = 2;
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
function onNucleus(box: Box): boolean {
  const reach = NUCLEUS.size / 2 + 0.5;
  const x = Math.min(Math.max(NUCLEUS.x, box.left), box.right);
  const y = Math.min(Math.max(NUCLEUS.y, box.top), box.bottom);
  return Math.hypot(NUCLEUS.x - x, NUCLEUS.y - y) <= reach;
}

/** Whether a label box stays inside the arc and above its baseline. */
function inArc(box: Box): boolean {
  const corners = [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.left, y: box.bottom },
    { x: box.right, y: box.bottom },
  ];
  return corners.every(
    (c) => Math.hypot(c.x - CENTER.x, c.y - CENTER.y) < ARC_RADIUS - 4 && c.y < CENTER.y + 16,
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
