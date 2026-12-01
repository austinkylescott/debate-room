<script setup lang="ts">
// The reorder arrow: drawn in the disclosure marker's stroke (2.5, round caps), in currentColor.
defineProps<{ direction: "up" | "down" }>();
</script>

<template>
  <svg
    class="dr-arrow"
    :class="{ 'dr-arrow--down': direction === 'down' }"
    viewBox="0 0 20 20"
    aria-hidden="true"
  >
    <path d="M10 16V4M5 9l5-5 5 5" />
  </svg>
</template>
