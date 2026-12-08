<script setup lang="ts">
// Home's one big shape (#104): the large atom emblem, with small back-layer accents in the
// margins either side of it (a boomerang, a ball starburst, a sparkle and a few dots), clear
// of the emblem and of every line of text. Decorative. Styled by styles/components/home.css.
import { SHAPES } from "../design/shapes";
import AtomEmblem from "./AtomEmblem.vue";
import ShapeGlyph from "./ShapeGlyph.vue";
</script>

<template>
  <div class="dr-home-hero">
    <svg class="dr-home-hero__accents" viewBox="-150 -52 300 104" aria-hidden="true">
      <path
        :d="SHAPES.boomerang"
        transform="translate(-118 -20) rotate(-18) scale(0.34)"
        class="is-boomerang"
      />
      <path :d="SHAPES.sparkle" transform="translate(-104 28) scale(0.18)" class="is-sparkle" />
      <circle cx="-138" cy="14" r="3" />
      <ShapeGlyph name="badge" fill="sky" :x="118" :y="-18" :size="30" />
      <path :d="SHAPES.sparkle" transform="translate(108 30) scale(0.14)" class="is-sparkle" />
      <circle cx="138" cy="8" r="3.5" />
    </svg>
    <AtomEmblem size="hero" class="dr-home-hero__emblem" />
  </div>
</template>
