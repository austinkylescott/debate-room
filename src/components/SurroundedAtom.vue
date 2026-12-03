<script setup lang="ts">
// Surrounded in the orbit language (AtomicOrbitLanguage.md, directional): the Center is
// the nucleus, the Chair is the inner orbit joined to it by an ink bond (an open,
// dashed seat when it's empty), and the Challengers wait on the dashed outer shell. A
// ball-starburst badge beside the Chair counts the votes to remove its Challenger (the
// sky diamond is a raised hand's alone). Names, the exchange timer and the votes in words stay
// in the seats below; the drawing is summed up for screen readers in one sentence.
import { computed } from "vue";
import { awayFrom, seatsOnOrbit } from "../lib/atoms";
import { BADGE_MIN_SIZE } from "../design/shapes";
import type { FloorMarks } from "../lib/electron";
import { useDrawsRings } from "../lib/floorRings";
import { useDiagram } from "../lib/useDiagram";
import type { Mood } from "../room/mood";
import type { SurroundedView } from "../room/surrounded";
import AtomElectron from "./AtomElectron.vue";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = defineProps<{
  surrounded: SurroundedView;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
  /** The viewer, whose electron carries the compass star. */
  youId?: string | null;
}>();

const VIEW = { width: 358, height: 236 };
const CENTER = { x: 179, y: 130 };
const INNER = 58;
const SHELL = { rx: 160, ry: 100 };
const CHAIR = { x: CENTER.x, y: CENTER.y - INNER };
const R = 13;
/** The votes badge, beside the Chair: big enough that its count's calm centre holds 12px. */
const VOTES = { x: CHAIR.x + 36, y: CHAIR.y - 8, size: BADGE_MIN_SIZE };

const { unit, vars, isYou } = useDiagram(VIEW.width, () => props.youId);

const chair = computed(() => props.surrounded.chair);
const waiting = computed(() =>
  props.surrounded.challengers.filter((p) => p.personId !== chair.value?.challenger.personId),
);
// The shell's seats start at the bottom, so its top stays clear around the chair.
const shell = computed(() => {
  const seating = seatsOnOrbit(CENTER, SHELL.rx, SHELL.ry, waiting.value.length, R);
  return {
    electrons: seating.seats.map((seat, i) => ({ ...seat, person: waiting.value[i] })),
    extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
  };
});

// The Center's and the Chair's Floor rings go on their seats below, so here only the shell rings.
useDrawsRings(() => shell.value.electrons.map((e) => e.person.personId));

const summary = computed(() => {
  const s = props.surrounded;
  const center = s.center ? `Center: ${s.center.nickname}.` : "No Center yet.";
  const seat = chair.value
    ? ` In the Chair: ${chair.value.challenger.nickname}, ${chair.value.votes.length} of ${chair.value.votesNeeded} votes to remove.`
    : " The Chair is empty.";
  const n = waiting.value.length;
  return `${center}${seat} ${n} ${n === 1 ? "Challenger" : "Challengers"} waiting.`;
});
</script>

<template>
  <div
    ref="diagram"
    class="dr-atoms dr-atoms--surrounded"
    role="img"
    :aria-label="summary"
    :style="vars"
  >
    <svg :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`" aria-hidden="true">
      <ellipse
        class="dr-atoms__orbit dr-atoms__orbit--shell"
        :cx="CENTER.x"
        :cy="CENTER.y"
        :rx="SHELL.rx"
        :ry="SHELL.ry"
      />
      <circle class="dr-atoms__orbit" :cx="CENTER.x" :cy="CENTER.y" :r="INNER" />
      <line
        v-if="chair"
        class="dr-atoms__bond"
        :x1="CENTER.x"
        :y1="CENTER.y"
        :x2="CHAIR.x"
        :y2="CHAIR.y"
      />

      <AtomElectron
        v-if="surrounded.center"
        :x="CENTER.x"
        :y="CENTER.y"
        :radius="20"
        :name="surrounded.center.nickname"
        fill="surface"
        :mood="moods[surrounded.center.personId] ?? null"
        :you="isYou(surrounded.center.personId)"
        v-bind="marks(surrounded.center.personId)"
        ringless
      />
      <circle
        v-else
        class="dr-atoms__nucleus is-surface dr-atoms__orbit--shell"
        :cx="CENTER.x"
        :cy="CENTER.y"
        r="20"
      />

      <template v-if="chair">
        <AtomElectron
          :x="CHAIR.x"
          :y="CHAIR.y"
          :name="chair.challenger.nickname"
          fill="raised"
          :mood="moods[chair.challenger.personId] ?? null"
          :you="isYou(chair.challenger.personId)"
          :away="-Math.PI / 2"
          v-bind="marks(chair.challenger.personId)"
          ringless
        />
        <g
          v-if="chair.votes.length"
          :transform="`translate(${VOTES.x} ${VOTES.y}) scale(${unit.toFixed(4)})`"
        >
          <ShapeGlyph name="badge" fill="mustard" :size="VOTES.size" />
          <text class="dr-atoms__votes-number" dominant-baseline="central">
            {{ chair.votes.length }}
          </text>
        </g>
      </template>
      <!-- An empty Chair: an open seat on the inner orbit -->
      <circle v-else class="dr-atoms__seat" :cx="CHAIR.x" :cy="CHAIR.y" :r="R" />

      <AtomElectron
        v-for="e in shell.electrons"
        :key="e.person.personId"
        :x="e.x"
        :y="e.y"
        :name="e.person.nickname"
        fill="raised"
        :mood="moods[e.person.personId] ?? null"
        :you="isYou(e.person.personId)"
        :away="awayFrom(CENTER, e)"
        v-bind="marks(e.person.personId)"
      />
      <AtomElectron
        v-if="shell.extra"
        :x="shell.extra.x"
        :y="shell.extra.y"
        :name="`+${shell.extra.overflow}`"
        fill="surface"
      />
    </svg>
  </div>
</template>
