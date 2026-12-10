<script setup lang="ts">
// The Host's Room settings: the Participant limit, with how many places are taken, and once
// the Room is Live, End the Room (except at the end of the night, when the Up next card
// holds it). In Planning it's a card of its own; once Live it folds into
// a disclosure under the people (RoomPage.vue), so it carries no heading of its own there.
import { ref, watch } from "vue";
import type { View } from "../room/room";
import ParticipantLimitField from "./ParticipantLimitField.vue";

const props = defineProps<{
  capacity: View["capacity"];
  /** Spectators have their own fixed limit, shown beside the Participants'. */
  spectatorCapacity: View["spectatorCapacity"];
  /** The Room refused the limit just sent: shown on its field. */
  error: string | null;
  offerEnd: boolean;
  /** Planning shows the heading; Live's disclosure names the section already. */
  titled?: boolean;
}>();
const emit = defineEmits<{ setLimit: [limit: number]; endRoom: [] }>();

const draft = ref(props.capacity.limit);
watch(
  () => props.capacity.limit,
  (limit) => (draft.value = limit),
);
</script>

<template>
  <section class="dr-card">
    <h2 v-if="titled">Room settings</h2>
    <form class="inline-form" @submit.prevent="emit('setLimit', draft)">
      <ParticipantLimitField v-model="draft" :error="error" />
      <button type="submit" :disabled="draft === capacity.limit">Save</button>
    </form>
    <p class="muted small">
      {{ capacity.joined }} of {{ capacity.limit }} Participant places taken (the Host doesn't
      count) · {{ spectatorCapacity.joined }} of {{ spectatorCapacity.limit }} Spectator places
      taken.
    </p>
    <p v-if="offerEnd">
      <button type="button" class="danger" @click="emit('endRoom')">End the Room</button>
    </p>
  </section>
</template>
