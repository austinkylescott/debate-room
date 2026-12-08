<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import BusyButton from "../components/BusyButton.vue";
import CopyField from "../components/CopyField.vue";
import CheckGlyph from "../components/CheckGlyph.vue";
import FrontDoor from "../components/FrontDoor.vue";
import HomeHero from "../components/HomeHero.vue";
import NicknameField from "../components/NicknameField.vue";
import Notice from "../components/Notice.vue";
import ShapeIcon from "../components/ShapeIcon.vue";
import ParticipantLimitField from "../components/ParticipantLimitField.vue";
import PinField from "../components/PinField.vue";
import { saveHostSecret } from "../lib/device";
import { type RejectedField, rejectedField } from "../lib/rejectedField";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { hostUrl, navigate, roomPath } from "../lib/route";
import type { CreateRoomRequest, CreateRoomResponse } from "../room/protocol";
import { DEFAULT_PARTICIPANT_LIMIT, PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "../room/room";

const hostNickname = ref("");
const pin = ref("");
const participantLimit = ref(DEFAULT_PARTICIPANT_LIMIT);
const creating = ref(false);
const error = ref<string | null>(null);
/** The field the error is about, which shows it; otherwise it shows under the form. */
const errorField = ref<RejectedField | null>(null);
const fieldError = (field: RejectedField) => (errorField.value === field ? error.value : null);
const created = ref<{ roomId: string; hostLink: string } | null>(null);
useDocumentTitle(() => (created.value ? "Your Room is ready" : null));
// The form is gone once the Room is made: focus goes to the heading that replaces it.
const readyHeading = ref<HTMLHeadingElement | null>(null);
watch(created, async (room) => {
  if (!room) return;
  await nextTick();
  readyHeading.value?.focus();
});

async function createRoom() {
  if (creating.value) return;
  creating.value = true;
  error.value = null;
  errorField.value = null;
  try {
    const response = await fetch("/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        hostNickname: hostNickname.value,
        pin: pin.value,
        participantLimit: participantLimit.value,
      } satisfies CreateRoomRequest),
    });
    const result = (await response.json()) as CreateRoomResponse;
    if (!result.ok) {
      error.value = result.message;
      errorField.value = rejectedField(result.code);
      return;
    }
    saveHostSecret(result.roomId, result.hostSecret);
    created.value = { roomId: result.roomId, hostLink: hostUrl(result.roomId, result.hostSecret) };
  } catch {
    error.value = "Couldn't create the Room. Check your connection and try again.";
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <FrontDoor>
    <section v-if="created" class="card dr-ready">
      <div class="dr-ready__moment" aria-hidden="true">
        <ShapeIcon name="badge" fill="mustard" :size="128" />
        <svg class="dr-ready__tick" viewBox="0 0 16 16"><CheckGlyph /></svg>
      </div>
      <h1 ref="readyHeading" tabindex="-1">Your Room is ready</h1>
      <p class="dr-ready__next">Next: invite people and build your Lineup.</p>
      <!-- No role="alert": focus moves to the heading above, and an alert would talk over it. -->
      <Notice>
        Copy this Host link and keep it private. It's shown once, and it brings you back as the Host
        on any device, and into a Room once it has ended. Lost it? Open the invite link and choose
        "I'm the Host" with your PIN.
      </Notice>
      <CopyField label="Host link" :value="created.hostLink" />
      <button class="primary" type="button" @click="navigate(roomPath(created.roomId))">
        I've saved it, go to my Room
      </button>
    </section>

    <section v-else class="card">
      <HomeHero />
      <h1 class="dr-home__title">Debate Room</h1>
      <p class="lede dr-home__lede">
        Stage a discussion night with your friends, alongside your own call.
      </p>
      <dl class="dr-home__terms">
        <div class="dr-home__term">
          <dt>Host</dt>
          <dd>You. You run the night and start each Round.</dd>
        </div>
        <div class="dr-home__term dr-home__term--room">
          <dt>Room</dt>
          <dd>Where everyone gathers, by one link.</dd>
        </div>
        <div class="dr-home__term">
          <dt>Next</dt>
          <dd>Invite people, build your Lineup.</dd>
        </div>
      </dl>
      <form class="stack" @submit.prevent="createRoom">
        <NicknameField v-model="hostNickname" :error="fieldError('nickname')" />
        <PinField
          v-model="pin"
          :help="`Your Host PIN, ${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH} digits. It takes you back to Host control from the invite link on any device.`"
          :error="fieldError('pin')"
        />
        <ParticipantLimitField v-model="participantLimit" :error="fieldError('limit')" />
        <p v-if="error && !errorField" class="error" role="alert">{{ error }}</p>
        <BusyButton class="primary" type="submit" :busy="creating" busy-label="Creating your Room…">
          Create a Room
        </BusyButton>
      </form>
    </section>
  </FrontDoor>
</template>
