<script setup lang="ts">
// How a night goes, in three steps, Lineup → Round → Recap, hung off a dashed spine on
// ball-starburst numbers like the Lineup's running order (#102). Laptop only (from 1024px):
// beside the front door's card (FrontDoor.vue), and beside a Participant's or Spectator's
// green room between Rounds (RoomPage.vue). Styled by styles/components/front-door.css.
import { useId } from "vue";
import { shapeFill } from "../design/shapes";
import StarburstBadge from "./StarburstBadge.vue";

const headingId = useId();

const STEPS = [
  { name: "Lineup", text: "The Host lines up the night: Rounds of Prompts, in running order." },
  {
    name: "Round",
    text: "Each Round runs in a Format over one or more Prompts. Everyone Playing takes part on the Stage, then you talk it out on your own call, and whoever has the Floor speaks.",
  },
  {
    name: "Recap",
    text: "The Recap follows the night as it goes: who moved, and which Prompt stirred the most Moods. Save it when you're done.",
  },
] as const;
</script>

<template>
  <aside class="dr-night" :aria-labelledby="headingId">
    <h2 :id="headingId" class="dr-night__title">How a night goes</h2>
    <ol class="dr-night__steps">
      <li v-for="(step, i) in STEPS" :key="step.name" class="dr-night__step">
        <span class="dr-night__badge" aria-hidden="true">
          <StarburstBadge :value="i + 1" :fill="shapeFill(i, { pinkOnScreen: true })" :size="40" />
        </span>
        <h3 class="dr-night__name">{{ step.name }}</h3>
        <p class="dr-night__text">{{ step.text }}</p>
      </li>
    </ol>
  </aside>
</template>
