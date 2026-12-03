<script setup lang="ts">
// Middle Ground in the orbit language (AtomicOrbitLanguage.md, directional): each Side is
// an atom with its people as electrons, and stepping in moves an electron into the shared
// bond between them, the avocado bowl. Electrons keep their Side's colour, so the middle
// shows who crossed over. Draws only what this viewer may see: before the reveal someone
// Playing sees everyone on their Side and an empty bowl (hard rule 4).
import { computed } from "vue";
import { SHAPES } from "../design/shapes";
import { awayFrom, seatsInRows, seatsOnOrbit } from "../lib/atoms";
import type { FloorMarks } from "../lib/electron";
import { useDrawsRings } from "../lib/floorRings";
import { useDiagram } from "../lib/useDiagram";
import type { MiddleGroundView } from "../room/middle-ground";
import type { Mood } from "../room/mood";
import AtomElectron from "./AtomElectron.vue";

const props = defineProps<{
  middle: MiddleGroundView;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
  /** A Host or Co-Host who isn't Playing, seeing choices before the reveal. */
  peeking: boolean;
  /** The viewer, whose electron carries the compass star. */
  youId?: string | null;
}>();

const VIEW = { width: 358, height: 272 };
const R = 13;
const ATOMS = [
  { x: 92, y: 104 },
  { x: 266, y: 104 },
];
const ORBIT = 54;
const NUCLEUS = 22;
/** The bowl: a half-disc of radius 72 hanging from y 172, centred between the atoms. */
const BOWL = { x: 179, y: 172, radius: 72 };
const BOWL_ROWS = [16, 44].map((depth) => ({
  y: BOWL.y + depth,
  width: 2 * Math.sqrt(BOWL.radius ** 2 - depth ** 2) - 16,
}));
const FILLS = ["disagree", "agree"] as const;

const { vars, isYou } = useDiagram(VIEW.width, () => props.youId);

const placed = computed(() => props.middle.people.filter((p) => p.side !== null));
const onSide = (side: 0 | 1) => placed.value.filter((p) => p.side === side && p.inMiddle !== true);
const inMiddle = computed(() => placed.value.filter((p) => p.inMiddle === true));

const atoms = computed(() =>
  ([0, 1] as const).map((side) => {
    const people = onSide(side);
    // Each Side's people start on its outer edge, away from the bowl.
    const seating = seatsOnOrbit(
      ATOMS[side],
      ORBIT,
      ORBIT,
      people.length,
      R,
      side === 0 ? Math.PI : 0,
    );
    return {
      side,
      center: ATOMS[side],
      fill: FILLS[side],
      electrons: seating.seats.map((seat, i) => ({ ...seat, person: people[i] })),
      extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
    };
  }),
);

const bowl = computed(() => {
  const people = inMiddle.value;
  const seating = seatsInRows(BOWL.x, BOWL_ROWS, people.length, R);
  return {
    electrons: seating.seats.map((seat, i) => ({ ...seat, person: people[i] })),
    extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
  };
});

useDrawsRings(() =>
  [...atoms.value.flatMap((atom) => atom.electrons), ...bowl.value.electrons].map(
    (e) => e.person.personId,
  ),
);

const hidden = computed(() => props.middle.step === "choosing" && !props.middle.choicesVisible);
const summary = computed(() => {
  const [a, b] = props.middle.sides;
  if (hidden.value) {
    return `${a}: ${onSide(0).length}. ${b}: ${onSide(1).length}. The middle stays hidden until the reveal.`;
  }
  const from = (side: 0 | 1) => inMiddle.value.filter((p) => p.side === side).length;
  return `${a}: ${onSide(0).length} staying. ${b}: ${onSide(1).length} staying. The middle: ${inMiddle.value.length}, ${from(0)} from ${a} and ${from(1)} from ${b}.`;
});

const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;
</script>

<template>
  <div
    ref="diagram"
    class="dr-atoms dr-atoms--middle"
    role="img"
    :aria-label="summary"
    :style="vars"
  >
    <svg :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`" aria-hidden="true">
      <path
        class="dr-atoms__bowl"
        :d="SHAPES.bowl"
        :transform="`translate(${BOWL.x} ${BOWL.y + 18}) scale(1.5)`"
      />
      <g v-for="atom in atoms" :key="atom.side">
        <circle class="dr-atoms__orbit" :cx="atom.center.x" :cy="atom.center.y" :r="ORBIT" />
        <circle
          class="dr-atoms__nucleus"
          :class="`is-${atom.fill}`"
          :cx="atom.center.x"
          :cy="atom.center.y"
          :r="NUCLEUS"
        />
        <AtomElectron
          v-for="e in atom.electrons"
          :key="e.person.personId"
          :x="e.x"
          :y="e.y"
          :name="e.person.nickname"
          :fill="atom.fill"
          :mood="moods[e.person.personId] ?? null"
          :you="isYou(e.person.personId)"
          :away="awayFrom(atom.center, e)"
          v-bind="marks(e.person.personId)"
        />
        <AtomElectron
          v-if="atom.extra"
          :x="atom.extra.x"
          :y="atom.extra.y"
          :name="`+${atom.extra.overflow}`"
          fill="surface"
        />
      </g>
      <AtomElectron
        v-for="e in bowl.electrons"
        :key="e.person.personId"
        :x="e.x"
        :y="e.y"
        :name="e.person.nickname"
        :fill="FILLS[e.person.side ?? 0]"
        :peek="peeking"
        :mood="moods[e.person.personId] ?? null"
        :you="isYou(e.person.personId)"
        :away="awayFrom(BOWL, e)"
        v-bind="marks(e.person.personId)"
      />
      <AtomElectron
        v-if="bowl.extra"
        :x="bowl.extra.x"
        :y="bowl.extra.y"
        :name="`+${bowl.extra.overflow}`"
        fill="surface"
      />
    </svg>
    <span
      v-for="side in [0, 1] as const"
      :key="side"
      class="dr-atoms__label"
      aria-hidden="true"
      :title="middle.sides[side]"
      :style="{ left: pct(ATOMS[side].x, VIEW.width), top: pct(18, VIEW.height) }"
      >{{ middle.sides[side] }}</span
    >
    <span
      class="dr-atoms__label dr-atoms__label--caption"
      aria-hidden="true"
      :style="{ left: pct(BOWL.x, VIEW.width), top: pct(VIEW.height - 12, VIEW.height) }"
      >{{ hidden ? "The middle · hidden until the reveal" : "The middle" }}</span
    >
  </div>
</template>
