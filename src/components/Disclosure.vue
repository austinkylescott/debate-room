<script setup lang="ts">
// A show-and-hide section (UI SDK's Collapsible): a 44px pill trigger with the app's own
// marker, a round-tipped plus that drops its upright spoke to a minus while open.
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/vue/collapsible";

defineProps<{
  label: string;
  /** Open at first: where the section holds the next thing to do. */
  defaultOpen?: boolean;
}>();
</script>

<template>
  <Collapsible class="dr-disclosure" :default-open="defaultOpen">
    <CollapsibleTrigger class="dr-disclosure__trigger">
      <svg class="dr-disclosure__marker" viewBox="0 0 16 16" aria-hidden="true">
        <path class="dr-disclosure__spoke" d="M2.5 8h11" />
        <path class="dr-disclosure__spoke dr-disclosure__spoke--upright" d="M8 2.5v11" />
      </svg>
      {{ label }}
    </CollapsibleTrigger>
    <CollapsiblePanel class="dr-disclosure__panel">
      <slot />
    </CollapsiblePanel>
  </Collapsible>
</template>
