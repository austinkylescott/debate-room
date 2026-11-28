<script setup lang="ts">
// Surrounded in the orbit language (AtomicOrbitLanguage.md, directional): the Center is
// the nucleus, the chair is the inner orbit joined to it by an orange bond, and the
// Challengers wait on the dashed outer shell. A sky diamond beside the chair counts the
// votes to remove its Challenger. Names, the exchange timer and the votes in words stay
// in the seats below; the drawing is summed up for screen readers in one sentence.
import { computed } from "vue";
import { seatsOnOrbit } from "../lib/atoms";
import type { FloorMarks } from "../lib/electron";
import type { Mood } from "../room/mood";
import type { SurroundedView } from "../room/surrounded";
import AtomElectron from "./AtomElectron.vue";

const props = defineProps<{
  surrounded: SurroundedView;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
}>();

const VIEW = { width: 358, height: 236 };
const CENTER = { x: 179, y: 130 };
const INNER = 58;
const SHELL = { rx: 160, ry: 100 };
const CHAIR = { x: CENTER.x, y: CENTER.y - INNER };
const R = 13;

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

const summary = computed(() => {
  const s = props.surrounded;
  const center = s.center ? `Center: ${s.center.nickname}.` : "No Center yet.";
  const seat = chair.value
    ? ` In the chair: ${chair.value.challenger.nickname}, ${chair.value.votes.length} of ${chair.value.votesNeeded} votes to remove.`
    : " The chair is empty.";
  const n = waiting.value.length;
  return `${center}${seat} ${n} ${n === 1 ? "Challenger" : "Challengers"} waiting.`;
});
</script>

<template>
  <div class="dr-atoms dr-atoms--surrounded" role="img" :aria-label="summary">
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
        v-bind="marks(surrounded.center.personId)"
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
          v-bind="marks(chair.challenger.personId)"
        />
        <g v-if="chair.votes.length" :transform="`translate(${CHAIR.x + 30} ${CHAIR.y - 6})`">
          <path class="dr-atoms__votes" d="M0,-11 L8,0 L0,11 L-8,0Z" />
          <text class="dr-atoms__votes-number" y="4">{{ chair.votes.length }}</text>
        </g>
      </template>

      <AtomElectron
        v-for="e in shell.electrons"
        :key="e.person.personId"
        :x="e.x"
        :y="e.y"
        :name="e.person.nickname"
        fill="raised"
        :mood="moods[e.person.personId] ?? null"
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
