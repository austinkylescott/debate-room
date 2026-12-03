// Debate Room · Atomic shape vocabulary (DESIGN.md "Shapes"). The SHAPES paths and the
// helpers down to breatheValues are ported from the archived design handoff
// (docs/design/shapes.ts); the fill rule, glyphs and electron marks below them grew here.
// Every path is drawn in a 100×100 box centred on 0,0: scale with transform="translate(x y) rotate(r) scale(s/100)".
// A shape's job is fixed and its fill varies (shapeFill): mustard, teal, avocado, pink or sky,
// and the spark (primary) only when it means your move; spines, balls and hairlines use var(--ink).

export const SHAPES = {
  boomerang:
    "M-50,-22 C-47,-32 -37,-32 -31,-25 C-19,-11 -9,-2 2,-1 C14,-2 26,-14 38,-32 C43,-40 53,-38 51,-28 C45,-6 24,26 2,28 C-20,28 -42,2 -50,-22Z",
  kidney:
    "M-40,-6 C-44,-30 -14,-40 8,-34 C34,-28 48,-6 42,14 C36,34 10,40 -6,32 C-14,28 -12,16 -22,16 C-34,16 -38,8 -40,-6Z",
  amoeba:
    "M-44,-6 C-48,-34 -10,-46 18,-40 C44,-34 52,-8 40,12 C30,28 34,40 16,44 C-4,48 -10,30 -26,30 C-42,30 -42,12 -44,-6Z",
  leaf: "M0,-48 C26,-26 30,18 0,48 C-30,18 -26,-26 0,-48Z",
  teardrop: "M0,-46 C10,-18 24,0 24,16 A24,24 0 0 1 -24,16 C-24,0 -10,-18 0,-46Z",
  diamond: "M0,-48 L20,0 L0,48 L-20,0Z",
  sparkle: "M0,-50 C4,-8 8,-4 50,0 C8,4 4,8 0,50 C-4,8 -8,4 -50,0 C-8,-4 -4,-8 0,-50Z",
  bowl: "M-48,-12 A48,48 0 0 0 48,-12Z",
  arrow: "M-48,-5 L20,-5 L20,-18 L48,0 L20,18 L20,5 L-48,5Z",
} as const;

export type ShapeName = keyof typeof SHAPES;

/** A compass star's point lengths in the 100-box: the long N/E/S/W points, the diagonals, the valleys. */
export interface CompassRadii {
  long: number;
  diagonal: number;
  valley: number;
}
/** The notch's star, as the design handoff draws it. */
export const COMPASS_NOTCH: CompassRadii = { long: 50, diagonal: 24, valley: 9 };
/** The you star, drawn small: fatter diagonals and valleys, so all eight points survive at 16px. */
export const COMPASS_SMALL: CompassRadii = { long: 50, diagonal: 30, valley: 13 };

/** 8-point compass star (long points at N/E/S/W). Returns an SVG points string in the 100-box. */
export function compassPoints(radii: CompassRadii = COMPASS_NOTCH): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8 - Math.PI / 2;
    const r = i % 4 === 0 ? radii.long : i % 2 === 0 ? radii.diagonal : radii.valley;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Ball-tipped starburst: spokes from the centre, alternating long and short, each ending in a ball. */
export function starburst(n = 8): { x: number; y: number; r: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n;
    const len = i % 2 ? 36 : 50;
    return { x: Math.cos(a) * len, y: Math.sin(a) * len, r: 4.5 };
  });
}

/** Breathing morph: nudges every coordinate of a path by up to `amp`, keeping the same commands so SMIL can interpolate. */
export function wobble(d: string, amp: number, seed: number): string {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (m) => {
    i++;
    return (+m + Math.sin(seed * 12.9898 + i * 78.233) * amp).toFixed(1);
  });
}

/** The <animate> values for a breathing container (amoeba ≈ 3.5, kidney ≈ 3.5; 10–12s). Skip entirely under prefers-reduced-motion. */
export function breatheValues(d: string, amp = 3.5): string {
  return [d, wobble(d, amp, 1), wobble(d, amp, 2), d].join(";");
}

