<script setup lang="ts">
// The orbit menu (#88): one UI SDK Menu for every tap target on a diagram. A person's view has
// the Floor action first (give, add or take back) and More…, which swaps in their Waiting Room
// actions; a crowd's lists everyone, each leading to their own view, with Back. Under 420px it's
// a bottom sheet titled with the name. Wider, a lone electron gets a real orbit: a dashed ring
// round it with the two actions on it as pills, laid toward the drawing's middle so it stays on
// the Stage. The views share one menu (not submenus), so there is only ever one Back.
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  type MenuController,
} from "@ui-sdk/vue/menu";
import { computed, nextTick, ref, watch } from "vue";
import { useMenuPresentation } from "../lib/mediaQuery";
import { confirmRemove } from "../lib/personActions";
import type { StageActions } from "../lib/stageActions";
import type { Target } from "../lib/stageTargets";
import ArrowGlyph from "./ArrowGlyph.vue";
import Electron from "./Electron.vue";
import PersonMenuItems from "./PersonMenuItems.vue";

const props = defineProps<{
  controller: MenuController<string>;
  targets: Target[];
  actions: StageActions;
  /** The drawing's horizontal middle, in its units: the orbit's pills point toward it. */
  middle: number;
  /** A target's rendered width in CSS px. */
  size: (target: Target) => number;
  scale: number;
}>();
const emit = defineEmits<{
  rename: [targetKey: string, personId: string];
  /** The menu has finished closing. */
  closed: [];
}>();

const presentation = useMenuPresentation();

const targetKey = ref<string | null>(null);
const target = computed(() => props.targets.find((t) => t.key === targetKey.value) ?? null);

type View = "crowd" | "person" | "more";
/** Where the open menu has got to. Null: where it opens. */
const step = ref<{ view: View; personId: string | null } | null>(null);

/** The person on show: the target's only one, or the one chosen from a crowd. */
const person = computed(() => {
  const t = target.value;
  if (!t) return null;
  const id = step.value?.personId ?? (t.people.length === 1 ? t.people[0]!.personId : null);
  return t.people.find((p) => p.personId === id) ?? null;
});
const crowd = computed(() => (target.value?.people.length ?? 0) > 1);
const view = computed<View>(() => {
  if (!person.value) return "crowd";
  return step.value?.view ?? "person";
});

/** Their Waiting Room entry, which says what their menu may offer. */
const listed = computed(
  () => props.actions.people.find((p) => p.id === person.value?.personId) ?? null,
);
const holds = (personId: string) => props.actions.holders.includes(personId);
const floorOnly = computed(() => Boolean(target.value?.floorOnly));
const floorLabel = computed(() => {
  if (!person.value) return "";
  if (holds(person.value.personId)) return "Take it back";
  return props.actions.holders.length ? "Add to the Floor" : "Give the Floor";
});
const hasMore = computed(() => !floorOnly.value && listed.value !== null);

/** A lone electron's own orbit, on anything wider than a phone. */
const orbit = computed(
  () => presentation.value === "popover" && !crowd.value && view.value === "person",
);
/** The side of the electron the pills go: toward the middle of the drawing. */
const side = computed<"left" | "right">(() =>
  target.value && target.value.x > props.middle ? "left" : "right",
);
/** Half the name's room beside the ring, so the popup can centre the ring on the electron. */
const HALF = 72;
// At least 50, so the Floor pill and its 6px lift stay clear of More… below it.
const ring = computed(() => Math.max(50, (target.value?.radius ?? 14) * props.scale + 22));
const placement = computed(() => {
  if (!orbit.value || !target.value) {
    return { side: "bottom" as const, align: "center" as const, sideOffset: 8 };
  }
  return {
    side: side.value,
    align: "center" as const,
    sideOffset: -(props.size(target.value) / 2 + HALF),
  };
});

const content = ref<HTMLElement | null>(null);
const menuElement = () => content.value?.closest<HTMLElement>('[role="menu"]') ?? null;

/** Swaps what the menu shows, keeping focus inside it, and lands on `focus`. */
async function show(view: View, personId: string | null, focus: string) {
  menuElement()?.focus();
  step.value = { view, personId };
  await nextTick();
  content.value?.querySelector<HTMLElement>(focus)?.focus();
}

// The first of their actions: Rename.
const toMore = () =>
  show("more", person.value!.personId, '.dr-orbit-menu__actions [role="menuitem"]');
function back() {
  const id = person.value?.personId ?? null;
  if (view.value === "more") return show("person", id, '[data-value="more"]');
  return show("crowd", null, `[data-value="person:${id}"]`);
}

