<script setup lang="ts">
// PROTOTYPE (#89), throwaway, dev only at /_prototype/recap-molecule.
// "Three ways to draw a Spectrum atom's split, and two molecule layouts, on the real Ended
// Recap (end card + Prompt by Prompt), switchable via ?variant=A|B|C, ?layout=snake|rounds
// and ?n=1|5|15." The night is made up (fixture.ts) but rendered by the real components.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import RecapEndCard from "../../components/RecapEndCard.vue";
import RecapPanel from "../../components/RecapPanel.vue";
import { night } from "./fixture";

const VARIANTS = [
  { key: "A", name: "Bent line" },
  { key: "B", name: "Shells" },
  { key: "C", name: "Starburst" },
] as const;
type Key = (typeof VARIANTS)[number]["key"];

const params = () => new URLSearchParams(location.search);
const read = () => {
  const p = params();
  const v = p.get("variant");
  const n = Number(p.get("n"));
  return {
    variant: (VARIANTS.some((x) => x.key === v) ? v : "A") as Key,
    layout: (p.get("layout") === "rounds" ? "rounds" : "snake") as "snake" | "rounds",
    n: (n === 1 || n === 15 ? n : 5) as 1 | 5 | 15,
  };
};
const state = ref(read());
function set(patch: Partial<ReturnType<typeof read>>) {
  state.value = { ...state.value, ...patch };
  const p = params();
  p.set("variant", state.value.variant);
  p.set("layout", state.value.layout);
  p.set("n", String(state.value.n));
  history.replaceState(null, "", `${location.pathname}?${p}`);
}

const current = computed(() => VARIANTS.findIndex((v) => v.key === state.value.variant));
const step = (d: number) =>
  set({ variant: VARIANTS[(current.value + d + VARIANTS.length) % VARIANTS.length]!.key });

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (t?.closest("input, textarea, [contenteditable]")) return;
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
}
onMounted(() => addEventListener("keydown", onKey));
onBeforeUnmount(() => removeEventListener("keydown", onKey));

const data = computed(() => night(state.value.n));
</script>

<template>
  <div class="dr-zones dr-zones--recap proto-page">
    <div class="dr-zones__stage dr-zones__stage--sticky">
      <RecapEndCard
        room-id="prototype"
        :events="data.events"
        :you-id="data.youId"
        :is-host="false"
        expires-on="20 December"
      />
    </div>
    <div class="dr-zones__side">
      <RecapPanel
        :key="`${state.n}`"
        room-id="prototype"
        :events="data.events"
        :you-id="data.youId"
        :prototype="{ variant: state.variant, layout: state.layout }"
      />
    </div>
  </div>

  <div class="proto-switcher" role="toolbar" aria-label="Prototype variants">
    <button type="button" aria-label="Previous variant" @click="step(-1)">←</button>
    <span class="proto-switcher__label"> {{ state.variant }} ({{ VARIANTS[current]!.name }}) </span>
    <button type="button" aria-label="Next variant" @click="step(1)">→</button>
    <span class="proto-switcher__sep" />
    <button
      v-for="n in [1, 5, 15] as const"
      :key="n"
      type="button"
      :aria-pressed="state.n === n"
      @click="set({ n })"
    >
      {{ n }}
    </button>
    <span class="proto-switcher__sep" />
    <button
      type="button"
      :aria-pressed="state.layout === 'rounds'"
      @click="set({ layout: state.layout === 'snake' ? 'rounds' : 'snake' })"
    >
      {{ state.layout }}
    </button>
  </div>
</template>

<style>
.proto-page .proto-large-atom {
  margin: 8px auto 16px;
}
.proto-page {
  padding-bottom: 96px;
}
.proto-switcher {
  position: fixed;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 999px;
  background: #111;
  color: #fff;
  font:
    600 13px/1 system-ui,
    sans-serif;
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.4);
  white-space: nowrap;
}
.proto-switcher button {
  min-width: 32px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.proto-switcher button:hover,
.proto-switcher button[aria-pressed="true"] {
  background: #444;
}
.proto-switcher__label {
  padding: 0 6px;
}
.proto-switcher__sep {
  width: 1px;
  height: 20px;
  background: #555;
  margin: 0 4px;
}
</style>
