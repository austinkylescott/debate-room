<script setup lang="ts">
// The orbit menu's way in (#88): invisible tap targets over a Stage diagram's electrons, for a
// Host or Co-Host only. Each is a button, at least 44px as rendered; electrons too close to tap
// apart share one, which lists them (lib/stageTargets.ts). Everyone else gets nothing at all,
// so nothing changes for them. The diagram renders this only once its positions are public.
// Give it to the diagram's positioned box; `box` is that box in the drawing's units.
import { createMenuController, MenuTrigger } from "@ui-sdk/vue/menu";
import { computed, nextTick, ref, watch } from "vue";
import { afterMenuCloses } from "../lib/afterMenuCloses";
import { useStageActions } from "../lib/stageActions";
import {
  actionsName,
  stageTargets,
  TARGET_SIZE,
  type Target,
  type TargetSeat,
} from "../lib/stageTargets";
import { pct } from "../lib/useDiagram";
import OrbitMenu from "./OrbitMenu.vue";
import RenamePopover from "./RenamePopover.vue";

const props = defineProps<{
  seats: TargetSeat[];
  box: { x?: number; y?: number; width: number; height: number };
  /** CSS px one drawing unit renders at. */
  scale: number;
}>();

const actions = useStageActions();
const menu = createMenuController<string>();
const targets = computed(() => (actions.value ? stageTargets(props.seats, props.scale) : []));

/** Someone's target, if the menu has anything to offer on it. */
const offered = computed(() =>
  targets.value.filter(
    (t) => !t.floorOnly || t.people.some((p) => actions.value?.holders.includes(p.personId)),
  ),
);

const style = (t: Target) => ({
  left: pct(t.x - (props.box.x ?? 0), props.box.width),
  top: pct(t.y - (props.box.y ?? 0), props.box.height),
  width: pct(t.width, props.box.width),
  height: pct(t.height, props.box.height),
});

const root = ref<HTMLElement | null>(null);
const triggerFor = (key: string) =>
  root.value?.querySelector<HTMLElement>(`[data-target="${CSS.escape(key)}"]`) ?? null;

/** The px free round a target, which says which side of it the menu has room on. */
function room(t: Target) {
  const el = triggerFor(t.key);
  if (!el) return { left: 0, right: 0, above: 0, below: 0 };
  const at = el.getBoundingClientRect();
  const x = at.left + at.width / 2;
  const page = document.documentElement;
  // An orbit stays on the Stage's card; a crowd's list is a card of its own.
  const card = t.people.length > 1 ? null : el.closest(".stage")?.getBoundingClientRect();
  return {
    left: x - Math.max(card?.left ?? 0, 0),
    right: Math.min(card?.right ?? page.clientWidth, page.clientWidth) - x,
    above: at.top + at.height / 2,
    below: page.clientHeight - (at.top + at.height / 2),
  };
}

/** The target an open orbit is centred on, kept while the menu closes. */
const anchored = ref<string | null>(null);

// Rename opens beside the electron once the menu has closed and handed focus back.
const renaming = ref<{ personId: string; anchor: () => HTMLElement | null } | null>(null);
const closing = afterMenuCloses();
function rename(key: string, personId: string) {
  closing.later(() => (renaming.value = { personId, anchor: () => triggerFor(key) }));
}

// A target can go while it holds focus (the Center loses the Floor): move to the next one
// rather than drop focus to the page.
watch(
  () => offered.value.map((t) => t.key).join(" "),
  async () => {
    const had = root.value?.contains(document.activeElement);
    if (!had) return;
    await nextTick();
    if (document.activeElement === document.body) {
      root.value?.querySelector<HTMLElement>("button")?.focus();
    }
  },
);
</script>

<template>
  <div v-if="actions" ref="root" class="dr-targets">
    <MenuTrigger
      v-for="target in offered"
      :key="target.key"
      class="dr-targets__target"
      :class="{ 'is-crowd': target.people.length > 1, 'is-anchor': anchored === target.key }"
      :controller="menu"
      :payload="target.key"
      :data-target="target.key"
      :aria-label="actionsName(target.people)"
      :style="style(target)"
    >
      <!-- The orbit's own anchor: UI SDK keeps the button's anchor name for itself -->
      <span class="dr-targets__anchor" />
    </MenuTrigger>
    <OrbitMenu
      :controller="menu"
      :targets="offered"
      :actions="actions"
      :middle="(box.x ?? 0) + box.width / 2"
      :size="(t: Target) => Math.max(TARGET_SIZE, t.width * scale)"
      :room="room"
      :scale="scale"
      @rename="rename"
      @anchor="(key: string) => (anchored = key)"
      @closed="closing.settled(false)"
    />
    <RenamePopover
      v-if="renaming"
      :key="renaming.personId"
      :person-id="renaming.personId"
      :anchor="renaming.anchor"
      :actions="actions"
      @close="renaming = null"
    />
  </div>
</template>
