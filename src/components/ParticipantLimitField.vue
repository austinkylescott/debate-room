<script setup lang="ts">
import { computed } from "vue";
import { MAX_PARTICIPANT_LIMIT } from "../room/room";
import TextField from "./TextField.vue";

defineProps<{ error?: string | null }>();
const limit = defineModel<number>({ required: true });

const text = computed({
  get: () => (Number.isNaN(limit.value) ? "" : String(limit.value)),
  set: (value: string) => (limit.value = value === "" ? Number.NaN : Number(value)),
});
const messages = { invalid: `Pick a limit from 1 to ${MAX_PARTICIPANT_LIMIT}.` };
</script>

<template>
  <TextField
    v-model="text"
    :label="`Participant limit (1 to ${MAX_PARTICIPANT_LIMIT})`"
    :messages="messages"
    :error="error"
    type="number"
    inputmode="numeric"
    min="1"
    :max="MAX_PARTICIPANT_LIMIT"
    step="1"
    required
  />
</template>
