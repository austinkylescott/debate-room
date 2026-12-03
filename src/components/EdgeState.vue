<script setup lang="ts">
// An edge state (no Room here, removed, connecting, no such page): one motif with a job,
// a heading, a sentence on what happened and the next step. The motif is a big drawing
// from the shape vocabulary, so it is the screen's one big shape. Styled by
// styles/components/edge.css.
import type { GlyphName } from "../design/shapes";
import ShapeIcon from "./ShapeIcon.vue";

defineProps<{ motif?: GlyphName; heading?: string }>();
</script>

<template>
  <section class="dr-card dr-edge">
    <slot name="motif">
      <ShapeIcon v-if="motif" :name="motif" :size="160" class="dr-edge__motif" />
    </slot>
    <h1 v-if="heading">{{ heading }}</h1>
    <slot />
  </section>
</template>
