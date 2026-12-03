<script setup lang="ts">
// The speaking timer for each new Floor turn: on the Floor's strip, and in the Host's and a
// Co-Host's "Up next" card between Rounds, where the Floor itself stays hidden until someone
// has it or a hand is up.
import type { Intent } from "../room/room";
import SelectField from "./SelectField.vue";

defineProps<{ seconds: number | null }>();
const emit = defineEmits<{ send: [intent: Intent] }>();

/** Speaking timer choices, in seconds. Null is off. */
const CHOICES: { seconds: number | null; label: string }[] = [
  { seconds: null, label: "Off" },
  { seconds: 30, label: "30 seconds" },
  { seconds: 60, label: "1 minute" },
  { seconds: 120, label: "2 minutes" },
  { seconds: 180, label: "3 minutes" },
  { seconds: 300, label: "5 minutes" },
];
const OFF = "off";
const options = CHOICES.map((choice) => ({
  value: choice.seconds === null ? OFF : String(choice.seconds),
  label: choice.label,
}));

function set(value: string | null) {
  if (value === null) return;
  emit("send", { type: "set-floor-timer", seconds: value === OFF ? null : Number(value) });
}
</script>

<template>
  <SelectField
    class="dr-speaking-timer"
    label="Speaking timer"
    :options="options"
    :model-value="seconds === null ? OFF : String(seconds)"
    @update:model-value="set"
  />
</template>
