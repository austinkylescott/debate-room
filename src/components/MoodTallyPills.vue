<script setup lang="ts">
// A Mood tally in the Recap: one pill for each Mood picked, its emoji and how many. They go
// straight into the line that names them (RecapMoods), so there's no wrapper of their own.
import { moodOf, type MoodTally } from "../lib/recapCopy";

defineProps<{ tally: MoodTally }>();
</script>

<template>
  <span v-for="entry in tally" :key="entry.mood" class="dr-recap-moods__mood">
    <span role="img" :aria-label="moodOf(entry.mood).label">{{ moodOf(entry.mood).emoji }}</span>
    {{ entry.count }}
  </span>
</template>
