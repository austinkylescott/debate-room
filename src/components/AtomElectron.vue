<script setup lang="ts">
// One person as an electron in a drawing (AtomicOrbitLanguage.md): an ink-outlined disc
// with initials, their Mood at the lower right, a numbered sky diamond for a raised hand,
// and the spark ring while they have the Floor. Lives inside an SVG; the drawing around
// it is hidden from screen readers, which hear the people from the page's text instead.
import { computed } from "vue";
import { initials } from "../lib/electron";
import { MOODS, type Mood } from "../room/mood";

const props = defineProps<{
  x: number;
  y: number;
  /** Their name, for the initials; or "+3" for the electron standing in for the rest. */
  name: string;
  fill: "disagree" | "agree" | "surface" | "raised";
  mood?: Mood | null;
  hand?: number | null;
  speaking?: boolean;
  /** A Host or Co-Host who isn't Playing, seeing a choice before the reveal. */
  peek?: boolean;
  radius?: number;
}>();

const r = computed(() => props.radius ?? 13);
const label = computed(() => (props.name.startsWith("+") ? props.name : initials(props.name)));
const emoji = computed(() => MOODS.find((m) => m.id === props.mood)?.emoji ?? null);
</script>

<template>
  <g class="dr-atom-electron" :transform="`translate(${x.toFixed(2)} ${y.toFixed(2)})`">
    <circle v-if="speaking" class="dr-atom-electron__speaking" :r="r + 5" />
    <circle class="dr-atom-electron__disc" :class="[`is-${fill}`, { 'is-peek': peek }]" :r="r" />
    <text class="dr-atom-electron__initials" :class="`is-${fill}`" y="4">{{ label }}</text>
    <text v-if="emoji" class="dr-atom-electron__mood" :x="r - 2" :y="r + 2">{{ emoji }}</text>
    <g v-if="hand" :transform="`translate(${-r + 1} ${-r + 2})`">
      <path class="dr-atom-electron__hand" d="M0,-9 L6,0 L0,9 L-6,0Z" />
      <text class="dr-atom-electron__hand-number" y="3.5">{{ hand }}</text>
    </g>
  </g>
</template>
