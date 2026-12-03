<script setup lang="ts">
// The Host's invite: the QR code on its light plate (it brings its own quiet zone, so it scans
// in either theme), the Room code set in two groups so it can be read aloud over the call,
// the whole invite link (never cut off), and Copy, plus Share where the platform has a share
// sheet. Copying is said to screen readers through UI SDK's announcer.
// Styled by styles/components/invite-card.css.
import { announce } from "@ui-sdk/core";
import QRCode from "qrcode";
import { computed, onBeforeUnmount, ref, watchEffect } from "vue";

const props = defineProps<{ roomId: string; url: string }>();
const qrDataUrl = ref<string | null>(null);

watchEffect(async () => {
  qrDataUrl.value = await QRCode.toDataURL(props.url, { margin: 1, width: 240 });
});

/** The Room code in groups of five, easier to read out than ten letters in a row. */
const codeGroups = computed(() => props.roomId.match(/.{1,5}/g) ?? [props.roomId]);

const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(copiedTimer));

async function copy() {
  try {
    await navigator.clipboard.writeText(props.url);
    copied.value = true;
    announce("Invite link copied.");
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (copied.value = false), 2000);
  } catch {
    copied.value = false;
    announce("Couldn't copy the link. Select it and copy it yourself.");
  }
}

async function share() {
  try {
    await navigator.share({ title: "Debate Room", text: "Join my Debate Room", url: props.url });
  } catch {
    // Closing the share sheet rejects too: nothing to say.
  }
}
</script>

<template>
  <div class="dr-invite">
    <div class="dr-invite__plate">
      <img
        v-if="qrDataUrl"
        class="dr-invite__qr"
        :src="qrDataUrl"
        alt="QR code for the invite link"
      />
    </div>
    <div class="dr-invite__words">
      <p class="dr-invite__label">Room code</p>
      <p class="dr-invite__code">{{ codeGroups.join(" ") }}</p>
      <p class="dr-invite__label">Invite link</p>
      <p class="dr-invite__link">{{ url }}</p>
      <p class="dr-invite__actions">
        <button type="button" @click="copy">{{ copied ? "Copied" : "Copy link" }}</button>
        <button v-if="canShare" type="button" @click="share">Share</button>
      </p>
    </div>
  </div>
</template>
