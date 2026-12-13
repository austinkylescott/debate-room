<script setup lang="ts">
// PROTOTYPE (#89), throwaway: one Prompt as an atom whose electrons show how the room split.
// Three ways to draw a Spectrum split (variant A, B, C); Middle Ground and Surrounded have one
// drawing each, shared by every variant, since the question here is the Spectrum encoding.
//   A "Bent line":  the notch line bent into one orbit round the nucleus, Strongly Disagree at
//                   lower left, over the top to Strongly Agree at lower right. People sit on
//                   their end notch's stretch of the orbit.
//   B "Shells":     how far from the nucleus is how strongly: Neutral on the inner shell's top
//                   and bottom, Disagree/Agree on the inner shell's left/right, Strongly on the
//                   outer shell. Agreement looks lopsided; a split looks like a dumbbell.
//   C "Starburst":  five ink spokes fanned over the nucleus, one per notch, people stacked out
//                   along their notch's spoke: a ball starburst that doubles as a bar chart.
// People who changed their mind carry a dashed ink ring; you carry the you star (large only).
import { computed } from "vue";
import { COMPASS_SMALL, SHAPES, compassPoints } from "../../design/shapes";
import type { Split, SplitPerson } from "./split";

const props = withDefaults(
  defineProps<{
    split: Split | null;
    variant: "A" | "B" | "C";
    /** Rendered width and height, px. */
    size: number;
    /** Large: initials and the you star. */
    large?: boolean;
    youId?: string;
    sparkle?: boolean;
  }>(),
  { large: false, youId: "", sparkle: false },
);

const unit = computed(() => props.size / 200); // px per drawing unit
const px = (n: number) => n / unit.value; // px → drawing units

interface Dot {
  key: string;
  x: number;
  y: number;
  r: number;
  fill: string;
  person: SplitPerson;
}

const deg = (d: number) => (d * Math.PI) / 180;
const at = (r: number, a: number, cx = 0, cy = 0) => ({
  x: cx + Math.cos(deg(a)) * r,
  y: cy - Math.sin(deg(a)) * r,
});

/** Electron radius: the large atom holds 12px initials; the small one is dots. */
const er = computed(() => {
  const count = peopleCount.value;
  if (props.large) return Math.max(px(11), px(count > 10 ? 12 : 14));
  return Math.max(px(4.5), Math.min(px(6), 13 - count * 0.25));
});
const peopleCount = computed(() => {
  const s = props.split;
  if (!s) return 0;
  if (s.format === "spectrum") return s.notches.flat().length;
  if (s.format === "middle-ground")
    return s.sides.reduce((n, x) => n + x.stayed.length + x.steppedIn.length, 0);
  return s.challengers.length + s.chair.length + 1;
});

const NOTCH_FILL = ["disagree", "disagree", "neutral", "agree", "agree"];

/** Spreads n people across an arc centred on `centre` degrees, wrapping onto further rings. */
function onArc(n: number, centre: number, span: number, rings: number[], r: number) {
  const out: { x: number; y: number }[] = [];
  let left = n;
  for (const R of rings) {
    if (left <= 0) break;
    const step = ((2 * r + px(2)) / R) * (180 / Math.PI);
    const fit = Math.max(1, Math.floor(span / step) + 1);
    const here = Math.min(left, fit);
    for (let i = 0; i < here; i++) out.push(at(R, centre + (i - (here - 1) / 2) * step));
    left -= here;
  }
  // Still more: squeeze the rest onto the last ring.
  const R = rings.at(-1)!;
  for (let i = 0; i < left; i++) out.push(at(R + 2 * r + px(2), centre + (i - (left - 1) / 2) * 8));
  return out;
}

