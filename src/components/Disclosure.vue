<script setup lang="ts">
// A show-and-hide section (UI SDK's Collapsible): a 44px pill trigger with the app's own
// marker, a round-tipped plus that drops its upright spoke to a minus while open.
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/vue/collapsible";
import { ref, watch } from "vue";

const props = defineProps<{
  label: string;
  /**
   * Opens the section whenever this turns true (and at first, if it already is): the section
   * now holds the next thing to do. Someone who closes it afterwards keeps it closed until it
   * turns true again.
   */
  openWhen?: boolean;
  /** Keeps what's inside (a half-typed draft) while it's folded away. */
  keepMounted?: boolean;
  /**
   * Shown open with no trigger: the section is the job right now (the Lineup while Planning).
   * What's inside is the same instance before and after, so a draft survives; once this
   * turns false the trigger comes back and the section is open only if openWhen is.
   */
  pinnedOpen?: boolean;
}>();

const open = ref(Boolean(props.openWhen || props.pinnedOpen));
watch(
  () => props.openWhen,
  (now, was) => {
    if (now && !was) open.value = true;
  },
);
watch(
  () => props.pinnedOpen,
  (now) => {
    open.value = Boolean(now || props.openWhen);
  },
);
</script>

<template>
  <Collapsible
    v-model:open="open"
    class="dr-disclosure"
    :class="{ 'dr-disclosure--pinned': pinnedOpen }"
  >
    <CollapsibleTrigger v-if="!pinnedOpen" class="dr-disclosure__trigger">
      <svg class="dr-disclosure__marker" viewBox="0 0 16 16" aria-hidden="true">
        <path class="dr-disclosure__spoke" d="M2.5 8h11" />
        <path class="dr-disclosure__spoke dr-disclosure__spoke--upright" d="M8 2.5v11" />
      </svg>
      {{ label }}
    </CollapsibleTrigger>
    <CollapsiblePanel class="dr-disclosure__panel" :keep-mounted="keepMounted">
      <slot />
    </CollapsiblePanel>
  </Collapsible>
</template>
