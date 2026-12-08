<script setup lang="ts">
// One person as an electron in a drawing (AtomicOrbitLanguage.md): an ink-outlined disc
// with initials, their Mood, a numbered sky diamond for a raised hand, the compass star
// on the rim when it's you, and the spark ring while they have the Floor. Every diagram
// draws its people with this. Lives inside an SVG; the drawing around it is hidden from
// screen readers, which hear the people from the page's text instead. Its text sizes come
// from the drawing's root (useDiagram), so they never render below 12px, and the marks
// that hold text scale with them (design/shapes.ts electronMarks).
import { computed } from "vue";
import { electronMarks } from "../design/shapes";
import { initials } from "../lib/electron";
import { CALLED_GAP, CALLED_SPEAKING_GAP, SPEAKING_GAP } from "../lib/orbit";
import { useDiagramUnit } from "../lib/useDiagram";
import { MOODS, type Mood } from "../room/mood";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = defineProps<{
  x: number;
  y: number;
  /** Their name, for the initials; or "+3" for the electron standing in for the rest. */
  name: string;
  /** A pole, a ground layer, or one of the varying fills (never pink here) for an electron
   *  whose colour means nothing but "a different person" (the green room). */
  fill: "disagree" | "agree" | "surface" | "raised" | "mustard" | "teal" | "avocado" | "sky";
  mood?: Mood | null;
  hand?: number | null;
  speaking?: boolean;
  /** Has the Floor, but the ring is drawn elsewhere on the page (lib/floorRings.ts). */
  ringless?: boolean;
  /** The viewer's own electron: the compass star. */
  you?: boolean;
  /** A Host or Co-Host who isn't Playing, seeing a choice before the reveal. */
  peek?: boolean;
  /** Someone the Host might call on (the calling aids): an ink ring, outside any Floor ring. */
  called?: boolean;
  /** A Spectator: a dashed outline, as on their Electron in a list. */
  spectator?: boolean;
  radius?: number;
  /** The free side in a cluster (radians), which its marks face; see electronMarks. */
  away?: number;
}>();

const unit = useDiagramUnit();
const r = computed(() => props.radius ?? 13);
const marks = computed(() =>
  electronMarks(r.value, unit.value, { away: props.away, you: props.you }),
);
const label = computed(() => (props.name.startsWith("+") ? props.name : initials(props.name)));
const emoji = computed(() => MOODS.find((m) => m.id === props.mood)?.emoji ?? null);
</script>

<template>
  <g class="dr-atom-electron" :transform="`translate(${x.toFixed(2)} ${y.toFixed(2)})`">
    <circle
      v-if="called"
      class="dr-atom-electron__called"
      :r="r + (speaking && !ringless ? CALLED_SPEAKING_GAP : CALLED_GAP)"
    />
    <circle v-if="speaking && !ringless" class="dr-atom-electron__speaking" :r="r + SPEAKING_GAP" />
    <circle
      class="dr-atom-electron__disc"
      :class="[`is-${fill}`, { 'is-peek': peek, 'is-spectator': spectator }]"
      :r="r"
    />
    <text
      class="dr-atom-electron__initials"
      :class="[`is-${fill}`, { 'is-peek': peek }]"
      dominant-baseline="central"
    >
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
    <ShapeGlyph v-if="you" name="you" :x="marks.you.x" :y="marks.you.y" :size="marks.you.r * 2" />
    <g v-if="hand" :transform="`translate(${marks.hand.x} ${marks.hand.y})`">
      <path class="dr-atom-electron__hand" :d="marks.hand.d" />
      <text class="dr-atom-electron__hand-number" dominant-baseline="central">{{ hand }}</text>
    </g>
  </g>
</template>
