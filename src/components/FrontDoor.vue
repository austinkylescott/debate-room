<script setup lang="ts">
// The front door on a laptop (#102): the screen's card (Home, Join, the Preview, an edge
// state) and, beside it from 1024px, the emblem and how a night goes in three steps,
// Lineup → Round → Recap, hung off a dashed spine like the Lineup's running order. Under
// 1024px only the card shows: one column, as on a phone. Styled by
// styles/components/front-door.css.
import { useId } from "vue";
import { shapeFill } from "../design/shapes";
import AtomEmblem from "./AtomEmblem.vue";
import StarburstBadge from "./StarburstBadge.vue";

const headingId = useId();

const STEPS = [
  { name: "Lineup", text: "The Host plans the night: Rounds of Prompts in a running order." },
  {
    name: "Round",
    text: "Everyone takes a position on each Prompt, hidden until the reveal. Then you talk it out on your own call, one at a time on the Floor.",
  },
  {
    name: "Recap",
    text: "When the Room ends, look back at who changed their mind and which Prompt stirred the most Moods.",
  },
] as const;
</script>

<template>
  <div class="dr-front">
    <div class="dr-front__main">
      <slot />
    </div>
    <aside class="dr-front__aside" :aria-labelledby="headingId">
      <AtomEmblem size="hero" class="dr-front__emblem" />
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
