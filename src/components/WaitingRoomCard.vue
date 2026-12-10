<script setup lang="ts">
// The Waiting Room, for everyone in the Room: one roster. Between Rounds it leads with the
// green room (GreenRoom.vue), what's up next in its calm centre and the people as electrons
// round it; under it, the accessible list with each person's name and, for whoever runs the
// Room, their actions (⋯). The heading's count is the people listed, the Host included, so
// it always matches the rows. A Participant's status line tracks the Rounds played; a
// Spectator is told they're watching at the top, where the Stage doesn't already say so,
// and can switch to Participant between Rounds. While a Round is under way the Host's
// roster folds to the heading's counts, behind "Who's in".
import { computed, ref } from "vue";
import { useMoveState, useRestoreFocus } from "../lib/surviveMove";
import type { Intent, View } from "../room/room";
import Disclosure from "./Disclosure.vue";
import GreenRoom from "./GreenRoom.vue";
import WaitingRoomList from "./WaitingRoomList.vue";

const props = defineProps<{
  view: View & { waitingRoom: NonNullable<View["waitingRoom"]> };
  personId: string;
  /** The page's first heading when nothing above it has one (no Stage, no card of yours). */
  headingLevel: "h1" | "h2";
  renameError: string | null;
}>();
const emit = defineEmits<{ send: [intent: Intent] }>();

// On a laptop this card sits in another zone than on a phone: mounted anew when the window
// crosses 1024px, so focus is put back where it was (the rename draft is the page's).
const root = ref<HTMLElement | null>(null);
useRestoreFocus(root, useMoveState().roster);

const people = computed(() => props.view.waitingRoom.people);
const spectators = computed(() => props.view.waitingRoom.spectators);
const betweenRounds = computed(() => props.view.phase === "live" && !props.view.stage);
const counts = computed(() =>
  [
    `${people.value.length} in`,
    spectators.value.length ? `${spectators.value.length} watching` : null,
  ]
    .filter(Boolean)
    .join(" · "),
);

/** Whom the Floor's holders are, for the Give the Floor and Take it back items on their rows. */
const floorHolders = computed(() =>
  props.view.runsRoom && props.view.floor
    ? props.view.floor.holders.map((h) => h.personId)
    : undefined,
);

/** A Participant between Rounds can ask for the Floor while it's hidden (no holder, no hand). */
const canRaise = computed(() => {
  const floor = props.view.floor;
  const id = props.personId;
  return Boolean(
    floor &&
    !floor.holders.some((h) => h.personId === id) &&
    !floor.raisedHands.some((h) => h.personId === id),
  );
});

/** What a Participant is waiting for, by how far into the night the Room is. */
const youreIn = computed(() => {
  if (!props.view.upNext) return "You're in. That's every Round so far: the Host may add another.";
  if (props.view.roundsPlayed === 0) return "You're in. The Host will start the first Round soon.";
  return `You're in. The Host will start Round ${props.view.upNext.number} soon.`;
});
const participantsFull = computed(() => props.view.capacity.joined >= props.view.capacity.limit);

/**
 * Whether the Stage is already telling a Spectator what they are. Its own line does so until
 * a Middle Ground or Surrounded Prompt's summary takes over, so the card only says it then.
 */
const stageSaysSpectator = computed(() => {
  const stage = props.view.stage;
  if (stage?.format === "middle-ground") return stage.middleGround.step !== "summary";
  if (stage?.format === "surrounded") return stage.surrounded.step !== "summary";
  return stage !== null;
});

/** The Host's roster folds away while a Round is under way: the Stage is the screen's job. */
const folds = computed(() => props.view.you.role === "host" && props.view.stage !== null);
</script>

<template>
  <section ref="root" class="dr-card dr-waiting-room">
    <component :is="headingLevel" class="dr-waiting-room__heading">
      Waiting Room
      <span class="count">{{ counts }}</span>
    </component>
    <template v-if="view.you.role === 'spectator'">
      <p v-if="!stageSaysSpectator" class="dr-waiting-room__watching">
        You're watching as a Spectator.
      </p>
      <template v-if="!view.stage">
        <button
          v-if="!participantsFull"
          type="button"
          class="dr-waiting-room__switch"
          @click="emit('send', { type: 'become-participant' })"
        >
          Switch to Participant
        </button>
        <p v-else class="muted small">
          The Participant places are all taken. You can switch if one frees up.
        </p>
      </template>
      <p v-else class="muted small">You can switch to Participant once this Round is over.</p>
    </template>
    <GreenRoom
      v-if="betweenRounds"
      :people="people"
      :spectators="spectators"
      :you-id="personId"
      :up-next="view.upNext"
    />
    <p v-if="view.you.role === 'participant' && betweenRounds && !view.coHost" class="dr-youre-in">
      {{ youreIn }}
      <button v-if="canRaise" type="button" @click="emit('send', { type: 'raise-hand' })">
        Raise your hand
      </button>
    </p>
    <Disclosure label="Who's in" :pinned-open="!folds" keep-mounted>
      <WaitingRoomList
        :people="people"
        :you-id="personId"
        :can-manage="view.runsRoom"
        :is-host="view.you.role === 'host'"
        can-be-co-hosts
        :rename-error="renameError"
        :floor-holders="floorHolders"
        @rename="(id, nickname) => emit('send', { type: 'rename-person', personId: id, nickname })"
        @remove="(id) => emit('send', { type: 'remove-person', personId: id })"
        @grant="(id) => emit('send', { type: 'grant-co-host', personIds: [id] })"
        @revoke="(id) => emit('send', { type: 'revoke-co-host', personId: id })"
        @give-floor="(id) => emit('send', { type: 'give-floor', personId: id })"
        @take-floor="(id) => emit('send', { type: 'take-floor', personId: id })"
      />

      <!-- One level under the card's own heading, whichever that is. -->
      <component :is="headingLevel === 'h1' ? 'h2' : 'h3'" class="dr-waiting-room__sub">
        Spectators
      </component>
      <WaitingRoomList
        v-if="spectators.length"
        :people="spectators"
        spectators
        :you-id="personId"
        :can-manage="view.runsRoom"
        :is-host="view.you.role === 'host'"
        :rename-error="renameError"
        @rename="(id, nickname) => emit('send', { type: 'rename-person', personId: id, nickname })"
        @remove="(id) => emit('send', { type: 'remove-person', personId: id })"
      />
      <p v-else class="muted small">No one is watching yet.</p>
    </Disclosure>
  </section>
</template>
