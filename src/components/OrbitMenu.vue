<script setup lang="ts">
// The orbit menu (#88): one UI SDK Menu for every tap target on a diagram. A person gets the
// Floor action first and More…, a submenu of their Waiting Room actions; a crowd lists everyone,
// each a submenu of the same. Under 420px it's a bottom sheet, where UI SDK's submenus take the
// level's place with a way back. Wider, a lone electron gets a real orbit: a dashed ring round
// it with the two actions on it as pills, on the side away from what it goes round (menuFace).
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  type MenuController,
} from "@ui-sdk/vue/menu";
import { computed, ref, watch } from "vue";
import { afterMenuCloses } from "../lib/afterMenuCloses";
import { useMenuPresentation } from "../lib/mediaQuery";
import { confirmRemove } from "../lib/personActions";
import type { StageActions } from "../lib/stageActions";
import { menuFace, type Face, type Target } from "../lib/stageTargets";
import ArrowGlyph from "./ArrowGlyph.vue";
import Electron from "./Electron.vue";
import OrbitPersonItems from "./OrbitPersonItems.vue";

const props = defineProps<{
  controller: MenuController<string>;
  targets: Target[];
  actions: StageActions;
  /** The drawing's horizontal middle, in its units. */
  middle: number;
  /** A target's rendered width in CSS px. */
  size: (target: Target) => number;
  scale: number;
  /** The px free round a target. */
  room: (target: Target) => { left: number; right: number; above: number; below: number };
}>();
const emit = defineEmits<{
  rename: [targetKey: string, personId: string];
  /** The target the menu is for, which an orbit anchors to. */
  anchor: [targetKey: string];
  /** The menu has finished closing. */
  closed: [];
}>();

const presentation = useMenuPresentation();
const sheet = computed(() => presentation.value === "sheet");

const targetKey = ref<string | null>(null);
const target = computed(() => props.targets.find((t) => t.key === targetKey.value) ?? null);
const crowd = computed(() => (target.value?.people.length ?? 0) > 1);
const holds = (personId: string) => props.actions.holders.includes(personId);
const floorOnly = computed(() => Boolean(target.value?.floorOnly));

/** A lone electron's own orbit, on anything wider than a phone. */
const orbit = computed(() => !sheet.value && !crowd.value);
/**
 * The dashed ring's radius: at least 50, so the Floor pill's lift stays clear of More…. Round the
 * Center or the Chair, which have the one pill, it hugs them inside the drawing's own labels.
 */
const ring = computed(() => {
  const electron = (target.value?.radius ?? 14) * props.scale;
  return floorOnly.value ? electron + 8 : Math.max(50, electron + 22);
});

/** How far each layout reaches from the target's centre, in px. */
const reach = computed(() => {
  const half = target.value ? props.size(target.value) / 2 : 0;
  return {
    beside: crowd.value ? half + 236 : ring.value * 0.914 + 130,
    below: crowd.value ? half + 200 : ring.value + 110,
  };
});

/** Bumped at each open, so the side is chosen against the page as it is then. */
const opens = ref(0);
const face = computed<Face>(() => {
  void opens.value;
  const t = target.value;
  if (!t) return "right";
  const free = props.room(t);
  const { beside, below } = reach.value;
  return menuFace(
    t,
    props.middle,
    (f) => free[f === "bottom" ? "below" : f] >= (f === "bottom" ? below : beside),
  );
});

/**
 * The orbit's box, and where in it the electron's centre sits. The stylesheet keeps the centre
 * on the electron; the same numbers place it for a browser without CSS anchor positioning.
 */
const box = computed(() => {
  const cy = ring.value + 22;
  if (face.value === "bottom") return { width: 200, height: 2 * ring.value + 110, cx: 100, cy };
  return { width: 262, height: 2 * ring.value + 44, cx: face.value === "right" ? 72 : 190, cy };
});
/**
 * The ring stays on its electron, so by an edge it's the pills that give way: how far they move
 * to stay on screen, and inside the card.
 */
const nudge = computed(() => {
  void opens.value;
  const t = target.value;
  if (!t) return { x: 0, y: 0 };
  const free = props.room(t);
  const shift = (before: number, after: number, needBefore: number, needAfter: number) =>
    Math.max(needBefore - before, 0) + Math.min(after - needAfter, 0);
  // Half the widest pill, and a margin, either side of a stack under the ring.
  if (face.value === "bottom") return { x: shift(free.left, free.right, 82, 82), y: 0 };
  const { beside } = reach.value;
  return {
    x: shift(
      free.left,
      free.right,
      face.value === "left" ? beside : 0,
      face.value === "right" ? beside : 0,
    ),
    // How far the pills beside reach above and below the electron's centre, with a margin.
    y: shift(
      free.above,
      free.below,
      floorOnly.value ? 30 : ring.value * 0.407 + 30,
      floorOnly.value ? 30 : ring.value * 0.695 + 30,
    ),
  };
});

