<script setup lang="ts">
// The Host's Start card between Rounds: the Round "Start the Round" starts and whether
// you're Playing it, the Playing choice, the speaking timer for the Floor, then the screen's
// one primary. Before Round 1 it sits under the people, so it says who's in ("Up next:
// Round 1", "4 in · 1 watching · you're not Playing"). After that it leads the page above
// the green room, which already says what's up next and who's in, so it carries only the new
// facts under an action heading ("Start Round 2", "Middle Ground · 1 Prompt · you're not
// Playing"). When the Lineup has no Round left, it says so and points to the Lineup; once a
// Round has been played that is the end of the night, and it leads with End the Room.
import { computed, ref } from "vue";
import { usePrefersReducedMotion } from "../lib/reducedMotion";
import { useMoveState, useRestoreFocus } from "../lib/surviveMove";
import { FORMAT_NAMES, type Round } from "../room/lineup";
import type { Intent, View } from "../room/room";
import ChoiceCheckbox from "./ChoiceCheckbox.vue";
import SpeakingTimerField from "./SpeakingTimerField.vue";

const props = defineProps<{
  view: View;
  /** The Round up next, and its number in the order Rounds are played. */
  next: { round: Round; number: number } | null;
  personId: string;
  headingLevel: "h1" | "h2";
  /** The heading's id, for the link that jumps to it (before Round 1, on a phone). */
  headingId?: string;
}>();
const playing = defineModel<boolean>("playing", { required: true });
const emit = defineEmits<{ send: [intent: Intent]; endRoom: [] }>();

// Before Round 1 this card sits in another zone on a laptop than on a phone, so it is mounted
// anew when the window crosses 1024px: focus is put back where it was.
const root = ref<HTMLElement | null>(null);
useRestoreFocus(root, useMoveState().upNext);

const heading = ref<HTMLElement | null>(null);
const reducedMotion = usePrefersReducedMotion();
/** Brings the card into view and gives its heading focus: the jump from the top of a phone. */
function jumpTo() {
  root.value?.scrollIntoView?.({
    block: "start",
    behavior: reducedMotion.value ? "auto" : "smooth",
  });
  heading.value?.focus({ preventScroll: true });
}
defineExpose({ jumpTo });

/** Whether the Host is the Center of the next Round, and so has to be Playing it. */
const isCenter = computed(() => {
  const setup = props.next?.round.setup;
  return setup?.format === "surrounded" && setup.centerId === props.personId;
});
const firstRound = computed(() => props.view.roundsPlayed === 0);
const promptCount = computed(() => props.next?.round.prompts.length ?? 0);
const youPlaying = computed(() =>
  playing.value || isCenter.value ? "you're Playing" : "you're not Playing",
);
/** Before Round 1: who's in and whether you're Playing, in the Waiting Room's own counts. */
const whoIsIn = computed(() => {
  const people = props.view.waitingRoom?.people.length ?? 0;
  const watching = props.view.waitingRoom?.spectators.length ?? 0;
  return [`${people} in`, watching ? `${watching} watching` : null, youPlaying.value]
    .filter(Boolean)
    .join(" · ");
});
const formatAndPrompts = computed(() =>
  props.next
    ? `${FORMAT_NAMES[props.next.round.setup.format]} · ${promptCount.value} ${
        promptCount.value === 1 ? "Prompt" : "Prompts"
      }`
    : "",
);
</script>

<template>
  <section ref="root" class="dr-card dr-up-next">
    <template v-if="next">
      <template v-if="firstRound">
        <component :is="headingLevel" :id="headingId" ref="heading" tabindex="-1">
          Up next: Round {{ next.number }}
        </component>
        <p>{{ formatAndPrompts }}</p>
        <p class="dr-up-next__who">{{ whoIsIn }}</p>
      </template>
      <template v-else>
        <component :is="headingLevel">Start Round {{ next.number }}</component>
        <p class="dr-up-next__who">{{ formatAndPrompts }} · {{ youPlaying }}</p>
      </template>
      <form
        class="stack"
        @submit.prevent="emit('send', { type: 'start-round', hostPlaying: playing })"
      >
        <ChoiceCheckbox v-model:checked="playing">I'm Playing the next Round</ChoiceCheckbox>
        <p v-if="isCenter" class="muted small">
          You're this Round's Center, so you need to be Playing it.
        </p>
        <p v-else class="muted small">
          If you're not Playing, you'll see where people are leaning before the reveal.
        </p>
        <SpeakingTimerField
          v-if="view.floor"
          class="dr-up-next__timer"
          :seconds="view.floor.timerSeconds"
          @send="(intent: Intent) => emit('send', intent)"
        />
        <button class="primary" type="submit">Start the Round</button>
      </form>
    </template>
    <template v-else>
      <component :is="headingLevel">No Rounds left to play</component>
      <template v-if="!firstRound">
        <p>That was the last Round. End the Room to close the night; the Recap stays.</p>
        <button type="button" class="danger" @click="emit('endRoom')">End the Room</button>
        <p class="muted dr-up-next__more">Not done yet? Add a Round in the Lineup below.</p>
      </template>
      <p v-else class="muted">Add a Round in the Lineup below to keep going.</p>
      <SpeakingTimerField
        v-if="view.floor"
        class="dr-up-next__timer"
        :seconds="view.floor.timerSeconds"
        @send="(intent: Intent) => emit('send', intent)"
      />
    </template>
  </section>
</template>
