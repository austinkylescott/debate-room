<script setup lang="ts">
// A next step that goes Home ("Create a Room", "Start your own Room"): a pill that is a real
// link, so it opens in a new tab too. Secondary by default; `primary` when it is the screen's
// one next step (the Recap's end card), and then it takes the primary's spark.
import { goHome } from "../lib/route";

defineProps<{ primary?: boolean }>();
</script>

<template>
  <a class="dr-pill" :class="{ primary }" href="/" @click="goHome"><slot /></a>
</template>