const px = (value: number) => `${value.toFixed(1)}px`;
const orbitStyle = computed(() => ({
  "--ring": px(ring.value),
  "--nudge-x": px(nudge.value.x),
  "--nudge-y": px(nudge.value.y),
  "--cx": px(box.value.cx),
  "--cy": px(box.value.cy),
  width: px(box.value.width),
  height: px(box.value.height),
}));

const placement = computed(() => {
  const side = face.value;
  if (orbit.value && target.value) {
    const depth = side === "bottom" ? box.value.cy : 72;
    const sideOffset = -(props.size(target.value) / 2 + depth);
    return { side, align: "center" as const, sideOffset };
  }
  // A crowd's card opens beside the cluster and runs down from it.
  return {
    side: crowd.value ? side : ("bottom" as const),
    align: crowd.value && side !== "bottom" ? ("start" as const) : ("center" as const),
    sideOffset: 8,
  };
});
function show(key: unknown) {
  if (typeof key !== "string") return;
  targetKey.value = key;
  emit("anchor", key);
}

/** Submenus carry on the way the pills went. */
const outward = computed(() => (face.value === "left" ? "left" : "right"));

// Removing asks once the menu has closed and handed focus back; renaming is the targets' job.
const closing = afterMenuCloses();

async function remove(personId: string, nickname: string) {
  if (await confirmRemove(nickname)) {
    props.actions.send({ type: "remove-person", personId });
  }
}

/** Runs an item, whose value is "<personId>:<action>". */
function act(value: string) {
  const at = value.lastIndexOf(":");
  const personId = value.slice(0, at);
  const action = value.slice(at + 1);
  if (action === "floor") {
    props.actions.send({ type: holds(personId) ? "take-floor" : "give-floor", personId });
  } else if (action === "rename") {
    emit("rename", targetKey.value!, personId);
  } else if (action === "remove") {
    const who = props.actions.people.find((p) => p.id === personId);
    if (who) closing.later(() => void remove(personId, who.nickname));
  } else if (action === "grant") {
    props.actions.send({ type: "grant-co-host", personIds: [personId] });
  } else if (action === "revoke") {
    props.actions.send({ type: "revoke-co-host", personId });
  }
}

function settled(open: boolean) {
  closing.settled(open);
  if (!open) emit("closed");
}

// Whoever the menu was about has left the drawing: there's nothing left to offer.
watch(target, (now) => {
  if (!now && props.controller.isOpen()) props.controller.close();
});
</script>

<template>
  <Menu
    :controller="controller"
    :presentation="presentation"
    @payload-change="show"
    @open-change="(open: boolean) => open && opens++"
    @action="act"
    @open-change-complete="settled"
  >
    <MenuContent
      class="dr-menu dr-orbit-menu"
      :class="[
        crowd && 'dr-orbit-menu--crowd',
        orbit && `dr-orbit-menu--orbit dr-orbit-menu--${face}`,
        orbit && floorOnly && 'dr-orbit-menu--one',
      ]"
      :style="orbit ? orbitStyle : undefined"
      :side="placement.side"
      :align="placement.align"
      :side-offset="placement.sideOffset"
      :collision-padding="8"
    >
      <!-- A crowd: everyone in it -->
      <MenuGroup v-if="target && crowd" class="dr-menu__group">
        <MenuGroupLabel class="dr-menu__title"
          >{{ target.people.length }} people here</MenuGroupLabel
        >
        <MenuSub v-for="p in target.people" :key="p.personId">
          <MenuSubTrigger class="dr-menu__item dr-orbit-menu__person" :label="p.nickname">
            <!-- In a sheet, the opened row is the way back -->
            <span v-if="sheet" class="dr-orbit-menu__back"><ArrowGlyph direction="up" />Back</span>
            <span class="dr-orbit-menu__row">
              <Electron :name="p.nickname" size="sm" layout="row" />
              <span v-if="holds(p.personId)" class="dr-orbit-menu__has">Has the Floor</span>
            </span>
          </MenuSubTrigger>
          <MenuSubContent class="dr-menu dr-orbit-menu__sub" :side="outward">
            <OrbitPersonItems
              :person-id="p.personId"
              :nickname="p.nickname"
              :actions="actions"
              :floor-only="floorOnly"
              :side="outward"
              :sheet="sheet"
            />
          </MenuSubContent>
        </MenuSub>
      </MenuGroup>
      <OrbitPersonItems
        v-else-if="target"
        :person-id="target.people[0]!.personId"
        :nickname="target.people[0]!.nickname"
        :actions="actions"
        :floor-only="floorOnly"
        :side="outward"
        :sheet="sheet"
      />
    </MenuContent>
  </Menu>
</template>
