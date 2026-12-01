<script setup lang="ts">
import { NICKNAME_MAX_LENGTH } from "../room/room";
import TextField from "./TextField.vue";

defineProps<{ error?: string | null }>();
const nickname = defineModel<string>({ required: true });

// The server trims a nickname, so one of only spaces counts as none.
const messages = { invalid: "Pick a nickname so people know who you are." };
</script>

<template>
  <TextField
    v-model="nickname"
    label="Your nickname"
    :counter="`${nickname.length}/${NICKNAME_MAX_LENGTH}`"
    :messages="messages"
    :error="error"
    autocomplete="nickname"
    :maxlength="NICKNAME_MAX_LENGTH"
    pattern=".*\S.*"
    required
  />
</template>
