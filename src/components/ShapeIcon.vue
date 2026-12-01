<script setup lang="ts">
// A glyph from the Atomic vocabulary as its own small picture, for use anywhere outside
// a diagram: a Format glyph in the Lineup, the Preview, a select item or the Recap; the
// dashed shell beside people waiting. Decorative unless given a `label`, which names it.
import { type GlyphName, type ShapeFill } from "../design/shapes";
import ShapeGlyph from "./ShapeGlyph.vue";

withDefaults(
  defineProps<{
    name: GlyphName;
    fill?: ShapeFill;
    /** Its width and height, in px. */
    size?: number;
    /** What it means, when nothing beside it says so. */
    label?: string;
  }>(),
  { fill: "mustard", size: 32, label: undefined },
);
</script>

<template>
  <svg
    class="dr-shape-icon"
    viewBox="-50 -50 100 100"
    :width="size"
    :height="size"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <ShapeGlyph :name="name" :fill="fill" />
  </svg>
</template>
