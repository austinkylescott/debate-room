<script setup lang="ts">
// The Ended screen's first view: the night as an end card (DESIGN.md "Shapes": the amoeba
// holds a Prompt). Its one big shape is the amoeba holding the night's standout Prompt (the
// one that changed the most minds), under a headline of what was played; a thank-you, the
// cast as electrons with their final Moods, one next step as the screen's primary, saving the
// Recap as the quiet second, and when it expires as a quiet last line. The log follows it.
import { computed } from "vue";
import { headline } from "../lib/recapCopy";
import { navigate } from "../lib/route";
import { endCard } from "../room/recap-card";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent } from "../room/room";
import Electron from "./Electron.vue";
import PromptAmoeba from "./PromptAmoeba.vue";
import RecapSave from "./RecapSave.vue";

const props = defineProps<{
  roomId: string;
  events: RecapEvent[];
  /** The viewer, marked in the cast; empty for a visitor. */
  youId: string;
  isHost: boolean;
  /** When the Recap goes, written out. */
  expiresOn: string;
}>();

// The Room has ended, so nothing in it is still running: no clock needed.
const summary = computed(() => summarizeRecap(props.events, 0));
const card = computed(() => endCard(summary.value));
const endedOn = computed(() => {
  const at = summary.value.endedAt;
  return at === null ? null : new Date(at).toLocaleDateString(undefined, { dateStyle: "long" });
});

const standoutNote = computed(() => {
  const standout = card.value.standout;
  if (!standout) return "";
  const n = standout.mindsChanged;
  if (n > 0) return `Changed the most minds · ${n} ${n === 1 ? "person" : "people"}`;
  return `Round ${standout.roundNumber} · Prompt ${standout.promptNumber}`;
});
</script>

<template>
  <section class="dr-card dr-end-card" aria-labelledby="end-card-title">
    <p class="dr-end-card__status"><span class="dr-tag">Ended</span></p>
    <h1 id="end-card-title" class="dr-end-card__title">This Room has ended</h1>
    <p class="dr-end-card__headline">{{ headline(card.counts) }}</p>

    <figure v-if="card.standout" class="dr-end-card__standout">
      <figcaption class="eyebrow">{{ standoutNote }}</figcaption>
      <PromptAmoeba
        as="p"
        :prompt="{ id: 'standout', text: card.standout.text, spicy: false }"
        :round-id="card.standout.roundId"
        :prompt-number="card.standout.promptNumber"
      />
    </figure>

    <p class="dr-end-card__thanks">
      {{
        isHost
          ? "Thanks for hosting. Here's how your night went."
          : "Thanks for coming. Here's how the night went."
      }}
    </p>

    <ul v-if="card.cast.length > 0" class="dr-end-card__cast" aria-label="The cast">
      <li v-for="person in card.cast" :key="person.personId">
        <Electron
          :name="person.nickname"
          :mood="person.mood"
          :you="person.personId === youId"
          :role="person.isHost"
        />
      </li>
    </ul>

    <div class="dr-end-card__next">
      <button type="button" class="primary" @click="navigate('/')">
        {{ isHost ? "Run another night" : "Start your own Room" }}
      </button>
      <RecapSave :room-id="roomId" :events="events" :summary="summary" :ended-on="endedOn" />
      <p class="dr-end-card__expiry">The Recap stays here until {{ expiresOn }}.</p>
    </div>
  </section>
</template>