const geometry = computed(() => {
  const s = props.split;
  const r = er.value;
  const dots: Dot[] = [];
  const lines: { x1: number; y1: number; x2: number; y2: number; ball?: boolean }[] = [];
  let nucleus = { x: 0, y: 0, r: 14 };
  let orbits: { r: number; dashed?: boolean; cx?: number; cy?: number }[] = [];
  if (!s) return { dots, lines, nucleus, orbits, extra: null as null | string };

  if (s.format === "spectrum") {
    if (props.variant === "A") {
      const R = 66;
      orbits = [{ r: R }];
      s.notches.forEach((people, i) => {
        const centre = 210 - i * 60;
        onArc(people.length, centre, 52, [R, R - 2 * r - px(3), R + 2 * r + px(3)], r).forEach(
          (p, j) =>
            dots.push({
              key: people[j]!.personId,
              ...p,
              r,
              fill: NOTCH_FILL[i]!,
              person: people[j]!,
            }),
        );
        // The notch itself: an ink ball on the orbit where its stretch begins.
      });
      for (const a of [240, 180, 120, 60, 0, -60]) {
        const p = at(R, a);
        lines.push({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, ball: true });
      }
    } else if (props.variant === "B") {
      const R1 = 44;
      const R2 = 80;
      orbits = [{ r: R1 }, { r: R2, dashed: true }];
      nucleus = { x: 0, y: 0, r: 10 };
      const place: [number, number, number, number][] = [
        // notch, ring, centre angle, span
        [0, R2, 180, 120],
        [1, R1, 180, 90],
        [3, R1, 0, 90],
        [4, R2, 0, 120],
      ];
      for (const [n, R, c, span] of place) {
        const people = s.notches[n]!;
        onArc(people.length, c, span, [R, R + 2 * r + px(3)], r).forEach((p, j) =>
          dots.push({
            key: people[j]!.personId,
            ...p,
            r,
            fill: NOTCH_FILL[n]!,
            person: people[j]!,
          }),
        );
      }
      const neutral = s.notches[2]!;
      const top = neutral.filter((_, i) => i % 2 === 0);
      const bottom = neutral.filter((_, i) => i % 2 === 1);
      onArc(top.length, 90, 60, [R1], r).forEach((p, j) =>
        dots.push({ key: top[j]!.personId, ...p, r, fill: "neutral", person: top[j]! }),
      );
      onArc(bottom.length, 270, 60, [R1], r).forEach((p, j) =>
        dots.push({ key: bottom[j]!.personId, ...p, r, fill: "neutral", person: bottom[j]! }),
      );
    } else {
      const cy = 36;
      nucleus = { x: 0, y: cy, r: 12 };
      const angles = [205, 147.5, 90, 32.5, -25];
      s.notches.forEach((people, i) => {
        const a = angles[i]!;
        const start = 22 + r;
        const step = 2 * r + px(2);
        const reach = a === 90 ? 128 : a === 32.5 || a === 147.5 ? 104 : 90;
        const perLane = Math.max(1, Math.floor((reach - start) / step) + 1);
        const lanes = people.length > perLane ? 2 : 1;
        people.forEach((person, j) => {
          const along = start + Math.floor(j / lanes) * step;
          const side = lanes === 2 ? (j % 2 === 0 ? -1 : 1) * (r + px(1)) : 0;
          const base = at(along, a, 0, cy);
          const off = at(side, a + 90);
          dots.push({
            key: person.personId,
            x: base.x + off.x,
            y: base.y + off.y,
            r,
            fill: NOTCH_FILL[i]!,
            person,
          });
        });
        const rows = Math.ceil(people.length / lanes);
        const end = people.length ? start + (rows - 1) * step + r + px(5) : 26;
        const tip = at(end, a, 0, cy);
        const root = at(12, a, 0, cy);
        lines.push({ x1: root.x, y1: root.y, x2: tip.x, y2: tip.y, ball: true });
      });
    }
  } else if (s.format === "middle-ground") {
    // The two Sides as atoms, the avocado bowl between them holding whoever stepped in.
    nucleus = { x: 0, y: 0, r: 0 };
    s.sides.forEach((side, i) => {
      const cx = i === 0 ? -56 : 56;
      const cy = -30;
      const R = 34;
      onArc(side.stayed.length, 90, 340, [R, R + 2 * r + px(2)], r).forEach((p, j) =>
        dots.push({
          key: side.stayed[j]!.personId,
          x: p.x + cx,
          y: p.y + cy,
          r,
          fill: i === 0 ? "disagree" : "agree",
          person: side.stayed[j]!,
        }),
      );
      orbits.push({ r: R, cy, cx });
    });
    const inBowl = s.sides.flatMap((side, i) => side.steppedIn.map((p) => ({ p, i })));
    // Rows from just under the rim, each narrower as the bowl curves in.
    const pitch = 2 * r + px(1.5);
    const rows: number[] = [];
    let left = inBowl.length;
    for (let row = 0; left > 0; row++) {
      const fit = Math.max(1, Math.floor((116 - row * 44) / pitch));
      rows.push(Math.min(fit, left));
      left -= fit;
    }
    let seat = 0;
    rows.forEach((count, row) => {
      for (let col = 0; col < count; col++, seat++) {
        const { p, i } = inBowl[seat]!;
        dots.push({
          key: p.personId,
          x: (col - (count - 1) / 2) * pitch,
          y: 28 + r + row * pitch,
          r,
          fill: i === 0 ? "disagree" : "agree",
          person: p,
        });
      }
    });
    return { dots, lines, nucleus, orbits, extra: "bowl" };
  } else {
    // Surrounded: the Center as the nucleus, the Chair on its ring, the Challengers on the shell.
    nucleus = { x: 0, y: 0, r: 0 };
    orbits = [{ r: 40 }, { r: 78, dashed: true }];
    if (s.center)
      dots.push({
        key: s.center.personId,
        x: 0,
        y: 0,
        r: r * 1.3,
        fill: "center",
        person: s.center,
      });
    const last = s.chair.at(-1);
    if (last)
      dots.push({ key: `chair-${last.personId}`, x: 0, y: -40, r, fill: "chair", person: last });
    const shell = s.challengers.concat(
      s.chair.slice(0, -1).filter((c, i, a) => a.findIndex((x) => x.personId === c.personId) === i),
    );
    const seen = new Set(dots.map((d) => d.person.personId));
    const rest = shell.filter((p) => !seen.has(p.personId));
    rest.forEach((p, j) => {
      const a = 90 - 360 * ((j + 0.5) / rest.length);
      dots.push({ key: p.personId, ...at(78, a), r, fill: "surface", person: p });
    });
  }
  return { dots, lines, nucleus, orbits, extra: null };
});

