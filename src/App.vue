<script setup lang="ts">
import { defineAsyncComponent, watchEffect } from "vue";
import AtomEmblem from "./components/AtomEmblem.vue";
import ThemeToggle from "./components/ThemeToggle.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import ToastStack from "./components/ToastStack.vue";
import { saveHostSecret } from "./lib/device";
import { goHome, navigate, roomPath, route } from "./lib/route";
import HomePage from "./pages/HomePage.vue";
import NotFoundPage from "./pages/NotFoundPage.vue";
import RoomPage from "./pages/RoomPage.vue";

// Dev only: the shape vocabulary page stays out of the production bundle.
const ShapesPage = import.meta.env.DEV
  ? defineAsyncComponent(() => import("./pages/ShapesPage.vue"))
  : null;
// PROTOTYPE (#89), throwaway: the Recap molecule variants, dev only.
const RecapMoleculePrototype = import.meta.env.DEV
  ? defineAsyncComponent(() => import("./prototype/recap-molecule/RecapMoleculePrototypePage.vue"))
  : null;

// The Host link carries the Host secret in its fragment. Remember it on this
// device, then drop it from the address bar so it isn't shared by accident.
watchEffect(() => {
  const current = route.value;
  if (current.name !== "host-link") return;
  if (current.hostSecret) saveHostSecret(current.roomId, current.hostSecret);
  navigate(roomPath(current.roomId), { replace: true });
});
</script>

<template>
  <div class="dr-app">
    <header class="dr-app__bar">
      <a
        class="dr-wordmark"
        href="/"
        :aria-current="route.name === 'home' ? 'page' : undefined"
        @click="goHome"
      >
        <AtomEmblem />
        <span class="dr-wordmark__name">Debate Room</span>
      </a>
    </header>
    <main class="shell">
      <HomePage v-if="route.name === 'home'" />
      <RoomPage v-else-if="route.name === 'room'" :key="route.roomId" :room-id="route.roomId" />
      <component :is="ShapesPage" v-else-if="route.name === 'shapes' && ShapesPage" />
      <component
        :is="RecapMoleculePrototype"
        v-else-if="route.name === 'prototype-recap-molecule' && RecapMoleculePrototype"
      />
      <NotFoundPage v-else />
    </main>
    <div class="dr-app__settings">
      <ThemeToggle />
    </div>
  </div>
  <ToastStack />
  <ConfirmDialog />
</template>