// ---------------------------------------------------------------------------
// The fill rule (DESIGN.md "Shapes"): a shape's job is fixed, its fill varies.

/** The fills a shape takes in turn: per Prompt, Round or surface. */
export const SHAPE_FILLS = ["mustard", "teal", "avocado", "pink", "sky"] as const;
/** A shape's fill: one of the five, or the spark when the shape means your move. */
export type ShapeFill = (typeof SHAPE_FILLS)[number] | "primary";

/** The token for any text on a fill (Fill-Only Rule: the fill itself never colours text). */
export const ON_FILL = {
  mustard: "on-mustard",
  teal: "on-teal",
  avocado: "on-avocado",
  pink: "on-pink",
  sky: "on-sky",
  primary: "on-primary",
} as const satisfies Record<ShapeFill, string>;

/**
 * A shape's fill, from a seed such as the Prompt or Round number, so neighbours differ.
 * Orange only when the shape means "your move" (the Spark Rule); never otherwise. Pink is
 * for at most one shape per screen: pass `pinkOnScreen` when one already has it, and the
 * fill comes from the other four. `avoid` steps around a neighbouring shape's fixed fill
 * (the Middle Ground bowl's avocado beside the Prompt amoeba).
 */
export function shapeFill(
  seed: number,
  {
    yourMove = false,
    pinkOnScreen = false,
    avoid = [],
  }: { yourMove?: boolean; pinkOnScreen?: boolean; avoid?: readonly ShapeFill[] } = {},
): ShapeFill {
  if (yourMove) return "primary";
  const fills = SHAPE_FILLS.filter(
    (fill) => !(pinkOnScreen && fill === "pink") && !avoid.includes(fill),
  );
  const pool = fills.length > 0 ? fills : SHAPE_FILLS;
  const n = pool.length;
  return pool[((Math.trunc(seed) % n) + n) % n];
}

// ---------------------------------------------------------------------------
// Path helpers, in the same 100-box.

const fmt = (n: number) => {
  const r = Math.round(n * 10) / 10;
  return Object.is(r, -0) ? "0" : String(r);
};

/** A circle as a path: two half arcs from its left edge, closed. */
export function circlePath(r: number, cx = 0, cy = 0): string {
  const [x0, x1, y] = [fmt(cx - r), fmt(cx + r), fmt(cy)];
  return `M${x0},${y} A${fmt(r)},${fmt(r)} 0 1 0 ${x1},${y} A${fmt(r)},${fmt(r)} 0 1 0 ${x0},${y}Z`;
}

/**
 * Scales, turns (degrees, clockwise) and then moves a path made of absolute M, L, C, A and
 * Z commands, keeping its commands as they are. An arc's radii scale and its axis turns.
 */