const star = computed(() => compassPoints(COMPASS_SMALL));
const sparklePath = SHAPES.sparkle;
const bowlPath = SHAPES.bowl;
</script>

<template>
  <svg
    class="proto-atom"
    :class="[`proto-atom--${variant}`, { 'is-large': large }]"
    viewBox="-100 -100 200 200"
    :width="size"
    :height="size"
    aria-hidden="true"
  >
    <!-- Orbits -->
    <circle
      v-for="(o, i) in geometry.orbits"
      :key="`o${i}`"
      class="proto-atom__orbit"
      :class="{ 'is-dashed': o.dashed }"
      :cx="o.cx ?? 0"
      :cy="o.cy ?? 0"
      :r="o.r"
      vector-effect="non-scaling-stroke"
    />
    <!-- Middle Ground's bowl -->
    <path
      v-if="geometry.extra === 'bowl'"
      class="proto-atom__bowl"
      :d="bowlPath"
      transform="translate(0 40) scale(1.35 1.25)"
      vector-effect="non-scaling-stroke"
    />
    <!-- Spokes (C) and notch balls (A) -->
    <g v-for="(l, i) in geometry.lines" :key="`l${i}`">
      <line
        v-if="l.x1 !== l.x2 || l.y1 !== l.y2"
        class="proto-atom__spoke"
        :x1="l.x1"
        :y1="l.y1"
        :x2="l.x2"
        :y2="l.y2"
        vector-effect="non-scaling-stroke"
      />
      <circle v-if="l.ball" class="proto-atom__ball" :cx="l.x2" :cy="l.y2" :r="px(large ? 3 : 2)" />
    </g>
    <!-- Nucleus -->
    <circle
      v-if="geometry.nucleus.r"
      class="proto-atom__nucleus"
      :cx="geometry.nucleus.x"
      :cy="geometry.nucleus.y"
      :r="geometry.nucleus.r"
    />
    <!-- Electrons -->
    <g v-for="d in geometry.dots" :key="d.key">
      <circle
        v-if="d.person.moved"
        class="proto-atom__moved"
        :cx="d.x"
        :cy="d.y"
        :r="d.r + px(large ? 4 : 2.5)"
        :stroke-dasharray="`${px(3)} ${px(2)}`"
        vector-effect="non-scaling-stroke"
      />
      <circle
        class="proto-atom__electron"
        :class="`is-${d.fill}`"
        :cx="d.x"
        :cy="d.y"
        :r="d.r"
        vector-effect="non-scaling-stroke"
      />
      <text
        v-if="large"
        class="proto-atom__initials"
        :class="`is-${d.fill}`"
        :x="d.x"
        :y="d.y"
        :font-size="px(12)"
        dominant-baseline="central"
        text-anchor="middle"
      >
        {{ d.person.initials }}
      </text>
      <polygon
        v-if="large && youId && d.person.personId === youId"
        class="proto-atom__you"
        :points="star"
        :transform="`translate(${d.x + d.r * 0.85} ${d.y - d.r * 0.85}) scale(${px(16) / 100})`"
        vector-effect="non-scaling-stroke"
      />
    </g>
    <!-- The standout Prompt's sparkle -->
    <path
      v-if="sparkle"
      class="proto-atom__sparkle"
      :d="sparklePath"
      :transform="`translate(78 -78) scale(${large ? 0.28 : 0.4})`"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<style scoped>
