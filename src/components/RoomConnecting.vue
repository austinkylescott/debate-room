<script setup lang="ts">
// Getting into the Room, or back into it after the connection dropped. Says so as a
// status; after a while without a connection it says it's still trying and offers Try
// again, which asks for a new attempt now and starts the wait over.
//   full     the whole page before the Room has shown: the atom assembling, and a heading
//   compact  a line above a Room already on show, while it reconnects
// Styled by styles/components/edge.css.
import { onBeforeUnmount, onMounted, ref } from "vue";
import AtomSpinner from "./AtomSpinner.vue";
import EdgeState from "./EdgeState.vue";
import ShapeIcon from "./ShapeIcon.vue";

/** How long to wait before saying it's still trying. */
const STILL_TRYING_AFTER = 9000;

const props = defineProps<{ reconnecting?: boolean; compact?: boolean }>();
const emit = defineEmits<{ retry: [] }>();

const heading = props.reconnecting ? "Reconnecting to the Room…" : "Connecting to the Room…";
// The status region is on the page before its words, so they're announced as they arrive.
const ready = ref(false);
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

onMounted(() => {
  ready.value = true;
  wait();
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div v-if="compact" class="dr-reconnecting">
    <AtomSpinner />
    <p role="status">
      <template v-if="ready">
        {{ stillTrying ? "Still trying… check your connection." : heading }}
      </template>
    </p>
    <button v-if="stillTrying" type="button" @click="tryAgain">Try again</button>
  </div>

  <EdgeState v-else>
    <template #motif>
      <ShapeIcon name="atom" :size="160" class="dr-edge__motif dr-edge__motif--assembling" />
    </template>
    <div role="status">
      <template v-if="ready">
        <h1>{{ heading }}</h1>
        <p v-if="stillTrying">Still trying… check your connection.</p>
      </template>
    </div>
    <p v-if="stillTrying" class="dr-edge__actions">
      <button type="button" @click="tryAgain">Try again</button>
    </p>
  </EdgeState>
</template>
