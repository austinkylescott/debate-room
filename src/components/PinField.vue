<script setup lang="ts">
import { computed, ref } from "vue";
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "../room/room";
import TextField from "./TextField.vue";

const props = withDefaults(
  defineProps<{
    label?: string;
    help?: string;
    error?: string | null;
    /** The error stands whatever is typed (a pause). */
    lasting?: boolean;
    errorId?: string;
    /** What to say when it's sent empty: choosing a PIN and entering one differ. */
    missing?: string;
  }>(),
  {
    label: "Host PIN",
    help: undefined,
    error: null,
    missing: "Pick a PIN so you can always get back in as the Host.",
  },
);
const pin = defineModel<string>({ required: true });

const messages = computed(() => ({
  valueMissing: props.missing,
  invalid: `Your PIN needs ${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH} digits.`,
}));

const field = ref<InstanceType<typeof TextField> | null>(null);
defineExpose({ focus: () => field.value?.focus() });
</script>

<template>
  <TextField
    ref="field"
    v-model="pin"
    :label="label"
    :help="help"
    :messages="messages"
    :error="error"
    :lasting="lasting"
    :error-id="errorId"
    type="password"
    inputmode="numeric"
    autocomplete="off"
    :pattern="`[0-9]{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}`"
    :maxlength="PIN_MAX_LENGTH"
    required
  />
</template>