export function placePath(
  d: string,
  {
    x = 0,
    y = 0,
    scale = 1,
    rotate = 0,
  }: { x?: number; y?: number; scale?: number; rotate?: number },
): string {
  const a = (rotate * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const point = (px: number, py: number) => {
    const [sx, sy] = [px * scale, py * scale];
    return `${fmt(sx * cos - sy * sin + x)},${fmt(sx * sin + sy * cos + y)}`;
  };
  const commands = [...d.matchAll(/([MLCAZ])([^MLCAZ]*)/g)].map(([, command, body = ""]) => {
    const n = (body.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    const parts: string[] = [];
    if (command === "A") {
      for (let k = 0; k + 7 <= n.length; k += 7) {
        const [rx, ry, turn, large, sweep, ex, ey] = n.slice(k, k + 7);
        parts.push(
          `${fmt(rx * scale)},${fmt(ry * scale)} ${fmt(turn + rotate)} ${large} ${sweep} ${point(ex, ey)}`,
        );
      }
    } else {
      for (let k = 0; k + 2 <= n.length; k += 2) parts.push(point(n[k], n[k + 1]));
    }
    return `${command}${parts.join(" ")}`;
  });
  return commands.join(" ").replace(/ Z/g, "Z");
}

/** A straight stroke drawn as a thin filled bar, so it reads at any scale. */
function bar(x1: number, y1: number, x2: number, y2: number, width: number): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [nx, ny] = [(-(y2 - y1) / len) * (width / 2), ((x2 - x1) / len) * (width / 2)];
  const p = (x: number, y: number) => `${fmt(x)},${fmt(y)}`;
  return `M${p(x1 + nx, y1 + ny)} L${p(x2 + nx, y2 + ny)} L${p(x2 - nx, y2 - ny)} L${p(x1 - nx, y1 - ny)}Z`;
}

// ---------------------------------------------------------------------------
// Glyphs: small shapes made of parts, each painted by its job.

/**
 * How a part is painted. "fill" takes the shape's varying fill with an ink outline (fills
 * alone don't reach 3:1 on cream paper); "ink" is solid ink; "outline" and "dashed" are an
 * ink stroke with no fill; "hollow" and "seat" are a surface-filled disc outlined in ink,
 * solid or dashed (a person waiting, an open seat), so lines behind them stop at their edge;
 * "disagree", "agree" and "avocado" are fixed fills, outlined in ink.
 */
export type Paint =
  | "fill"
  | "ink"
  | "outline"
  | "dashed"
  | "hollow"
  | "seat"
  | "disagree"
  | "agree"
  | "avocado";
export interface GlyphPart {
  d: string;
  paint: Paint;
  /** A "fill" part's own fill, where a glyph's parts differ (the atom's electrons). */
  fill?: ShapeFill;
}

/** The radius of the badge's calm centre: its number sits inside, clear of every spoke. */
export const BADGE_CALM = 27;
/** The smallest a badge is drawn, in px or drawing units: its calm centre then holds a 12px number. */
export const BADGE_MIN_SIZE = 40;

function badge(): GlyphPart[] {
  const parts: GlyphPart[] = [{ d: circlePath(BADGE_CALM + 1), paint: "fill" }];
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    const reach = i % 2 ? 40 : 45;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    parts.push({ d: bar(cos * 32, sin * 32, cos * reach, sin * reach, 2.5), paint: "ink" });
    parts.push({ d: circlePath(4, cos * reach, sin * reach), paint: "ink" });
  }
  return parts;
}

/** A compass star as a path. */
function compassPath(radii: CompassRadii): string {
  return `M${compassPoints(radii).split(" ").join(" L")}Z`;
}

function ringAndDot(emptyChair: boolean): GlyphPart[] {
  return [
    { d: circlePath(34), paint: "outline" },
    { d: circlePath(15), paint: "fill" },
    { d: circlePath(11, 0, -34), paint: emptyChair ? "seat" : "ink" },
  ];
}

/** The Spectrum glyph's line: three notches, each a ball, on a bar. */
const NOTCH_LINE = { y: 10, end: 18, width: 5, notches: [-12, 0, 12], ball: 6 };
/** Its poles: leaves growing up and out of the line's end notches. */
const LEAF_POLE = { x: 33, y: -4, scale: 0.42, turn: 50 };
/** The Middle Ground glyph: the Stage's bowl, its rim between the two Sides' balls. */
const MIDDLE_BOWL = { rim: -12, scale: 0.75, side: 12 };
/** SHAPES.bowl's rim: from (-48,-12) to (48,-12). */
const BOWL_RIM = { halfWidth: 48, y: -12 };

/** The Surprise veil: three parallel hairlines across the amoeba, rising to the right. */
const VEIL = [
  { shift: -17, reach: 22 },
  { shift: 0, reach: 34 },
  { shift: 17, reach: 22 },
];
const VEIL_WIDTH = 7;

function veilLine(shift: number, reach: number): string {
  // Shifted along the down-right diagonal, so the lines stay parallel.
  const [x, y] = [shift * Math.SQRT1_2, shift * Math.SQRT1_2 - 2];
  const d = reach * Math.SQRT1_2;
  return bar(x - d, y + d, x + d, y - d, VEIL_WIDTH);
}

