<script setup lang="ts">
// The Host's Up next card between Rounds: the Round "Start the Round" starts, who's in and
// whether you're Playing it ("4 in · 1 watching · you're not Playing"), the Playing choice,
// the screen's one primary, and the speaking timer for the Floor. When the Lineup has no
// Round left, it says so and points to the Lineup.
import { computed } from "vue";
import { FORMAT_NAMES, type Round } from "../room/lineup";
import type { Intent, View } from "../room/room";
import ChoiceCheckbox from "./ChoiceCheckbox.vue";
import SpeakingTimerField from "./SpeakingTimerField.vue";

const props = defineProps<{
  view: View;
  /** The Round up next, and its number in the Lineup. */
  next: { round: Round; number: number } | null;
  personId: string;
  headingLevel: "h1" | "h2";
}>();
const playing = defineModel<boolean>("playing", { required: true });
const emit = defineEmits<{ send: [intent: Intent] }>();

/** Whether the Host is the Center of the next Round, and so has to be Playing it. */
const isCenter = computed(() => {
  const setup = props.next?.round.setup;
  return setup?.format === "surrounded" && setup.centerId === props.personId;
});
const promptCount = computed(() => props.next?.round.prompts.length ?? 0);
/** Who'll be there when it starts, in the Waiting Room's own counts. */
const whoIsIn = computed(() => {
  const people = props.view.waitingRoom?.people.length ?? 0;
  const watching = props.view.waitingRoom?.spectators.length ?? 0;
  return [
    `${people} in`,
    watching ? `${watching} watching` : null,
    playing.value || isCenter.value ? "you're Playing" : "you're not Playing",
  ]
    .filter(Boolean)
    .join(" · ");
});
</script>

<template>
  <section class="dr-card dr-up-next">
    <template v-if="next">
      <component :is="headingLevel">Up next: Round {{ next.number }}</component>
      <p>
        {{ FORMAT_NAMES[next.round.setup.format] }} · {{ promptCount }}
        {{ promptCount === 1 ? "Prompt" : "Prompts" }}
      </p>
      <p class="dr-up-next__who">{{ whoIsIn }}</p>
      <form
        class="stack"
        @submit.prevent="emit('send', { type: 'start-round', hostPlaying: playing })"
      >
        <ChoiceCheckbox v-model:checked="playing">I'm Playing this Round</ChoiceCheckbox>
        <p v-if="isCenter" class="muted small">
          You're this Round's Center, so you need to be Playing it.
        </p>
        <p v-else class="muted small">
          If you're not Playing, you'll see where people are leaning before the reveal.
        </p>
        <button class="primary" type="submit">Start the Round</button>
      </form>
    </template>
    <template v-else>
      <component :is="headingLevel">No Rounds left to play</component>
      <p class="muted">Add a Round in the Lineup below to keep going.</p>
    </template>
    <SpeakingTimerField
      v-if="view.floor"
      class="dr-up-next__timer"
      :seconds="view.floor.timerSeconds"
      @send="(intent: Intent) => emit('send', intent)"
    />
  </section>
</template>
