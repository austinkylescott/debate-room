<script setup lang="ts">
// A Spectrum Prompt's summary card, in the notch language the Stage's orbit speaks: a static
// row of the five notches (leaf poles at the ends in the pole fills, ball starbursts between),
// each with how many people were nearest it when they locked in and at the end. Your own notch
// at the end is the you star: in place of its starburst, or on a pole's rim. Counts are words and numbers, so it reads without colour.
// Shown on the Stage once a Prompt ends. (The Recap leads each Prompt with its atom instead.)
import { computed } from "vue";
import { type Distribution, nearestNotch, SPECTRUM_NOTCHES } from "../room/spectrum";
import AtomShape from "./AtomShape.vue";
import ShapeGlyph from "./ShapeGlyph.vue";
import ShapeIcon from "./ShapeIcon.vue";

const props = defineProps<{
  before: Distribution;
  after: Distribution;
  /** Where the viewer ended up, or null if they weren't placed (or aren't in the Room). */
  yours?: number | null;
}>();

const yourNotch = computed(() => (props.yours == null ? null : nearestNotch(props.yours)));
const last = SPECTRUM_NOTCHES.length - 1;
const pole = (i: number) => (i === 0 ? "disagree" : i === last ? "agree" : null);
</script>

<template>
  <figure class="dr-notch-row">
    <figcaption class="dr-notch-row__key">
      Locked in <span aria-hidden="true">→</span><span class="sr-only">, then</span> at the end
    </figcaption>
    <ol class="dr-notch-row__notches">
      <li
        v-for="(notch, i) in SPECTRUM_NOTCHES"
        :key="notch.value"
        class="dr-notch-row__notch"
        :class="{ 'is-yours': yourNotch === i }"
      >
        <span class="dr-notch-row__mark">
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <circle class="dr-notch-row__ground" r="48" />
            <g v-if="pole(i)" transform="scale(0.8)">
              <AtomShape kind="leaf-spine" :fill="`dr-notch-row__leaf is-${pole(i)}`" />
            </g>
            <ShapeGlyph v-else-if="yourNotch === i" name="you" :size="80" />
            <g v-else transform="scale(0.62)"><AtomShape kind="burst" /></g>
          </svg>
          <ShapeIcon
            v-if="yourNotch === i && pole(i)"
            class="dr-notch-row__you"
            name="you"
            :size="18"
          />
        </span>
        <span class="dr-notch-row__label">{{ notch.label }}</span>
        <span class="dr-notch-row__counts">
          <span class="sr-only">: {{ before[i] }} locked in, {{ after[i] }} at the end</span>
          <span aria-hidden="true">
            <span class="dr-notch-row__before">{{ before[i] }}</span>
            →
            <span class="dr-notch-row__after">{{ after[i] }}</span>
          </span>
        </span>
        <span v-if="yourNotch === i" class="sr-only">. You ended here.</span>
      </li>
    </ol>
  </figure>
</template>