function leafPole(side: -1 | 1, paint: "disagree" | "agree"): GlyphPart {
  return {
    d: placePath(SHAPES.leaf, {
      x: side * LEAF_POLE.x,
      y: LEAF_POLE.y,
      scale: LEAF_POLE.scale,
      rotate: side * LEAF_POLE.turn,
    }),
    paint,
  };
}

function middleGround(): GlyphPart[] {
  const rimX = BOWL_RIM.halfWidth * MIDDLE_BOWL.scale;
  const y = MIDDLE_BOWL.rim - BOWL_RIM.y * MIDDLE_BOWL.scale;
  return [
    { d: placePath(SHAPES.bowl, { y, scale: MIDDLE_BOWL.scale }), paint: "avocado" },
    { d: circlePath(MIDDLE_BOWL.side, -rimX, MIDDLE_BOWL.rim), paint: "disagree" },
    { d: circlePath(MIDDLE_BOWL.side, rimX, MIDDLE_BOWL.rim), paint: "agree" },
  ];
}

/** The emblem's orbits: ellipses turned a third of a half-turn apart round an ink nucleus. */
const ATOM = { rx: 38, ry: 15, turns: [0, 60, 120], nucleus: 12, electron: 6 };
/**
 * One electron per orbit, at the orbit's far end, so the three sit a third of a turn apart.
 * No orange (nothing here is your move) and no pink (the screen keeps its one pink).
 */
const ATOM_ELECTRONS: { orbit: number; end: -1 | 1; fill: ShapeFill }[] = [
  { orbit: 0, end: -1, fill: "mustard" },
  { orbit: 1, end: 1, fill: "teal" },
  { orbit: 2, end: -1, fill: "avocado" },
];

function atom(): GlyphPart[] {
  const ellipse = `M${-ATOM.rx},0 A${ATOM.rx},${ATOM.ry} 0 1 0 ${ATOM.rx},0 A${ATOM.rx},${ATOM.ry} 0 1 0 ${-ATOM.rx},0Z`;
  const orbits = ATOM.turns.map((turn): GlyphPart => ({
    d: placePath(ellipse, { rotate: turn }),
    paint: "dashed",
  }));
  const electrons = ATOM_ELECTRONS.map(({ orbit, end, fill }): GlyphPart => {
    const a = ((ATOM.turns[orbit] ?? 0) * Math.PI) / 180;
    const [x, y] = [end * ATOM.rx * Math.cos(a), end * ATOM.rx * Math.sin(a)];
    return { d: circlePath(ATOM.electron, x, y), paint: "fill", fill };
  });
  return [...orbits, { d: circlePath(ATOM.nucleus), paint: "ink" }, ...electrons];
}

/**
 * Someone outside the Room: a shell round its nucleus, set back to the lower left, and one
 * neutral electron alone beyond it, upper right, with clear space between.
 */
export const OUTSIDE = {
  shell: { x: -10, y: 8, r: 30, nucleus: 10 },
  electron: { x: 34, y: -32, r: 9 },
} as const;

