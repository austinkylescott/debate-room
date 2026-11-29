<script setup lang="ts">
// One person as an electron in a drawing (AtomicOrbitLanguage.md): an ink-outlined disc
// with initials, their Mood at the lower right, a numbered sky diamond for a raised hand,
// the compass star at the upper right when it's you, and the spark ring while they have
// the Floor. Lives inside an SVG; the drawing around it is hidden from screen readers,
// which hear the people from the page's text instead. Its text sizes come from the
// drawing's root (useDiagramText), so they never render below 12px; `unit` scales the
// marks that hold text along with it.
import { computed } from "vue";
import { electronMarks } from "../design/shapes";
import { initials } from "../lib/electron";
import { MOODS, type Mood } from "../room/mood";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = defineProps<{
  x: number;
  y: number;
  /** Their name, for the initials; or "+3" for the electron standing in for the rest. */
  name: string;
  fill: "disagree" | "agree" | "surface" | "raised";
  mood?: Mood | null;
  hand?: number | null;
  speaking?: boolean;
  /** The viewer's own electron: the compass star. */
  you?: boolean;
  /** A Host or Co-Host who isn't Playing, seeing a choice before the reveal. */
  peek?: boolean;
  radius?: number;
  /** Drawing units per CSS px of text, from the drawing's useDiagramText. */
  unit?: number;
}>();

const r = computed(() => props.radius ?? 13);
const marks = computed(() => electronMarks(r.value, props.unit ?? 1));
const diamond = computed(() => {
  const { rx, ry } = marks.value.hand;
  return `M0,${-ry} L${rx},0 L0,${ry} L${-rx},0Z`;
});
const label = computed(() => (props.name.startsWith("+") ? props.name : initials(props.name)));
const emoji = computed(() => MOODS.find((m) => m.id === props.mood)?.emoji ?? null);
</script>

<template>
  <g class="dr-atom-electron" :transform="`translate(${x.toFixed(2)} ${y.toFixed(2)})`">
    <circle v-if="speaking" class="dr-atom-electron__speaking" :r="r + 5" />
    <circle class="dr-atom-electron__disc" :class="[`is-${fill}`, { 'is-peek': peek }]" :r="r" />
    <text class="dr-atom-electron__initials" :class="`is-${fill}`" dominant-baseline="central">
      {{ label }}
    </text>
    <text
      v-if="emoji"
      class="dr-atom-electron__mood"
      :x="marks.mood.x"
      :y="marks.mood.y"
      dominant-baseline="central"
    >
      {{ emoji }}
    </text>
    <ShapeGlyph
      v-if="you"
      class="dr-you"
      name="you"
      :x="marks.you.x"
      :y="marks.you.y"
      :size="marks.you.r * 2"
    />
    <g v-if="hand" :transform="`translate(${marks.hand.x} ${marks.hand.y})`">
      <path class="dr-atom-electron__hand" :d="diamond" />
      <text class="dr-atom-electron__hand-number" dominant-baseline="central">{{ hand }}</text>
    </g>
  </g>
</template>
