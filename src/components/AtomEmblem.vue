<script setup lang="ts">
// The Debate Room emblem (GLYPHS.atom): an ink nucleus, three dashed orbits and an
// electron on each. Small in the app bar beside the wordmark; large as the hero on the
// front door and the edge states, where it turns slowly unless motion is reduced.
// Decorative unless given a `label`. Styled by styles/components/wordmark.css.
import ShapeIcon from "./ShapeIcon.vue";

const SIZES = { bar: 40, hero: 160 } as const;

withDefaults(defineProps<{ size?: keyof typeof SIZES; label?: string }>(), {
  size: "bar",
  label: undefined,
});
</script>

<template>
  <ShapeIcon
    name="atom"
    class="dr-emblem"
    :class="`dr-emblem--${size}`"
    :size="SIZES[size]"
    :label="label"
  />
</template>
