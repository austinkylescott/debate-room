<script setup lang="ts">
// One Prompt's Moods in the Recap, inline: only the Moods people picked, most first (the
// Check-in tally once it has closed), who felt what in order, and any Mood that came right
// before someone changed where they stood (which tells that move: RecapPanel leaves it out).
// Your own lines carry the you star. Spectators' Moods are tallied on a line of their own.
import { computed } from "vue";
import { moodLine, moodOf, promptMoods, spectatorTally } from "../lib/recapCopy";
import type { RecapPrompt } from "../room/recap";
import YouMark from "./YouMark.vue";

const props = defineProps<{ prompt: RecapPrompt; youId?: string }>();

const tally = computed(() => promptMoods(props.prompt));
const spectators = computed(() => spectatorTally(props.prompt));
const moods = computed(() => props.prompt.moods);
const noMood = computed(() => moods.value.checkIn?.tally.noMood ?? 0);
const yours = (personId: string) => !!props.youId && personId === props.youId;
</script>

<template>
  <div v-if="tally.length > 0 || noMood > 0 || spectators.length > 0" class="dr-recap-moods">
    <p v-if="tally.length > 0 || noMood > 0" class="dr-recap-moods__tally">
      <span class="dr-recap-moods__key">{{ moods.checkIn ? "Check-in" : "Moods" }}</span>
      <span v-for="entry in tally" :key="entry.mood" class="dr-recap-moods__mood">
        <span role="img" :aria-label="moodOf(entry.mood).label">{{
          moodOf(entry.mood).emoji
        }}</span>
        {{ entry.count }}
      </span>
      <span v-if="noMood > 0" class="dr-recap-moods__mood muted">no Mood {{ noMood }}</span>
    </p>
    <ul v-if="moods.timelines.length > 0" class="dr-recap__lines dr-recap-moods__timelines">
      <li
        v-for="timeline in moods.timelines"
        :key="timeline.personId"
        :class="{ 'is-yours': yours(timeline.personId) }"
      >
        <YouMark v-if="yours(timeline.personId)" />
        <span class="dr-recap__name" :title="timeline.nickname">{{ timeline.nickname }}</span>
        <span v-for="(change, i) in timeline.changes" :key="i" class="dr-recap-moods__change">
          <span v-if="i > 0" aria-hidden="true">→</span>
          <span role="img" :aria-label="moodOf(change.mood).label">{{
            moodOf(change.mood).emoji
          }}</span>
        </span>
      </li>
    </ul>
    <ul v-if="moods.links.length > 0" class="dr-recap__lines">
      <li v-for="(link, i) in moods.links" :key="i" :class="{ 'is-yours': yours(link.personId) }">
        <YouMark v-if="yours(link.personId)" />{{ link.nickname }} {{ moodLine(link) }}
      </li>
    </ul>
    <p v-if="spectators.length > 0" class="dr-recap-moods__tally dr-recap-moods__spectators">
      <span class="dr-recap-moods__key">Spectators</span>
      <span v-for="entry in spectators" :key="entry.mood" class="dr-recap-moods__mood">
        <span role="img" :aria-label="moodOf(entry.mood).label">{{
          moodOf(entry.mood).emoji
        }}</span>
        {{ entry.count }}
      </span>
    </p>
  </div>
</template>