.proto-atom {
  display: block;
  overflow: visible;
}
.proto-atom__orbit {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.5px;
}
.proto-atom__orbit.is-dashed {
  stroke-dasharray: 4 4;
  stroke: var(--muted);
}
.proto-atom__bowl {
  fill: var(--avocado);
  stroke: var(--ink);
  stroke-width: 2px;
}
.proto-atom__spoke {
  stroke: var(--ink);
  stroke-width: 2px;
  stroke-linecap: round;
}
.proto-atom__ball,
.proto-atom__nucleus {
  fill: var(--ink);
}
.proto-atom__electron {
  stroke: var(--ink);
  stroke-width: 1.5px;
}
.is-large .proto-atom__electron {
  stroke-width: 2px;
}
.proto-atom__electron.is-disagree {
  fill: var(--disagree);
}
.proto-atom__electron.is-agree {
  fill: var(--agree);
}
.proto-atom__electron.is-neutral,
.proto-atom__electron.is-surface {
  fill: var(--surface);
}
.proto-atom__electron.is-center {
  fill: var(--raised);
}
.proto-atom__electron.is-chair {
  fill: var(--mustard);
}
.proto-atom__initials {
  font-family: var(--font-body);
  font-weight: 600;
  fill: var(--ink);
}
.proto-atom__initials.is-disagree {
  fill: var(--on-disagree);
}
.proto-atom__initials.is-agree,
.proto-atom__initials.is-chair {
  fill: var(--on-agree);
}
.proto-atom__moved {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.5px;
}
.proto-atom__you {
  fill: var(--ink);
  stroke: var(--ground);
  stroke-width: 1.5px;
  paint-order: stroke;
}
.proto-atom__sparkle {
  fill: var(--mustard);
  stroke: var(--ink);
  stroke-width: 1.5px;
}
</style>
