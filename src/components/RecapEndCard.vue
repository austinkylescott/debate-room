<script setup lang="ts">
// The Ended screen's first view: the night as an end card (DESIGN.md "The Recap"). Its one big
// shape is the amoeba holding the night's standout Prompt (the one that changed the most
// minds), under the headline of what was played and a warm thank-you, with why it stands out
// said under it. Then the cast as electrons with their final Moods, one next step as the
// screen's primary (a real link Home), saving the Recap as the quiet second, and when it
// expires as a quiet last line. The Recap, Prompt by Prompt, follows it.
import { computed } from "vue";
import { headline, standoutReason } from "../lib/recapCopy";
import { endCard } from "../room/recap-card";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent } from "../room/room";
import Electron from "./Electron.vue";
import HomeLink from "./HomeLink.vue";
import PromptAmoeba from "./PromptAmoeba.vue";
import RecapSave from "./RecapSave.vue";
import YouMark from "./YouMark.vue";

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
</script>

<template>
  <section class="dr-card dr-end-card" aria-labelledby="end-card-title">
    <h1 id="end-card-title" class="dr-end-card__title">This Room has ended</h1>
    <p class="dr-end-card__headline">{{ headline(card.counts) }}</p>
    <p class="dr-end-card__thanks">
      {{
        isHost
          ? "Thanks for hosting. Here's how your night went."
          : "Thanks for coming. Here's how the night went."
      }}
    </p>

    <figure v-if="card.standout" class="dr-end-card__standout">
      <PromptAmoeba
        as="p"
        :prompt="{ id: 'standout', text: card.standout.text, spicy: false }"
        :round-id="card.standout.roundId"
        :prompt-number="card.standout.promptNumber"
      />
      <figcaption class="dr-end-card__reason">{{ standoutReason(card.standout) }}</figcaption>
    </figure>

    <ul v-if="card.cast.length > 0" class="dr-end-card__cast" aria-label="The cast">
      <li v-for="person in card.cast" :key="person.personId" class="dr-end-card__person">
        <Electron :name="person.nickname" :mood="person.mood" />
        <YouMark v-if="person.personId === youId" class="dr-end-card__you" />
        <span v-if="person.isHost" class="dr-end-card__role">Host</span>
      </li>
    </ul>

    <div class="dr-end-card__next">
      <HomeLink primary>{{ isHost ? "Run another night" : "Start your own Room" }}</HomeLink>
      <RecapSave :room-id="roomId" :events="events" :summary="summary" :ended-on="endedOn" />
      <p class="dr-end-card__expiry">The Recap stays here until {{ expiresOn }}.</p>
    </div>
  </section>
</template>
