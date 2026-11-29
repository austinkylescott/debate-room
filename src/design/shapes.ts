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

/** 8-point compass star (long points at N/E/S/W). Returns an SVG points string in the 100-box. */
export function compassPoints(): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8 - Math.PI / 2;
    const r = i % 4 === 0 ? 50 : i % 2 === 0 ? 24 : 9;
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
 * Orange only when the shape means "your move" (the Spark Rule); never otherwise.
 */
export function shapeFill(seed: number, { yourMove = false } = {}): ShapeFill {
  if (yourMove) return "primary";
  const n = SHAPE_FILLS.length;
  return SHAPE_FILLS[((Math.trunc(seed) % n) + n) % n];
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
 * Scales, turns (degrees, clockwise) and then moves a path made of absolute M, L and C
 * commands, keeping its commands as they are.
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
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, px: string, py: string) => {
    const [sx, sy] = [Number(px) * scale, Number(py) * scale];
    return `${fmt(sx * cos - sy * sin + x)},${fmt(sx * sin + sy * cos + y)}`;
  });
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
 * ink stroke with no fill; "disagree" and "agree" are the pole fills, outlined in ink.
 */
export type Paint = "fill" | "ink" | "outline" | "dashed" | "disagree" | "agree";
export interface GlyphPart {
  d: string;
  paint: Paint;
}

/** The radius of the badge's calm centre: its number sits inside, clear of every spoke. */
export const BADGE_CALM = 27;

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

/** The compass star as a path, for the you-marker. */
function compassPath(): string {
  return `M${compassPoints().split(" ").join(" L")}Z`;
}

function ringAndDot(emptyChair: boolean): GlyphPart[] {
  return [
    { d: circlePath(34), paint: "outline" },
    { d: circlePath(15), paint: "fill" },
    { d: circlePath(11, 0, -34), paint: emptyChair ? "dashed" : "ink" },
  ];
}

/** A pole: a leaf lying along the line, pointing outward from its end. */
const LEAF_POLE = { scale: 0.3, y: 0 };

export const GLYPHS = {
  /** Spectrum: two leaf poles at the ends of a notched line. */
  spectrum: [
    { d: bar(-22, 0, 22, 0, 2.5), paint: "ink" },
    ...[-12, 0, 12].map((x): GlyphPart => ({ d: circlePath(4, x, 0), paint: "ink" })),
    { d: placePath(SHAPES.leaf, { x: -35, ...LEAF_POLE, rotate: -90 }), paint: "disagree" },
    { d: placePath(SHAPES.leaf, { x: 35, ...LEAF_POLE, rotate: 90 }), paint: "agree" },
  ],
  /** Middle Ground: the bowl, the shared space hanging between the two Sides. */
  "middle-ground": [
    {
      d: placePath("M-48,-12 L48,-12 C48,30 -48,30 -48,-12Z", { y: 4, scale: 0.62 }),
      paint: "fill",
    },
    { d: circlePath(12, -36, -4), paint: "disagree" },
    { d: circlePath(12, 36, -4), paint: "agree" },
  ],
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
      return { d: circlePath(7, Math.cos(a) * 40, Math.sin(a) * 40), paint: "outline" };
    }),
  ],
  /** The ball-starburst badge: a Round number or a count sits in its calm centre. */
  badge: badge(),
  /** The compass star: you, on any diagram. */
  you: [{ d: compassPath(), paint: "ink" }],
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

export interface ElectronMarks {
  /** The raised-hand diamond: its centre and half-diagonals. */
  hand: { x: number; y: number; rx: number; ry: number; d: string };
  /** The you star: its centre and reach. */
  you: { x: number; y: number; r: number };
  /** The Mood emoji: its centre and reach. */
  mood: { x: number; y: number; r: number };
}

/**
 * Where an electron of `radius` carries its marks, with its text `unit` times its design
 * size (see diagramText.ts). Hand upper left, you upper right, Mood lower right.
 */
export function electronMarks(radius: number, unit = 1): ElectronMarks {
  // On the diagonal, just outside the disc and its 3px spark ring (radius + 5) on a big
  // electron; on a small one, as far out as its text needs.
  const c = Math.max((radius + 8) / Math.SQRT2, 12.5 * unit);
  const [rx, ry] = [8 * unit, 10 * unit];
  return {
    hand: { x: -c, y: -c, rx, ry, d: `M0,${fmt(-ry)} L${fmt(rx)},0 L0,${fmt(ry)} L${fmt(-rx)},0Z` },
    you: { x: c, y: -c, r: 8.5 * unit },
    mood: { x: c, y: c, r: 6.5 * unit },
  };
}
