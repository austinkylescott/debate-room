<script setup lang="ts">
// A line saying the page is watching for something and will change by itself (the Preview
// waiting for the Room to open, a full Room's door waiting for a place), led by one still
// mustard electron. Styled by styles/components/pulse.css.
</script>

<template>
  <p class="dr-pulse">
    <svg class="dr-pulse__dot" viewBox="-10 -10 20 20" aria-hidden="true">
      <circle r="6" />
    </svg>
    <slot />
  </p>
</template>
