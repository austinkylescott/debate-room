<script setup lang="ts">
// The front door on a laptop (#102): the screen's card (Home, Join, the Preview, an edge
// state) and, beside it from 1024px, how a night goes in three steps,
// Lineup → Round → Recap, hung off a dashed spine like the Lineup's running order. Under
// 1024px only the card shows: one column, as on a phone. Styled by
// styles/components/front-door.css.
import { useId } from "vue";
import { shapeFill } from "../design/shapes";
import StarburstBadge from "./StarburstBadge.vue";

const headingId = useId();

const STEPS = [
  { name: "Lineup", text: "The Host lines up the night: Rounds of Prompts, in running order." },
  {
    name: "Round",
    text: "Everyone Playing picks where they stand on each Prompt, hidden until the reveal. Then you talk it out on your own call, and whoever has the Floor speaks.",
  },
  {
    name: "Recap",
    text: "The Recap follows the night as it goes: who moved, and which Prompt stirred the most Moods. Save it when you're done.",
  },
] as const;
</script>

<template>
  <div class="dr-front">
    <div class="dr-front__main">
      <slot />
    </div>
    <aside class="dr-front__aside" :aria-labelledby="headingId">
      <h2 :id="headingId" class="dr-front__title">How a night goes</h2>
      <ol class="dr-front__steps">
        <li v-for="(step, i) in STEPS" :key="step.name" class="dr-front__step">
          <span class="dr-front__badge" aria-hidden="true">
            <StarburstBadge
              :value="i + 1"
              :fill="shapeFill(i, { pinkOnScreen: true })"
              :size="40"
            />
          </span>
          <h3 class="dr-front__name">{{ step.name }}</h3>
          <p class="dr-front__text">{{ step.text }}</p>
        </li>
      </ol>
    </aside>
  </div>
</template>
