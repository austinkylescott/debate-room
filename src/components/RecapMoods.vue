<script setup lang="ts">
// One Prompt's Moods in the Recap, inline: only the Moods people picked, most first (the
// Check-in tally once it has closed), who felt what and when, and any Mood that came right
// before someone changed where they stood. Times are from the Prompt's start. Your own
// lines carry the you star.
import { computed } from "vue";
import { duration, moodOf, notchLabel, promptMoods } from "../lib/recapCopy";
import type { RecapPrompt } from "../room/recap";
import type { MoodLink } from "../room/recap-moods";
import YouMark from "./YouMark.vue";

const props = defineProps<{ prompt: RecapPrompt; youId?: string }>();

const tally = computed(() => promptMoods(props.prompt));
const moods = computed(() => props.prompt.moods);
const noMood = computed(() => moods.value.checkIn?.tally.noMood ?? 0);
const since = (at: number) => duration(at - props.prompt.startedAt);

/** What the person did after the Mood change, e.g. "moved from Disagree to Neutral". */
function didNext(link: MoodLink): string {
  const first = link.changes[0]!;
  const last = link.changes.at(-1)!;
  if (first.kind === "moved" && last.kind === "moved") {
    const from = notchLabel(first.from);
    const to = notchLabel(last.to);
    return from === to ? `moved, then came back to ${to}` : `moved from ${from} to ${to}`;
  }
  return link.changes.map(describe).join(", then ");
}

function describe(change: MoodLink["changes"][number]): string {
  if (change.kind === "moved") return `moved to ${notchLabel(change.to)}`;
  if (change.kind === "stepped-in") return "stepped into the middle";
  return `stepped back to ${change.side}`;
}
</script>

<template>
  <div v-if="tally.length > 0 || noMood > 0" class="dr-recap-moods">
    <p class="dr-recap-moods__tally">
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
        :class="{ 'is-yours': timeline.personId === youId }"
      >
        <YouMark v-if="timeline.personId === youId" />
        <span class="dr-recap__name" :title="timeline.nickname">{{ timeline.nickname }}</span>
        <span v-for="(change, i) in timeline.changes" :key="i" class="dr-recap-moods__change">
          <span v-if="i > 0" aria-hidden="true">→</span>
          <span role="img" :aria-label="moodOf(change.mood).label">{{
            moodOf(change.mood).emoji
          }}</span>
          <span class="muted">at {{ since(change.at) }}</span>
        </span>
      </li>
    </ul>
    <ul v-if="moods.links.length > 0" class="dr-recap__lines">
      <li
        v-for="(link, i) in moods.links"
        :key="i"
        :class="{ 'is-yours': link.personId === youId }"
      >
        <YouMark v-if="link.personId === youId" />
        {{ link.nickname }} went {{ moodOf(link.mood).emoji }}, then {{ didNext(link) }}
      </li>
    </ul>
  </div>
</template>
