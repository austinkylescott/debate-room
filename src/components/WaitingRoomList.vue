<script setup lang="ts">
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@ui-sdk/vue/menu";
import { ref, watch } from "vue";
import { afterMenuCloses } from "../lib/afterMenuCloses";
import { useMenuPresentation } from "../lib/mediaQuery";
import { asStored, confirmRemove, RENAME_MESSAGES } from "../lib/personActions";
import { useEditRow } from "../lib/useEditRow";
import { useMoveState } from "../lib/surviveMove";
import { NICKNAME_MAX_LENGTH, type WaitingRoomPerson } from "../room/room";
import BusyButton from "./BusyButton.vue";
import Electron from "./Electron.vue";
import MoreGlyph from "./MoreGlyph.vue";
import PersonMenuItems from "./PersonMenuItems.vue";
import TextField from "./TextField.vue";

const props = defineProps<{
  people: WaitingRoomPerson[];
  youId: string;
  /** Rename and remove: the Host and Co-Hosts. */
  canManage?: boolean;
  /** Make and revoke Co-Hosts, and remove them: the Host only. */
  isHost?: boolean;
  /** Spectators can't be Co-Hosts. */
  canBeCoHosts?: boolean;
  /** This is the Spectators' list: their electrons sit on the dashed outer shell. */
  spectators?: boolean;
  /** The Room refused the rename just sent: shown on the open row's field. */
  renameError?: string | null;
  /**
   * Who has the Floor, when people here can be given it: each row's actions then give them
   * the Floor, or take it back. Only for someone who runs the Room (`canManage`).
   */
  floorHolders?: readonly string[];
}>();
const emit = defineEmits<{
  rename: [personId: string, nickname: string];
  remove: [personId: string];
  grant: [personId: string];
  revoke: [personId: string];
  giveFloor: [personId: string];
  takeFloor: [personId: string];
}>();

const list = ref<HTMLUListElement | null>(null);
// The open row, its draft, the refusal and the open menu are the page's (surviveMove.ts), so
// they outlive this list being mounted anew in the other zone.
const move = useMoveState();
const {
  editingId,
  draft,
  open: openRename,
  close: closeRename,
} = useEditRow(
  list,
  (id) => `[data-person-id="${CSS.escape(id)}"] .dr-menu-trigger`,
  "renameField",
  move,
);
const presentation = useMenuPresentation();

// The menu's trigger is gone once the row turns into the form: focus goes to the field.
function startRename(person: WaitingRoomPerson) {
  refused.value = false;
  void openRename(person.id, person.nickname);
}

/** The nickname sent, as the Room will store it; the row stays open until it lands or is refused. */
const saving = move.saving;

function saveRename(person: WaitingRoomPerson) {
  if (saving.value !== null) return;
  const nickname = asStored(draft.value);
  if (nickname === person.nickname) {
    void closeRename();
    return;
  }
  saving.value = nickname;
  emit("rename", person.id, draft.value);
}

function cancelRename() {
  saving.value = null;
  refused.value = false;
  void closeRename();
}

watch(
  () => props.people.find((p) => p.id === editingId.value)?.nickname,
  (nickname) => {
    if (saving.value !== null && nickname === saving.value) cancelRename();
  },
);

// A refusal keeps the row open with the Room's words on the field, which takes focus.
// Only a refusal of this row's save shows: a row opened later starts clean.
const refused = move.refused;
watch(
  () => props.renameError,
  (error) => {
    if (!error || saving.value === null) return;
    saving.value = null;
    refused.value = true;
  },
);

async function remove(person: WaitingRoomPerson) {
  if (await confirmRemove(person.nickname)) emit("remove", person.id);
}

// Renaming and removing open once the menu has handed focus back.
const menu = afterMenuCloses();

function act(person: WaitingRoomPerson, action: unknown) {
  if (action === "rename") menu.later(() => void startRename(person));
  else if (action === "remove") menu.later(() => void remove(person));
  else if (action === "grant") emit("grant", person.id);
  else if (action === "revoke") emit("revoke", person.id);
  else if (action === "give-floor") emit("giveFloor", person.id);
  else if (action === "take-floor") emit("takeFloor", person.id);
}
</script>

<template>
  <ul ref="list" class="people waiting-room">
    <li
      v-for="person in people"
      :key="person.id"
      :data-person-id="person.id"
      :class="{ you: person.id === youId }"
    >
      <form
        v-if="editingId === person.id"
        class="rename-row"
        @submit.prevent="saveRename(person)"
        @keydown.esc="cancelRename"
      >
        <TextField
          ref="renameField"
          v-model="draft"
          :label="`New nickname for ${person.nickname}`"
          hide-label
          :messages="RENAME_MESSAGES"
          :error="refused ? renameError : null"
          :maxlength="NICKNAME_MAX_LENGTH"
          pattern=".*\S.*"
          required
        />
        <span class="rename-row__actions">
          <BusyButton type="submit" :busy="saving !== null" busy-label="Saving…">Save</BusyButton>
          <button type="button" @click="cancelRename">Cancel</button>
        </span>
      </form>
      <template v-else>
        <!-- The Host and Co-Host tags say the role in words, so no role badge on the disc. -->
        <Electron :name="person.nickname" layout="row" :spectator="spectators" />
        <span
          v-if="person.isHost || person.isCoHost || person.id === youId"
          class="dr-people__tags"
        >
          <span v-if="person.isHost" class="dr-tag dr-tag--host">
            <svg viewBox="0 0 14 14" aria-hidden="true">
              <path d="M1,11 L2,4 L5,7 L7,2 L9,7 L12,4 L13,11Z" />
            </svg>
            Host
          </span>
          <span v-if="person.isCoHost" class="dr-tag dr-tag--cohost">Co-Host</span>
          <span v-if="person.id === youId" class="dr-tag dr-tag--outline">You</span>
        </span>
        <Menu
          v-if="canManage"
          :presentation="presentation"
          :open="move.menuFor.value === person.id"
          @open-change="
            (open: boolean) => {
              if (open) move.menuFor.value = person.id;
              else if (move.menuFor.value === person.id) move.menuFor.value = null;
            }
          "
          @action="(value: unknown) => act(person, value)"
          @open-change-complete="menu.settled"
        >
          <MenuTrigger class="dr-menu-trigger" :aria-label="`Actions for ${person.nickname}`">
            <MoreGlyph />
          </MenuTrigger>
          <MenuContent class="dr-menu">
            <template v-if="floorHolders">
              <MenuItem
                v-if="floorHolders.includes(person.id)"
                class="dr-menu__item"
                value="take-floor"
              >
                Take the Floor back
              </MenuItem>
              <MenuItem v-else class="dr-menu__item" value="give-floor">Give the Floor</MenuItem>
              <MenuSeparator class="dr-menu__sep" />
            </template>
            <PersonMenuItems :person="person" :is-host="isHost" :can-be-co-hosts="canBeCoHosts" />
          </MenuContent>
        </Menu>
      </template>
    </li>
  </ul>
</template>
