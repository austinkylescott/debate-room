<script setup lang="ts">
// A next step that goes Home ("Create a Room", "Start your own Room"): a secondary pill
// that is a real link, so it opens in a new tab too.
import { goHome } from "../lib/route";
</script>

<template>
  <a class="dr-pill" href="/" @click="goHome"><slot /></a>
</template>