async function remove(personId: string, nickname: string) {
  if (await confirmRemove(nickname)) {
    props.actions.send({ type: "remove-person", personId });
  }
}

// Removing opens once the menu has closed and handed focus back; renaming is the targets' job.
let removing: { personId: string; nickname: string } | null = null;

function act(value: string) {
  if (value.startsWith("person:")) {
    void show("person", value.slice("person:".length), '[data-value="floor"]');
    return;
  }
  if (value === "more") return void toMore();
  if (value === "back") return void back();
  const who = listed.value;
  const chosen = person.value;
  if (!chosen) return;
  const personId = chosen.personId;
  if (value === "floor") {
    props.actions.send({ type: holds(personId) ? "take-floor" : "give-floor", personId });
  } else if (value === "rename") {
    emit("rename", targetKey.value!, personId);
  } else if (value === "remove" && who) {
    removing = { personId, nickname: who.nickname };
  } else if (value === "grant") {
    props.actions.send({ type: "grant-co-host", personIds: [personId] });
  } else if (value === "revoke") {
    props.actions.send({ type: "revoke-co-host", personId });
  }
}

function settled(open: boolean) {
  if (open) return;
  step.value = null;
  const gone = removing;
  removing = null;
  if (gone) void remove(gone.personId, gone.nickname);
  emit("closed");
}

/** The right arrow opens More…, the left goes back, as in a submenu. */
function arrow(event: KeyboardEvent) {
  const on = (document.activeElement as HTMLElement | null)?.dataset.value;
  if (event.key === "ArrowRight" && on === "more") {
    event.preventDefault();
    void toMore();
  } else if (
    event.key === "ArrowLeft" &&
    (view.value === "more" || (view.value === "person" && crowd.value))
  ) {
    event.preventDefault();
    void back();
  }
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
    @payload-change="(key: unknown) => (targetKey = (key as string | undefined) ?? targetKey)"
    @open-change="(open: boolean) => open && (step = null)"
    @action="act"
    @open-change-complete="settled"
  >
    <MenuContent
      class="dr-menu dr-orbit-menu"
      :class="[orbit && 'dr-orbit-menu--orbit', orbit && floorOnly && 'dr-orbit-menu--one']"
      :style="orbit ? { '--ring': `${ring.toFixed(1)}px` } : undefined"
      :side="placement.side"
      :align="placement.align"
      :side-offset="placement.sideOffset"
      :collision-padding="8"
    >
      <div ref="content" class="dr-orbit-menu__content" @keydown="arrow">
        <!-- A crowd: everyone in it -->
        <MenuGroup v-if="view === 'crowd' && target" class="dr-menu__group">
          <MenuGroupLabel class="dr-menu__title"
            >{{ target.people.length }} people here</MenuGroupLabel
          >
          <MenuItem
            v-for="p in target.people"
            :key="p.personId"
            class="dr-menu__item dr-orbit-menu__person"
            :value="`person:${p.personId}`"
            :data-value="`person:${p.personId}`"
            :label="p.nickname"
            :close-on-select="false"
          >
            <Electron :name="p.nickname" size="sm" layout="row" />
            <span v-if="holds(p.personId)" class="dr-orbit-menu__has">Has the Floor</span>
          </MenuItem>
        </MenuGroup>

        <template v-else-if="person">
          <MenuItem
            v-if="view === 'more' || crowd"
            class="dr-menu__item dr-orbit-menu__back"
            value="back"
            data-value="back"
            :close-on-select="false"
          >
            <ArrowGlyph direction="up" />Back
          </MenuItem>
          <MenuGroup class="dr-menu__group dr-orbit-menu__actions">
            <MenuGroupLabel class="dr-menu__title" :title="person.nickname">{{
              person.nickname
            }}</MenuGroupLabel>
            <template v-if="view === 'person'">
              <MenuItem class="dr-menu__item dr-orbit-menu__floor" value="floor" data-value="floor">
                {{ floorLabel }}
              </MenuItem>
              <MenuItem
                v-if="hasMore"
                class="dr-menu__item dr-orbit-menu__more"
                value="more"
                data-value="more"
                :close-on-select="false"
              >
                More…
              </MenuItem>
            </template>
            <PersonMenuItems
              v-else-if="listed"
              :person="listed"
              :is-host="actions.isHost"
              can-be-co-hosts
            />
          </MenuGroup>
        </template>
      </div>
    </MenuContent>
  </Menu>
</template>
