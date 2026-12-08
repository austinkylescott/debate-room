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
    <svg class="dr-home-hero__accents" viewBox="-150 -80 300 160" aria-hidden="true">
      <path
        :d="SHAPES.boomerang"
        transform="translate(-122 -34) rotate(-18) scale(0.4)"
        class="is-boomerang"
      />
      <path :d="SHAPES.sparkle" transform="translate(-112 42) scale(0.18)" class="is-sparkle" />
      <circle cx="-134" cy="8" r="3" />
      <circle cx="-98" cy="-62" r="2.5" />
      <ShapeGlyph name="badge" fill="sky" :x="122" :y="-30" :size="32" />
      <path :d="SHAPES.sparkle" transform="translate(116 46) scale(0.14)" class="is-sparkle" />
      <circle cx="138" cy="10" r="3.5" />
      <circle cx="104" cy="-64" r="2" />
    </svg>
    <AtomEmblem size="hero" class="dr-home-hero__emblem" />
  </div>
</template>
