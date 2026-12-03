<script setup lang="ts">
// Getting into the Room, or back into it after the connection dropped. Says so, and
// announces it; after a while without a connection it says it's still trying and offers
// Try again, which asks for a new attempt now and starts the wait over.
//   full     the whole page before the Room has shown: the atom assembling, and a heading;
//            it waits until the Room shows, even once the connection is open
//   compact  sits above a Room already on show and appears only while it reconnects
// A drop is announced only once it has lasted a moment, so a flaky network isn't chatty,
// and once it was, getting the Room back is announced too. Styled by
// styles/components/edge.css.
import { announce } from "@ui-sdk/core";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type { ConnectionStatus } from "../lib/useRoom";
import AtomSpinner from "./AtomSpinner.vue";
import EdgeState from "./EdgeState.vue";
import ShapeIcon from "./ShapeIcon.vue";

/** How long to wait before saying it's still trying. */
const STILL_TRYING_AFTER = 9000;
/** How long a drop lasts before it's announced. */
const ANNOUNCE_DROP_AFTER = 1500;
const STILL_TRYING = "Still trying. Check your connection, then try again.";
const BACK = "Back in the Room";

const props = defineProps<{ status: ConnectionStatus; compact?: boolean }>();
const emit = defineEmits<{ retry: [] }>();

const reconnecting = computed(() => props.status === "reconnecting");
const heading = computed(() =>
  reconnecting.value ? "Reconnecting to the Room…" : "Connecting to the Room…",
);
const stillTrying = ref(false);
let stillTryingTimer: ReturnType<typeof setTimeout> | undefined;
let dropTimer: ReturnType<typeof setTimeout> | undefined;
/** Whether a reconnect has been announced, so its end is announced too. */
let dropAnnounced = false;

function wait() {
  clearTimeout(stillTryingTimer);
  stillTrying.value = false;
  stillTryingTimer = setTimeout(() => (stillTrying.value = true), STILL_TRYING_AFTER);
}

function stop() {
  clearTimeout(stillTryingTimer);
  clearTimeout(dropTimer);
  stillTrying.value = false;
}

function tryAgain() {
  emit("retry");
  wait();
}

watch(
  () => props.status,
  (status) => {
    if (status === "connecting") {
      announce(heading.value);
      wait();
    } else if (status === "reconnecting") {
      clearTimeout(dropTimer);
      dropTimer = setTimeout(() => {
        announce(heading.value);
        dropAnnounced = true;
      }, ANNOUNCE_DROP_AFTER);
      wait();
    } else {
      // Before the Room shows, an open connection is still a wait: the full page keeps
      // counting until the Room replaces it.
      if (props.compact) stop();
      else clearTimeout(dropTimer);
      if (status === "open" && dropAnnounced) announce(BACK);
      dropAnnounced = false;
    }
  },
  { immediate: true },
);

watch(stillTrying, (still) => {
  if (still) announce(STILL_TRYING);
});

onBeforeUnmount(stop);
</script>

<template>
  <template v-if="compact">
    <div v-if="reconnecting" class="dr-reconnecting">
      <AtomSpinner />
      <p>{{ stillTrying ? STILL_TRYING : heading }}</p>
      <button v-if="stillTrying" type="button" @click="tryAgain">Try again</button>
    </div>
  </template>

  <EdgeState v-else :heading="heading">
    <template #motif>
      <ShapeIcon name="atom" :size="160" class="dr-edge__motif dr-edge__motif--assembling" />
    </template>
    <template v-if="stillTrying">
      <p>{{ STILL_TRYING }}</p>
      <p class="dr-edge__actions">
        <button type="button" @click="tryAgain">Try again</button>
      </p>
    </template>
  </EdgeState>
</template>
