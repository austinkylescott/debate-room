<script setup lang="ts">
// Getting into the Room, or back into it after the connection dropped. Says so, and
// announces it; after a while without a connection it says it's still trying and offers
// Try again, which asks for a new attempt now and starts the wait over.
//   full     the whole page before the Room has shown: the atom assembling, and a heading
//   compact  a line above a Room already on show, while it reconnects
// Styled by styles/components/edge.css.
import { announce } from "@ui-sdk/core";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import AtomSpinner from "./AtomSpinner.vue";
import EdgeState from "./EdgeState.vue";
import ShapeIcon from "./ShapeIcon.vue";

/** How long to wait before saying it's still trying. */
const STILL_TRYING_AFTER = 9000;
const STILL_TRYING = "Still trying… check your connection.";

const props = defineProps<{ reconnecting?: boolean; compact?: boolean }>();
const emit = defineEmits<{ retry: [] }>();

const heading = props.reconnecting ? "Reconnecting to the Room…" : "Connecting to the Room…";
const stillTrying = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function wait() {
  clearTimeout(timer);
  stillTrying.value = false;
  timer = setTimeout(() => (stillTrying.value = true), STILL_TRYING_AFTER);
}

function tryAgain() {
  emit("retry");
  wait();
}

watch(stillTrying, (still) => {
  if (still) announce(STILL_TRYING);
});

onMounted(() => {
  announce(heading);
  wait();
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div v-if="compact" class="dr-reconnecting">
    <AtomSpinner />
    <p>{{ stillTrying ? STILL_TRYING : heading }}</p>
    <button v-if="stillTrying" type="button" @click="tryAgain">Try again</button>
  </div>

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
