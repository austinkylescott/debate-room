<script setup lang="ts">
// Taking back Host control from the public invite link with the Host PIN. It swaps in
// for the "I'm the Host" button, so focus starts on the PIN; after a wrong PIN the field
// is cleared and focused again (TextField does that for any refusal it shows).
import { computed, onMounted, ref, watch } from "vue";
import { rejectedField } from "../lib/rejectedField";
import type { Rejection } from "../room/room";
import AtomSpinner from "./AtomSpinner.vue";
import PinField from "./PinField.vue";

const props = defineProps<{ rejection: Rejection | null }>();
const emit = defineEmits<{ submit: [pin: string]; back: [] }>();

const pin = ref("");
const field = ref<InstanceType<typeof PinField> | null>(null);
const onPin = computed(() => rejectedField(props.rejection?.code) === "pin");
/** Sent, and waiting on the Room: it answers with a refusal or makes this device the Host. */
const checking = ref(false);

watch(
  () => props.rejection,
  (rejection) => {
    if (rejection) checking.value = false;
  },
);

onMounted(() => field.value?.focus());

function submit() {
  if (checking.value) return;
  checking.value = true;
  emit("submit", pin.value);
  pin.value = "";
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <PinField
      ref="field"
      v-model="pin"
      label="Your Host PIN"
      help="The PIN you chose when you created this Room. Your Host link gets you in too."
      missing="Enter your Host PIN to continue."
      :error="onPin ? rejection?.message : null"
    />
    <p v-if="rejection && !onPin" class="error" role="alert">{{ rejection.message }}</p>
    <button class="primary" type="submit" :aria-busy="checking || undefined">
      <AtomSpinner v-if="checking" />
      {{ checking ? "Checking your PIN…" : "Continue as the Host" }}
    </button>
    <button type="button" @click="emit('back')">Back</button>
  </form>
</template>
