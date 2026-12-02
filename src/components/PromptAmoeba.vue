<script setup lang="ts">
// The Prompt on every Format's Stage, held in the amoeba (DESIGN.md "Shapes"). Three layers:
// a few small accents drifting behind, the amoeba breathing, and the Prompt in its calm
// centre, which never moves. The amoeba is drawn around the Prompt: it measures the text
// and grows to keep every line inside the calm centre (design/promptAmoeba.ts). Its fill
// varies by Prompt and is never the spark. A Spicy Prompt is set in Jost 700 and the
// shapes hold still, so it reads as serious, not mocked.
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import {
  AMOEBA_CALM_INSET,
  amoebaFrame,
  amoebaFrames,
  promptAccentFill,
  promptFill,
} from "../design/promptAmoeba";
import { ON_FILL, SHAPES, type ShapeFill } from "../design/shapes";
import AtomShape from "./AtomShape.vue";

const props = defineProps<{
  prompt: { id: string; text: string; spicy: boolean };
  /** A neighbouring big shape's fixed fill, for the amoeba to step around. */
  avoid?: readonly ShapeFill[];
}>();

const fill = computed(() => promptFill(props.prompt.id, { avoid: props.avoid ?? [] }));
const accent = computed(() => promptAccentFill(props.prompt.id, { avoid: props.avoid ?? [] }));

interface Accent {
  kind: InstanceType<typeof AtomShape>["$props"]["kind"];
  /** Painted with the accent fill, or ink. */
  coloured?: boolean;
  /** Centre, in percent of the amoeba's box; size in px; turn in degrees. */
  x: number;
  y: number;
  size: number;
  rotate?: number;
  /** The drift: seconds per swing, how far (px) and how much it turns, and its head start. */
  d: number;
  dx: number;
  dy: number;
  dr: number;
  delay?: number;
}

// Small shapes only, in the corners the amoeba leaves empty (DESIGN.md: back-layer accents).
const ACCENTS: Accent[] = [
  { kind: "sparkle", x: 5, y: 14, size: 20, d: 14, dx: 6, dy: 8, dr: 30, delay: -6 },
  { kind: "dots", x: 91, y: 9, size: 18, d: 12, dx: -8, dy: 6, dr: 0 },
  {
    kind: "leaf-spine",
    coloured: true,
    x: 4,
    y: 72,
    size: 30,
    rotate: -30,
    d: 17,
    dx: 8,
    dy: -10,
    dr: -12,
    delay: -8,
  },
  { kind: "burst", x: 94, y: 86, size: 32, d: 15, dx: -6, dy: -8, dr: 20, delay: -2 },
];

const [rest = SHAPES.amoeba, ...breaths] = amoebaFrames();
const pathVars = Object.fromEntries(
  [rest, ...breaths].map((frame, i) => [`--amoeba-${i}`, `path("${frame}")`]),
);

// The box the amoeba is drawn in, and the Prompt's height: measured once mounted and again
// whenever either changes (a narrower screen, the display face loading in).
const root = useTemplateRef<HTMLElement>("root");
const text = useTemplateRef<HTMLElement>("text");
const width = ref(358);
const textHeight = ref(68);
let observer: ResizeObserver | null = null;

function measure() {
  if (root.value) width.value = root.value.getBoundingClientRect().width;
  if (text.value) textHeight.value = text.value.getBoundingClientRect().height;
}

onMounted(() => {
  measure();
  if (typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(([first, second]) => {
    for (const entry of [first, second]) {
      if (!entry) continue;
      if (entry.target === root.value) width.value = entry.contentRect.width;
      if (entry.target === text.value) textHeight.value = entry.contentRect.height;
    }
  });
  if (root.value) observer.observe(root.value);
  if (text.value) observer.observe(text.value);
});
onBeforeUnmount(() => observer?.disconnect());

const frame = computed(() => amoebaFrame(width.value, textHeight.value));

const style = computed(() => ({
  "--prompt-fill": `var(--${fill.value})`,
  "--prompt-ink": `var(--${ON_FILL[fill.value]})`,
  "--prompt-accent": `var(--${accent.value})`,
  "--calm-left": `${AMOEBA_CALM_INSET.left}%`,
  "--calm-right": `${AMOEBA_CALM_INSET.right}%`,
  paddingTop: `${frame.value.padTop}px`,
  paddingBottom: `${frame.value.padBottom}px`,
  ...pathVars,
}));
</script>

<template>
  <div
    ref="root"
    class="dr-prompt"
    :class="{ 'is-spicy': prompt.spicy }"
    :style="style"
    :data-still="prompt.spicy ? '' : undefined"
  >
    <svg
      v-for="(shape, i) in ACCENTS"
      :key="i"
      class="dr-prompt__accent"
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      data-decoration
      :style="{
        left: `${shape.x}%`,
        top: `${shape.y}%`,
        width: `${shape.size}px`,
        height: `${shape.size}px`,
        '--turn': `${shape.rotate ?? 0}deg`,
        '--d': `${shape.d}s`,
        '--dx': `${shape.dx}px`,
        '--dy': `${shape.dy}px`,
        '--dr': `${shape.dr}deg`,
        '--delay': `${shape.delay ?? 0}s`,
      }"
    >
      <AtomShape
        :kind="shape.kind"
        :fill="shape.coloured ? 'dr-prompt__accent-fill' : 'fill-ink'"
      />
    </svg>
    <svg
      class="dr-prompt__shape"
      viewBox="-50 -50 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-decoration
    >
      <path :d="rest" />
    </svg>
    <h1 ref="text" class="dr-prompt__text">{{ prompt.text }}</h1>
  </div>
</template>
