<script setup lang="ts">
import { defineAsyncComponent, watchEffect } from "vue";
import AtomEmblem from "./components/AtomEmblem.vue";
import ThemeToggle from "./components/ThemeToggle.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import ToastStack from "./components/ToastStack.vue";
import { saveHostSecret } from "./lib/device";
import { navigate, roomPath, route } from "./lib/route";
import HomePage from "./pages/HomePage.vue";
import RoomPage from "./pages/RoomPage.vue";

// Dev only: the shape vocabulary page stays out of the production bundle.
const ShapesPage = import.meta.env.DEV
  ? defineAsyncComponent(() => import("./pages/ShapesPage.vue"))
  : null;

// The Host link carries the Host secret in its fragment. Remember it on this
// device, then drop it from the address bar so it isn't shared by accident.
watchEffect(() => {
  const current = route.value;
  if (current.name !== "host-link") return;
  if (current.hostSecret) saveHostSecret(current.roomId, current.hostSecret);
  navigate(roomPath(current.roomId), { replace: true });
});

// A plain click goes Home in the app; a modified one (new tab, new window) is the browser's.
function goHome(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  if (route.value.name !== "home") navigate("/");
}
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
      <section v-else class="card">
        <h1>Page not found</h1>
        <p><a class="dr-link" href="/" @click.prevent="navigate('/')">Create a Room</a></p>
      </section>
    </main>
    <div class="dr-app__settings">
      <ThemeToggle />
    </div>
  </div>
  <ToastStack />
  <ConfirmDialog />
</template>
