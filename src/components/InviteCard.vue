<script setup lang="ts">
// The Host's invite: the QR code on its light plate (it brings its own quiet zone, so it scans
// in either theme), the Room code set in two groups so it can be read aloud over the call,
// the invite link on one line (a long address gives way with an ellipsis, the Room code's end
// never does), and Copy, plus Share where the platform has a share sheet. Copying is said to
// screen readers through UI SDK's announcer.
// Styled by styles/components/invite-card.css.
import { announce } from "@ui-sdk/core";
import QRCode from "qrcode";
import { computed, onBeforeUnmount, ref, watchEffect } from "vue";
import { roomPath } from "../lib/route";

const props = defineProps<{ roomId: string; url: string }>();
const qrDataUrl = ref<string | null>(null);

watchEffect(async () => {
  qrDataUrl.value = await QRCode.toDataURL(props.url, { margin: 1, width: 240 });
});

/** The Room code in groups of five, easier to read out than ten letters in a row. */
const codeGroups = computed(() => props.roomId.match(/.{1,5}/g) ?? [props.roomId]);
/** The link in two parts, so only the address before the Room's path can be cut. */
const linkTail = computed(() => roomPath(props.roomId));
const linkHead = computed(() => props.url.slice(0, -linkTail.value.length));
/** The code as a screen reader should say it: one character at a time. */
const spelled = computed(() => `Room code ${props.roomId.split("").join(" ")}`);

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

/** A selection made by hand copies the link as one line: its two parts would paste as two. */
function copyWhole(event: ClipboardEvent) {
  event.clipboardData?.setData("text/plain", props.url);
  event.preventDefault();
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
      <!-- Seen in two groups; heard one character at a time, so it can be typed. -->
      <p class="dr-invite__code">
        <span aria-hidden="true">{{ codeGroups.join(" ") }}</span>
        <span class="sr-only">{{ spelled }}</span>
      </p>
      <p class="dr-invite__label">Invite link</p>
      <p class="dr-invite__link" :title="url" @copy="copyWhole">
        <span class="dr-invite__head">{{ linkHead }}</span>
        <span class="dr-invite__tail">{{ linkTail }}</span>
      </p>
      <p class="dr-invite__actions">
        <button type="button" @click="copy">Copy link</button>
        <!-- The announcer says it; this is for the eyes only, so it isn't heard twice. -->
        <span v-if="copied" class="dr-invite__copied" aria-hidden="true">Copied</span>
        <button v-if="canShare" type="button" @click="share">Share</button>
      </p>
    </div>
  </div>
</template>
