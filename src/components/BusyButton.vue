<script setup lang="ts">
// A button that says it's working while the Room or the server answers: the atom spinner
// and a busy label, said politely to screen readers too (some don't read a label change
// on an aria-busy button). Busy, not disabled, so focus stays on it; the caller ignores
// presses while busy. Attributes (type, class) go to the <button>.
import { announce } from "@ui-sdk/core";
import { watch } from "vue";
import AtomSpinner from "./AtomSpinner.vue";

const props = defineProps<{ busy: boolean; busyLabel: string }>();

watch(
  () => props.busy,
  (busy) => {
    if (busy) announce(props.busyLabel);
  },
);
</script>

<template>
  <button :aria-busy="busy || undefined">
    <AtomSpinner v-if="busy" />
    <template v-if="busy">{{ busyLabel }}</template>
    <slot v-else />
  </button>
</template>
