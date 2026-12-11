<script setup lang="ts">
// One person's actions in the orbit menu (#88): the Floor first (give, add or take back), then
// More…, a submenu of their Waiting Room actions. Item values carry the person, since a crowd's
// menu holds everyone's: "<personId>:<action>".
import {
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@ui-sdk/vue/menu";
import { computed } from "vue";
import type { StageActions } from "../lib/stageActions";
import ArrowGlyph from "./ArrowGlyph.vue";
import PersonMenuItems from "./PersonMenuItems.vue";

const props = defineProps<{
  personId: string;
  nickname: string;
  actions: StageActions;
  /** Only the Floor to take back: no More…. */
  floorOnly: boolean;
  /** Which way More… opens, wider than a phone. */
  side: "left" | "right";
  /** In a sheet, More…'s opened row is the way back. */
  sheet: boolean;
}>();

/** Their Waiting Room entry, which says what their menu may offer. */
const listed = computed(() => props.actions.people.find((p) => p.id === props.personId));
const floorLabel = computed(() => {
  if (props.actions.holders.includes(props.personId)) return "Take it back";
  return props.actions.holders.length ? "Add to the Floor" : "Give the Floor";
});
</script>

<template>
  <MenuGroup class="dr-menu__group">
    <MenuGroupLabel class="dr-menu__title" :title="nickname">{{ nickname }}</MenuGroupLabel>
    <MenuItem class="dr-menu__item dr-orbit-menu__floor" :value="`${personId}:floor`">
      {{ floorLabel }}
    </MenuItem>
    <MenuSub v-if="!floorOnly && listed">
      <MenuSubTrigger class="dr-menu__item dr-orbit-menu__more">
        <span v-if="sheet" class="dr-orbit-menu__back"><ArrowGlyph direction="up" />Back</span>
        <span class="dr-orbit-menu__row">More…</span>
      </MenuSubTrigger>
      <MenuSubContent class="dr-menu dr-orbit-menu__sub" :side="side">
        <MenuGroup class="dr-menu__group">
          <MenuGroupLabel class="dr-menu__title" :title="nickname">{{ nickname }}</MenuGroupLabel>
          <!-- Spectators are never on a diagram, so whoever is can be a Co-Host -->
          <PersonMenuItems
            :person="listed"
            :is-host="actions.isHost"
            :value-prefix="`${personId}:`"
            can-be-co-hosts
          />
        </MenuGroup>
      </MenuSubContent>
    </MenuSub>
  </MenuGroup>
</template>