export const GLYPHS = {
  /** The atom emblem: an ink nucleus, three dashed orbits and an electron on each. */
  atom: atom(),
  /** Spectrum: two leaf poles growing from the ends of a notched line. */
  spectrum: [
    {
      d: bar(-NOTCH_LINE.end, NOTCH_LINE.y, NOTCH_LINE.end, NOTCH_LINE.y, NOTCH_LINE.width),
      paint: "ink",
    },
    ...NOTCH_LINE.notches.map((x): GlyphPart => ({
      d: circlePath(NOTCH_LINE.ball, x, NOTCH_LINE.y),
      paint: "ink",
    })),
    leafPole(-1, "disagree"),
    leafPole(1, "agree"),
  ],
  /** Middle Ground: the Stage's bowl (avocado, as on the Stage) hanging between the two Sides. */
  "middle-ground": middleGround(),
  /** Surrounded: ring and dot, the Center and the Chair. */
  surrounded: ringAndDot(false),
  /** Surrounded with the Chair empty: an open seat. */
  "surrounded-empty": ringAndDot(true),
  /** The dashed outer shell: people waiting. */
  shell: [
    { d: circlePath(40), paint: "dashed" },
    { d: circlePath(14), paint: "fill" },
    ...[-90, 30, 150].map((deg): GlyphPart => {
      const a = (deg * Math.PI) / 180;
      return { d: circlePath(7, Math.cos(a) * 40, Math.sin(a) * 40), paint: "hollow" };
    }),
  ],
  /**
   * An atom with nobody home: the dashed shell round an empty nucleus, drawn like an empty
   * Chair (a dashed dot filled with the surface). No Room here, and nobody waiting.
   */
  "shell-empty": [
    { d: circlePath(40), paint: "dashed" },
    { d: circlePath(14), paint: "seat" },
  ],
  /** Outside the Room: one neutral electron alone, beyond the shell round its ink nucleus. */
  outside: [
    { d: circlePath(OUTSIDE.shell.r, OUTSIDE.shell.x, OUTSIDE.shell.y), paint: "dashed" },
    { d: circlePath(OUTSIDE.shell.nucleus, OUTSIDE.shell.x, OUTSIDE.shell.y), paint: "ink" },
    { d: circlePath(OUTSIDE.electron.r, OUTSIDE.electron.x, OUTSIDE.electron.y), paint: "hollow" },
  ],
  /**
   * A Surprise Prompt: its amoeba behind a veil of three crossing ink hairlines, there but
   * screened from view. Never the sparkle, which means "selected".
   */
  veiled: [
    { d: placePath(SHAPES.amoeba, { scale: 0.9 }), paint: "fill" },
    { d: VEIL.map(({ shift, reach }) => veilLine(shift, reach)).join(" "), paint: "ink" },
  ],
  /** The ball-starburst badge: a Round number or a count sits in its calm centre. */
  badge: badge(),
  /** The compass star: you, on any diagram. */
  you: [{ d: compassPath(COMPASS_SMALL), paint: "ink" }],
} as const satisfies Record<string, readonly GlyphPart[]>;

export type GlyphName = keyof typeof GLYPHS;

/** Each Format's glyph, for the Lineup, the Preview, select items and the Recap. */
export const FORMAT_GLYPH = {
  spectrum: "spectrum",
  "middle-ground": "middle-ground",
  surrounded: "surrounded",
} as const satisfies Record<string, GlyphName>;

// ---------------------------------------------------------------------------
// Marks on an electron, placed so none crosses its initials.

/** The you star's rendered width, in px: big enough that its eight points survive. */
const YOU_SIZE = 16;
/**
 * The you star's centre, per coordinate on its diagonal, as a share of the disc's radius:
 * its inward diagonal point bites about 2px over the rim, so it clearly belongs to this disc.
 */
const YOU_ANCHOR = 0.85;
/** The hand diamond's half-diagonals at a 12px number: a 7×9 digit fits inside. */
const HAND = { rx: 8, ry: 10 };
/** The Mood emoji's reach, at 12px. */
const MOOD_REACH = 6.5;
/** The hand and Mood sit at least this far outside the rim. */
const RIM_GAP = 2;
/** The initials' box at 12px: half its width and half its height, as shares of the size. */
const INITIALS = { halfWidth: 0.75, halfHeight: 0.36, size: 12 };

/** Where the marks sit on a lone electron (degrees, clockwise from 3 o'clock). */
const AT_REST = { you: -45, hand: -135, mood: 45 };
/** In a cluster, the Mood sits this far round from the free side, clear of the mark facing it. */
const MOOD_TURN = 75;
/** Steps when searching outward for a clear spot. */
const STEP = 0.25;

export interface ElectronMarks {
  /** The raised-hand diamond: its centre, half-diagonals and path around that centre. */
  hand: { x: number; y: number; rx: number; ry: number; d: string };
  /** The you star: its centre and reach (half its width). */
  you: { x: number; y: number; r: number };
  /** The Mood emoji: its centre and reach. */
  mood: { x: number; y: number; r: number };
}

