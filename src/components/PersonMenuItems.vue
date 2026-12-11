<script setup lang="ts">
// The items of a person's menu, after any Floor item: Rename, Co-Host, Remove. The Waiting Room
// row and the Stage's orbit menu show the same ones; the menu around them handles @action.
import { MenuItem, MenuSeparator } from "@ui-sdk/vue/menu";
import { canCoHost, canRemove } from "../lib/personActions";
import type { WaitingRoomPerson } from "../room/room";

defineProps<{
  person: WaitingRoomPerson;
  isHost?: boolean;
  /** False for Spectators. */
  canBeCoHosts?: boolean;
}>();
</script>

<template>
  <MenuItem class="dr-menu__item" value="rename">Rename…</MenuItem>
  <template v-if="canBeCoHosts && canCoHost(person, Boolean(isHost))">
    <MenuItem v-if="person.isCoHost" class="dr-menu__item" value="revoke">Revoke Co-Host</MenuItem>
    <MenuItem v-else class="dr-menu__item" value="grant">Make Co-Host</MenuItem>
  </template>
  <template v-if="canRemove(person, Boolean(isHost))">
    <MenuSeparator class="dr-menu__sep" />
    <MenuItem class="dr-menu__item dr-menu__item--danger" value="remove">Remove from Room</MenuItem>
  </template>
</template>
