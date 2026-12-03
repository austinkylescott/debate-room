<script setup lang="ts">
// The Preview: the poster for the night, for visitors while the Room is in Planning.
// Its one big shape is the dashed outer shell (people waiting), holding "This Room isn't
// open yet" in its calm centre, with one slow electron on it as the sign the page is live.
// Under it the Lineup reads as the bill: each Round's number in a ball-starburst badge, its
// Format glyph and a line on what the Format is, Middle Ground's Sides as a pair, and the
// Prompts at the title size. Surprise Prompts reach this page as placeholders with no text
// (previewLineup in room/lineup.ts), so they are only counted and sealed here.
// Styled by styles/components/preview.css.
import { computed, useId } from "vue";
import { FORMAT_GLYPH, SHAPES, shapeFill } from "../design/shapes";
import { FORMAT_BLURBS, FORMAT_NAMES, type PreviewRound } from "../room/lineup";
import ShapeIcon from "./ShapeIcon.vue";
import StarburstBadge from "./StarburstBadge.vue";

const props = defineProps<{
  rounds: PreviewRound[];
  /** The Host's nickname, when the view carries it. */
  host: string | null;
}>();

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const surprises = computed(() =>
  props.rounds.reduce((n, round) => n + round.prompts.filter((p) => p.surprise).length, 0),
);

/** "3 Rounds · 2 Surprises tonight": the bill's count, beside its heading, never inside it. */
const billCount = computed(() => {
  const rounds = plural(props.rounds.length, "Round", "Rounds");
  return surprises.value > 0
    ? `${rounds} · ${plural(surprises.value, "Surprise", "Surprises")} tonight`
    : rounds;
});

// Pink stays off the page, so its shapes never break the one-pink rule as the bill grows.
// The shell's electron is mustard; the Rounds' badges and glyphs step on from it.
const badgeFill = (index: number) => shapeFill(index + 1, { pinkOnScreen: true });
const glyphFill = (index: number) => shapeFill(index + 2, { pinkOnScreen: true });

/** The sparkle that seals a Surprise Prompt, in the shell's 100-box. */
const SPARKLE = SHAPES.sparkle;
const billHeading = useId();
</script>

<template>
  <div class="dr-preview">
    <div class="dr-poster">
      <svg class="dr-poster__drawing" viewBox="-60 -60 120 120" aria-hidden="true">
        <!-- Back-layer accents in the margins, clear of the shell and its calm centre. -->
        <g class="dr-poster__accents">
          <path :d="SPARKLE" transform="translate(-48 -46) scale(0.09)" class="is-sparkle" />
          <circle cx="50" cy="-50" r="1.6" />
          <circle cx="54" cy="-43" r="1" />
          <circle cx="-53" cy="47" r="1.4" />
          <path :d="SPARKLE" transform="translate(49 47) scale(0.06)" class="is-sparkle" />
        </g>
        <circle class="dr-poster__ring" r="50" />
        <g class="dr-poster__orbit">
          <circle class="dr-poster__electron" cx="35.36" cy="-35.36" r="5" />
        </g>
      </svg>
      <div class="dr-poster__calm">
        <p class="dr-poster__tag"><span class="dr-tag">Planning</span></p>
        <h1>This Room isn't open yet</h1>
      </div>
    </div>
    <p class="dr-poster__pulse">
      <svg class="dr-poster__pulse-dot" viewBox="-10 -10 20 20" aria-hidden="true">
        <circle r="6" />
      </svg>
      Watching for the Host to open the Room…
    </p>

    <p v-if="host" class="dr-poster__lead">
      <strong class="dr-poster__host" :title="host">{{ host }}</strong> is hosting a Debate Room: a
      discussion show for friends on a call. Each Round has its own Format, and every Prompt asks
      you to take a position.
    </p>
    <p v-else class="dr-poster__lead">
      This is a Debate Room: a discussion show for friends on a call. Each Round has its own Format,
      and every Prompt asks you to take a position.
    </p>
    <p class="dr-poster__lead">
      Keep this page open. When the Host opens the Room, it turns into Join by itself: pick a
      nickname and come in as a Participant or a Spectator.
    </p>

    <section class="dr-bill" :aria-labelledby="billHeading">
      <header class="dr-bill__header">
        <h2 :id="billHeading">The Lineup</h2>
        <p v-if="rounds.length > 0" class="dr-bill__count">{{ billCount }}</p>
      </header>
      <p v-if="rounds.length === 0" class="dr-bill__empty">
        The Host hasn't planned any Rounds yet.
      </p>
      <ol v-else class="dr-bill__rounds">
        <li
          v-for="(round, index) in rounds"
          :key="round.id"
          class="dr-bill__round dr-card dr-card--raised"
        >
          <header class="dr-bill__round-head">
            <span class="dr-bill__badge" aria-hidden="true">
              <StarburstBadge :value="index + 1" :fill="badgeFill(index)" :size="52" />
            </span>
            <h3 class="dr-card__title dr-bill__title">
              <span class="sr-only">Round {{ index + 1 }}: </span>
              {{ FORMAT_NAMES[round.setup.format] }}
            </h3>
            <ShapeIcon
              class="dr-bill__glyph"
              :name="FORMAT_GLYPH[round.setup.format]"
              :fill="glyphFill(index)"
              :size="44"
            />
          </header>
          <p class="dr-bill__blurb">{{ FORMAT_BLURBS[round.setup.format] }}</p>
          <p v-if="round.setup.format === 'middle-ground'" class="dr-bill__sides">
            <span class="dr-bill__side is-first" :title="round.setup.sides[0]">
              {{ round.setup.sides[0] }}
            </span>
            <span class="dr-bill__vs">&nbsp;vs&nbsp;</span>
            <span class="dr-bill__side is-second" :title="round.setup.sides[1]">
              {{ round.setup.sides[1] }}
            </span>
          </p>
          <p v-if="round.prompts.length === 0" class="dr-bill__empty">No Prompts yet.</p>
          <ol v-else class="dr-bill__prompts">
            <li
              v-for="prompt in round.prompts"
              :key="prompt.id"
              class="dr-bill__prompt"
              :class="{ 'is-surprise': prompt.surprise }"
            >
              <template v-if="!prompt.surprise">
                <span class="dr-bill__prompt-text">{{ prompt.text }}</span>
              </template>
              <template v-else>
                <svg class="dr-bill__seal" viewBox="-50 -50 100 100" aria-hidden="true">
                  <path :d="SPARKLE" />
                </svg>
                <span class="dr-bill__prompt-text">Surprise Prompt</span>
              </template>
            </li>
          </ol>
        </li>
      </ol>
    </section>
  </div>
</template>
