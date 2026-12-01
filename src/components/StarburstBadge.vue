<script setup lang="ts">
// The ball-starburst badge: a Round number or a count in the calm centre of a ball-tipped
// starburst. The number is HTML in the shape's on- token, at 12px or more whatever the
// badge's size, so it never crosses a spoke (the Calm Centre Rule).
import { computed } from "vue";
import { BADGE_CALM, ON_FILL, type ShapeFill } from "../design/shapes";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = withDefaults(
  defineProps<{
    value: string | number;
    fill?: ShapeFill;
    /** Its width and height, in px. At least 40, so a 12px number fits its calm centre. */
    size?: number;
    /** What the number counts ("Round 2", "3 votes to remove"), for screen readers. */
    label?: string;
  }>(),
  { fill: "mustard", size: 48, label: undefined },
);

const box = computed(() => Math.max(props.size, 40));
/** The calm centre's diameter in px; the number fits inside at up to 45% of the badge. */
const calm = computed(() => (box.value * BADGE_CALM * 2) / 100);
const fontSize = computed(() => Math.max(12, Math.round(calm.value * 0.5)));
</script>

<template>
  <span
    class="dr-badge"
    :style="{
      width: `${box}px`,
      height: `${box}px`,
      '--dr-badge-text': `var(--${ON_FILL[fill]})`,
      '--dr-badge-calm': `${calm}px`,
      fontSize: `${fontSize}px`,
    }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
  >
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <ShapeGlyph name="badge" :fill="fill" />
    </svg>
    <span class="dr-badge__value" :aria-hidden="label ? 'true' : undefined">{{ value }}</span>
  </span>
</template>
