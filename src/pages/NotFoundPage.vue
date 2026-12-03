<script setup lang="ts">
// No page at this address: say so in a sentence and offer the way home. The emblem is the
// app's mark, the front door this leads back to.
import AtomEmblem from "../components/AtomEmblem.vue";
import EdgeState from "../components/EdgeState.vue";
import FrontDoor from "../components/FrontDoor.vue";
import HomeLink from "../components/HomeLink.vue";
import { useDocumentTitle } from "../lib/useDocumentTitle";

useDocumentTitle(() => "Page not found");
</script>

<template>
  <FrontDoor>
    <EdgeState heading="Page not found">
      <template #motif><AtomEmblem size="hero" class="dr-edge__motif" /></template>
      <p>There's nothing at this address. The link may have a typo in it.</p>
      <p class="dr-edge__actions"><HomeLink>Go home</HomeLink></p>
    </EdgeState>
  </FrontDoor>
</template>
