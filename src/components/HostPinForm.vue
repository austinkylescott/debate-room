<script setup lang="ts">
// Taking back Host control from the public invite link with the Host PIN. It swaps in
// for the "I'm the Host" button, so focus starts on the PIN; after a wrong PIN the field
// is cleared and focused again (TextField does that for any refusal it shows).
import { computed, onMounted, ref, watch } from "vue";
import { rejectedField } from "../lib/rejectedField";
import type { Rejection } from "../room/room";
import BusyButton from "./BusyButton.vue";
import PinField from "./PinField.vue";

const props = withDefaults(
  defineProps<{
    rejection: Rejection | null;
    /** Whether the Room's connection is open: a dropped one ends the wait, so the PIN can be sent again. */
    online?: boolean;
  }>(),
  { online: true },
);
const emit = defineEmits<{ submit: [pin: string]; back: [] }>();

const pin = ref("");
const field = ref<InstanceType<typeof PinField> | null>(null);
const onPin = computed(() => rejectedField(props.rejection?.code) === "pin");
/** Sent, and waiting on the Room: it answers with a refusal or makes this device the Host. */
const checking = ref(false);

watch([() => props.rejection, () => props.online], ([rejection, online]) => {
  if (rejection || !online) checking.value = false;
});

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
    <BusyButton class="primary" type="submit" :busy="checking" busy-label="Checking your PIN…">
      Continue as the Host
    </BusyButton>
    <button type="button" @click="emit('back')">Back</button>
  </form>
</template>