interface Box {
  halfWidth: number;
  halfHeight: number;
}

/** The point of the initials' box nearest (x, y). */
function nearestInBox(x: number, y: number, box: Box) {
  return {
    x: Math.min(Math.max(x, -box.halfWidth), box.halfWidth),
    y: Math.min(Math.max(y, -box.halfHeight), box.halfHeight),
  };
}

/** The first spot along `degrees`, from `start` out, where `clear` holds for the mark's centre. */
function clearAlong(
  degrees: number,
  start: number,
  clear: (x: number, y: number) => boolean,
): { x: number; y: number } {
  const [dx, dy] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  let d = start;
  while (!clear(dx * d, dy * d)) d += STEP;
  return { x: dx * d, y: dy * d };
}

/** The you star's outline around (x, y), at reach `r`. */
function starOutline(x: number, y: number, r: number) {
  return compassPoints(COMPASS_SMALL)
    .split(" ")
    .map((pair) => pair.split(",").map(Number))
    .map(([px = 0, py = 0]) => ({ x: x + (px * r) / 50, y: y + (py * r) / 50 }));
}

function insidePolygon(p: { x: number; y: number }, polygon: { x: number; y: number }[]) {
  let found = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      found = !found;
    }
  }
  return found;
}

/**
 * Where an electron of `radius` carries its marks, with its text `unit` times its design size
 * (see diagramText.ts). On its own, the you star sits on the upper-right rim, the hand at the
 * upper left and the Mood at the lower right. In a cluster, pass `away` (radians: the free
 * side, usually from the cluster's centre to this electron): the you star (when it's `you`)
 * or else the hand faces that way, so in a crowd it bites only its own disc, and the rest
 * turn round from it. The you star overlaps the rim; the hand and the Mood sit just outside
 * it, each no further out than it needs to stay clear of the initials.
 */
export function electronMarks(
  radius: number,
  unit = 1,
  { away, you = false }: { away?: number; you?: boolean } = {},
): ElectronMarks {
  const box = {
    halfWidth: INITIALS.halfWidth * INITIALS.size * unit,
    halfHeight: INITIALS.halfHeight * INITIALS.size * unit,
  };
  const [rx, ry] = [HAND.rx * unit, HAND.ry * unit];
  const moodReach = MOOD_REACH * unit;
  const starReach = (YOU_SIZE / 2) * unit;

  let angles = AT_REST;
  if (away !== undefined) {
    const free = (away * 180) / Math.PI;
    angles = you
      ? { you: free, hand: free - 90, mood: free + MOOD_TURN }
      : { you: free + 180, hand: free, mood: free + MOOD_TURN };
  }

  const rim = radius + RIM_GAP;
  const hand = clearAlong(angles.hand, rim, (x, y) => {
    const p = nearestInBox(x, y, box);
    return Math.abs(p.x - x) / rx + Math.abs(p.y - y) / ry >= 1;
  });
  const mood = clearAlong(angles.mood, rim, (x, y) => {
    const p = nearestInBox(x, y, box);
    return Math.hypot(p.x - x, p.y - y) >= moodReach;
  });
  const star = clearAlong(angles.you, YOU_ANCHOR * radius * Math.SQRT2, (x, y) => {
    const outline = starOutline(x, y, starReach);
    const corners = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].map((j) => ({ x: i * box.halfWidth, y: j * box.halfHeight })),
    );
    return (
      outline.every((p) => Math.abs(p.x) > box.halfWidth || Math.abs(p.y) > box.halfHeight) &&
      corners.every((p) => !insidePolygon(p, outline))
    );
  });
  return {
    hand: { ...hand, rx, ry, d: `M0,${fmt(-ry)} L${fmt(rx)},0 L0,${fmt(ry)} L${fmt(-rx)},0Z` },
    you: { ...star, r: starReach },
    mood: { ...mood, r: moodReach },
  };
}
