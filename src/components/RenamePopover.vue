<script setup lang="ts">
// Rename from the Stage (#88): the Waiting Room row's rename field, beside the person's
// electron (a sheet under 420px). It stays open until the Room takes the nickname or refuses
// it on the field, and Escape, Cancel or saving hands focus back to the electron.
import { Popover, PopoverContent, PopoverTitle } from "@ui-sdk/vue/popover";
import { computed, onMounted, ref, watch } from "vue";
import { useMenuPresentation } from "../lib/mediaQuery";
import { asStored, RENAME_MESSAGES } from "../lib/personActions";
import type { StageActions } from "../lib/stageActions";
import { NICKNAME_MAX_LENGTH } from "../room/room";
import BusyButton from "./BusyButton.vue";
import TextField from "./TextField.vue";

const props = defineProps<{
  personId: string;
  /** Their electron's tap target. */
  anchor: () => HTMLElement | null;
  actions: StageActions;
}>();
const emit = defineEmits<{ close: [] }>();

const presentation = useMenuPresentation();
const nickname = computed(
  () => props.actions.people.find((p) => p.id === props.personId)?.nickname,
);
const was = nickname.value ?? "";
const draft = ref(was);
const open = ref(false);
// Opened once it's on the page, so the anchor is read and focus goes to the field.
onMounted(() => (open.value = true));

/** The nickname sent and not yet landed, and whether the Room refused it. */
const saving = ref<string | null>(null);
const refused = ref(false);

function save() {
  if (saving.value !== null) return;
  const sent = asStored(draft.value);
  if (sent === nickname.value) {
    open.value = false;
    return;
  }
  saving.value = sent;
  refused.value = false;
  props.actions.send({ type: "rename-person", personId: props.personId, nickname: draft.value });
}

watch(nickname, (now) => {
  if (now === undefined || (saving.value !== null && now === saving.value)) open.value = false;
});
watch(
  () => props.actions.renameError,
  (error) => {
    if (!error || saving.value === null) return;
    saving.value = null;
    refused.value = true;
  },
);

function closed(now: boolean) {
  if (!now) emit("close");
}
</script>

<template>
  <Popover
    v-model:open="open"
    :presentation="presentation"
    modal="trap-focus"
    @open-change-complete="closed"
  >
    <PopoverContent
      class="dr-menu dr-rename"
      :anchor="anchor()"
      initial-focus="input"
      :final-focus="anchor"
      :side-offset="8"
    >
      <PopoverTitle class="dr-menu__title">Rename {{ was }}</PopoverTitle>
      <form class="dr-rename__form" @submit.prevent="save">
        <TextField
          v-model="draft"
          :label="`New nickname for ${was}`"
          hide-label
          :messages="RENAME_MESSAGES"
          :error="refused ? actions.renameError : null"
          :maxlength="NICKNAME_MAX_LENGTH"
          pattern=".*\S.*"
          required
        />
        <span class="dr-rename__actions">
          <BusyButton type="submit" :busy="saving !== null" busy-label="Saving…">Save</BusyButton>
          <button type="button" @click="open = false">Cancel</button>
        </span>
      </form>
    </PopoverContent>
  </Popover>
</template>
