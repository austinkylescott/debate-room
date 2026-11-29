<script setup lang="ts">
// One glyph from the Atomic vocabulary (design/shapes.ts GLYPHS), drawn inside an SVG:
// a Format glyph, ring and dot, the dashed shell, the badge or the you star. Each part
// is painted by its job; the "fill" parts take the shape's varying fill (DESIGN.md
// "Shapes": a shape's job is fixed, its fill varies). Styled by styles/components/shapes.css.
import { computed } from "vue";
import { GLYPHS, type GlyphName, type ShapeFill } from "../design/shapes";

const props = withDefaults(
  defineProps<{
    name: GlyphName;
    fill?: ShapeFill;
    /** Centre and size, in the surrounding drawing's units. */
    x?: number;
    y?: number;
    size?: number;
  }>(),
  { fill: "mustard", x: 0, y: 0, size: 100 },
);

const transform = computed(
  () =>
    `translate(${props.x.toFixed(2)} ${props.y.toFixed(2)}) scale(${(props.size / 100).toFixed(4)})`,
);
</script>

<template>
  <g class="dr-glyph" :class="[`dr-glyph--${name}`, `is-${fill}`]" :transform="transform">
    <path v-for="(part, i) in GLYPHS[name]" :key="i" :d="part.d" :data-paint="part.paint" />
  </g>
</template>
