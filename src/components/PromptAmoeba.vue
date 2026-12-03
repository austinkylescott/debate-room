<script setup lang="ts">
// The Prompt on every Format's Stage, held in the amoeba (DESIGN.md "Shapes"). Three layers:
// a few small accents drifting behind, the amoeba breathing, and the Prompt in its calm
// centre, which never moves. The amoeba is drawn around the Prompt: it measures the text
// and grows to keep every line inside the calm centre (design/promptAmoeba.ts). A very long
// Prompt, or one with a word too long for the calm centre, steps down a type size first. Its
// fill varies by Prompt and is never the spark. A Spicy Prompt is set in Jost 700 and the
// shapes hold still, so it reads as serious, not mocked.
import { computed, onMounted, ref, useTemplateRef, watch } from "vue";
import {
  AMOEBA_CALM_INSET,
  amoebaFrame,
  amoebaFrames,
  fitPromptType,
  PROMPT_ACCENTS,
  PROMPT_TYPE_STEPS,
  promptAccentFill,
  promptFill,
} from "../design/promptAmoeba";
import { ON_FILL, SHAPES, type ShapeFill } from "../design/shapes";
import { useMeasured } from "../lib/useMeasured";
import AtomShape from "./AtomShape.vue";

const props = defineProps<{
  prompt: { id: string; text: string; spicy: boolean };
  /** Where the Prompt is played, which picks its fill. */
  roundId: string;
  promptNumber: number;
  /** A neighbouring big shape's fixed fill, for the amoeba to step around. */
  avoid?: readonly ShapeFill[];
  /** The Prompt's element: the Stage's heading, or a quote under another heading (the Recap). */
  as?: "h1" | "p";
}>();

const place = computed(() => ({ roundId: props.roundId, promptNumber: props.promptNumber }));
const fill = computed(() => promptFill(place.value, { avoid: props.avoid ?? [] }));
const accent = computed(() => promptAccentFill(place.value, { avoid: props.avoid ?? [] }));

const [rest = SHAPES.amoeba, ...breaths] = amoebaFrames();
const pathVars = Object.fromEntries(
  [rest, ...breaths].map((frame, i) => [`--amoeba-${i}`, `path("${frame}")`]),
);

// The box the amoeba is drawn in, and the Prompt's height.
const root = useTemplateRef<HTMLElement>("root");
const text = useTemplateRef<HTMLElement>("text");
const { width } = useMeasured(root, { width: 358, height: 0 });
const { height: textHeight } = useMeasured(text, { width: 0, height: 68 });

// The Prompt's type step: tried at each size on the heading itself, then handed back to Vue.
const type = ref<{ size: number; lineHeight: number; breakWords: boolean }>({
  ...PROMPT_TYPE_STEPS[0],
  breakWords: false,
});

function fit() {
  const heading = text.value;
  if (!heading) return;
  const kept = heading.style.cssText;
  type.value = fitPromptType((size) => {
    const step = PROMPT_TYPE_STEPS.find((s) => s.size === size) ?? PROMPT_TYPE_STEPS[0];
    heading.style.fontSize = `${step.size}px`;
    heading.style.lineHeight = `${step.lineHeight}px`;
    heading.style.overflowWrap = "normal";
    const lines = Math.round(heading.getBoundingClientRect().height / step.lineHeight);
    return { lines, overflows: heading.scrollWidth > heading.clientWidth + 1 };
  });
  heading.style.cssText = kept;
}

onMounted(() => {
  fit();
  // The display face may load after the first fit, and changes every word's width.
  void document.fonts?.ready.then(fit);
});
watch([width, () => props.prompt.text, () => props.prompt.spicy], fit, { flush: "post" });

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

// The Prompt size itself comes from the stylesheet; only a smaller step is set here.
const textStyle = computed(() =>
  type.value.size === PROMPT_TYPE_STEPS[0].size
    ? {}
    : { fontSize: `${type.value.size}px`, lineHeight: `${type.value.lineHeight}px` },
);
</script>

<template>
  <div ref="root" class="dr-prompt" :class="{ 'is-spicy': prompt.spicy }" :style="style">
    <svg
      v-for="(shape, i) in PROMPT_ACCENTS"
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
    <component
      :is="as ?? 'h1'"
      ref="text"
      class="dr-prompt__text"
      :class="{ 'is-breaking': type.breakWords }"
      :style="textStyle"
    >
      {{ prompt.text }}
    </component>
  </div>
</template>
