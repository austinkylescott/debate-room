<script setup lang="ts">
// Taking back Host control of a Live Room from the public invite link with the Host PIN.
// It swaps in for the "I'm the Host" button, so focus starts on the PIN; after a wrong PIN
// the field is cleared and focused again (TextField does that for any refusal it shows).
// Its help says where the PIN came from and what happens once the tries run out, so the
// Room's own lockout rule (src/room/room.ts) is never a surprise.
import { computed, onMounted, ref, useId, watch } from "vue";
import { rejectedField } from "../lib/rejectedField";
import { useCountdown } from "../lib/serverClock";
import { PIN_LOCKOUT_RULE, pinPausedMessage, type Rejection } from "../room/room";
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
// PIN entry is paused until the Room's own time for it: Continue can't succeed until then, so
// it steps down from the spark and says it's unavailable (still focusable, so that's heard),
// and the lockout's own next step (the Host link) leads. When the pause lifts, its message goes.
const locked = computed(() => props.rejection?.code === "pin-locked");
const secondsLeft = useCountdown(() => locked.value);
/** Seconds of the pause still to run: endless if the Room didn't say when it lifts. */
const pauseLeft = computed(() => {
  if (!locked.value) return 0;
  const until = props.rejection?.retryAt;
  return until === undefined ? Infinity : secondsLeft(until);
});
const paused = computed(() => pauseLeft.value > 0);
const pinError = computed(() => {
  if (!onPin.value) return null;
  if (!locked.value || pauseLeft.value === Infinity) return props.rejection?.message;
  return paused.value ? pinPausedMessage(pauseLeft.value * 1000) : null;
});
/** The PIN's error, which says why a paused Continue is unavailable. */
const whyId = useId();
/** Sent, and waiting on the Room: it answers with a refusal or makes this device the Host. */
const checking = ref(false);

watch([() => props.rejection, () => props.online], ([rejection, online]) => {
  if (rejection || !online) checking.value = false;
});

onMounted(() => field.value?.focus());

function submit() {
  if (checking.value || paused.value) return;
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
      :error="pinError"
      :lasting="paused"
      :error-id="whyId"
    />
    <p v-if="rejection && !onPin" class="error" role="alert">{{ rejection.message }}</p>
    <BusyButton
      :class="{ primary: !paused }"
      type="submit"
      :aria-disabled="paused || undefined"
      :aria-describedby="paused ? whyId : undefined"
      :busy="checking"
      busy-label="Checking your PIN…"
    >
      Continue as the Host
    </BusyButton>
    <button type="button" class="link" @click="emit('back')">Back</button>
  </form>
</template>
