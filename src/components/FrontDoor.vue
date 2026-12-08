<script setup lang="ts">
// The front door on a laptop (#102): the screen's card (Home, Join, the Preview, an edge
// state) and, beside it from 1024px, how a night goes (NightSteps.vue). Under 1024px only
// the card shows: one column, as on a phone. Styled by styles/components/front-door.css.
import NightSteps from "./NightSteps.vue";
</script>

<template>
  <div class="dr-front">
    <div class="dr-front__main">
      <slot />
    </div>
    <NightSteps />
  </div>
</template>
