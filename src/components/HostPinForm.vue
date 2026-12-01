<script setup lang="ts">
// Taking back Host control of a Live Room from the public invite link with the Host PIN.
// It swaps in for the "I'm the Host" link, so focus starts on the PIN; after a wrong PIN
// the field is cleared and focused again (TextField does that for any refusal it shows).
// Its help says where the PIN came from and what happens once the tries run out, so the
// Room's own lockout rule (src/room/room.ts) is never a surprise.
import { computed, onMounted, ref, watch } from "vue";
import { rejectedField } from "../lib/rejectedField";
import { PIN_LOCKOUT_RULE, type Rejection } from "../room/room";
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

// The help states the fixed rule; a refusal says only what's true now (the Room words
// both, and only a lockout mentions the Host link).
const help = `The PIN you chose when you created this Room. ${PIN_LOCKOUT_RULE}`;

const pin = ref("");
const field = ref<InstanceType<typeof PinField> | null>(null);
const onPin = computed(() => rejectedField(props.rejection?.code) === "pin");
/** PIN entry is paused, so Continue can't succeed: it steps down from the spark, and the
 * lockout's own next step (the Host link) leads. It stays pressable for when the pause ends. */
const paused = computed(() => props.rejection?.code === "pin-locked");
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
      :help="help"
      missing="Enter your Host PIN to continue."
      :error="onPin ? rejection?.message : null"
    />
    <p v-if="rejection && !onPin" class="error" role="alert">{{ rejection.message }}</p>
    <BusyButton
      :class="{ primary: !paused }"
      type="submit"
      :busy="checking"
      busy-label="Checking your PIN…"
    >
      Continue as the Host
    </BusyButton>
    <button type="button" class="link" @click="emit('back')">Back</button>
  </form>
</template>
