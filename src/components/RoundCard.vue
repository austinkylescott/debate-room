<script setup lang="ts">
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuItemIndicator,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/vue/menu";
import { afterMenuCloses } from "../lib/afterMenuCloses";
import { formatOptions } from "../lib/selectOptions";
import { ask } from "../lib/ask";
import { useMenuPresentation } from "../lib/mediaQuery";
import { useEditRow } from "../lib/useEditRow";
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import type { Pack } from "../content/packs";
import { SHAPES, type ShapeFill } from "../design/shapes";
import {
  DEFAULT_SIDES,
  defaultSetup,
  type Format,
  FORMAT_NAMES,
  FORMATS,
  type LineupIntent,
  MAX_EXCHANGE_SECONDS,
  MIN_EXCHANGE_SECONDS,
  type NewPrompt,
  type Prompt,
  PROMPT_MAX_LENGTH,
  type Round,
  SIDE_MAX_LENGTH,
} from "../room/lineup";
import type { WaitingRoomPerson } from "../room/room";
import ArrowGlyph from "./ArrowGlyph.vue";
import MoreGlyph from "./MoreGlyph.vue";
import PromptPicker from "./PromptPicker.vue";
import SelectField from "./SelectField.vue";
import ShapeIcon from "./ShapeIcon.vue";
import TextField from "./TextField.vue";

const PROMPT_MESSAGES = { invalid: "Write the Prompt, or Cancel to keep it as it was." };
const SIDE_MESSAGES = { invalid: "Give this Side a name, so people know where to stand." };
const TIMER_MESSAGES = {
  invalid: `Pick ${MIN_EXCHANGE_SECONDS} to ${MAX_EXCHANGE_SECONDS} seconds, in steps of 5.`,
};

const props = withDefaults(
  defineProps<{
    round: Round;
    index: number;
    count: number;
    /** Who can be picked as a Surrounded Center. */
    people: WaitingRoomPerson[];
    /** The Round's varying fill (its badge on the rundown), for its Format glyph. */
    fill?: ShapeFill;
  }>(),
  { fill: "mustard" },
);
const emit = defineEmits<{ send: [intent: LineupIntent] }>();

const number = computed(() => props.index + 1);
const presentation = useMenuPresentation();

const pickerOpen = ref(props.round.prompts.length === 0);
const picker = useTemplateRef<{ focus(): void }>("picker");
const pickButton = useTemplateRef<HTMLButtonElement>("pickButton");

async function openPicker() {
  pickerOpen.value = true;
  await nextTick();
  picker.value?.focus();
}

async function closePicker() {
  pickerOpen.value = false;
  await nextTick();
  pickButton.value?.focus();
}

function changeFormat(format: Format) {
  emit("send", { type: "set-round-setup", roundId: props.round.id, setup: defaultSetup(format) });
}

function changeSide(which: 0 | 1, name: string) {
  if (props.round.setup.format !== "middle-ground") return;
  const sides: [string, string] = [...props.round.setup.sides];
  sides[which] = name;
  emit("send", {
    type: "set-round-setup",
    roundId: props.round.id,
    setup: { ...props.round.setup, sides },
  });
}

/** Adds Prompts, and takes a Pack's suggested Sides if this Round's are still the placeholders. */
function addPrompts(prompts: NewPrompt[], pack?: Pack) {
  emit("send", { type: "add-prompts", roundId: props.round.id, prompts });
  const setup = props.round.setup;
  if (setup.format !== "middle-ground" || !pack?.sides) return;
  if (setup.sides.some((side, i) => side !== DEFAULT_SIDES[i])) return;
  emit("send", {
    type: "set-round-setup",
    roundId: props.round.id,
    setup: { ...setup, sides: [...pack.sides] },
  });
}

function changeSurrounded(change: { centerId?: string | null; exchangeSeconds?: number }) {
  if (props.round.setup.format !== "surrounded") return;
  emit("send", {
    type: "set-round-setup",
    roundId: props.round.id,
    setup: { ...props.round.setup, ...change },
  });
}

const card = ref<HTMLElement | null>(null);
/** Edit swaps the Prompt's row for a form: focus goes to its field, then back to its menu. */
const {
  editingId,
  draft,
  open: openEdit,
  close: closeEdit,
} = useEditRow(card, (id) => `[data-prompt-id="${CSS.escape(id)}"] .dr-menu-trigger`, "editField");

function saveEdit(prompt: Prompt) {
  emit("send", {
    type: "edit-prompt",
    roundId: props.round.id,
    promptId: prompt.id,
    text: draft.value,
    surprise: prompt.surprise,
  });
  void closeEdit();
}

function setSurprise(prompt: Prompt, surprise: boolean) {
  emit("send", {
    type: "edit-prompt",
    roundId: props.round.id,
    promptId: prompt.id,
    text: prompt.text,
    surprise,
  });
}

// Editing a Prompt and confirming a Round's removal open once the menu has handed focus back.
const menu = afterMenuCloses();

function act(prompt: Prompt, i: number, action: unknown) {
  const move = (toIndex: number) =>
    emit("send", { type: "move-prompt", roundId: props.round.id, promptId: prompt.id, toIndex });
  if (action === "up") move(i - 1);
  else if (action === "down") move(i + 1);
  else if (action === "edit") menu.later(() => void openEdit(prompt.id, prompt.text));
  else if (action === "remove") {
    emit("send", { type: "remove-prompt", roundId: props.round.id, promptId: prompt.id });
  }
}

// Sides and the Exchange timer save on change. Each sits in its own form so a change
// runs the field's own check first: a bad value shows its error and isn't sent.
const sideDrafts = ref<[string, string]>(["", ""]);
const timerDraft = ref("");
watch(
  () => props.round.setup,
  (setup) => {
    if (setup.format === "middle-ground") sideDrafts.value = [...setup.sides];
    if (setup.format === "surrounded") timerDraft.value = String(setup.exchangeSeconds);
  },
  { immediate: true },
);
const checkAndSave = (event: Event) => (event.target as HTMLInputElement).form?.requestSubmit();

async function confirmRemoveRound() {
  const label = `Round ${number.value} (${FORMAT_NAMES[props.round.setup.format]})`;
  const yes =
    props.round.prompts.length === 0 ||
    (await ask({
      title: `Remove ${label}?`,
      description: "Its Prompts go with it.",
      confirmLabel: "Remove the Round",
    }));
  if (yes) emit("send", { type: "remove-round", roundId: props.round.id });
}

/** Surrounded's Center: someone picked now, or whoever steps up when the Round starts. */
const VOLUNTEER = "volunteer";
const centerOptions = computed(() => [
  { value: VOLUNTEER, label: "A volunteer steps up" },
  ...props.people.map((person) => ({ value: person.id, label: person.nickname })),
]);

const isFormat = (value: string | null): value is Format =>
  (FORMATS as readonly string[]).includes(value ?? "");

function pickFormat(format: string | null) {
  if (isFormat(format)) changeFormat(format);
}

const promptCount = computed(() => {
  const n = props.round.prompts.length;
  return n === 0 ? "No Prompts" : `${n} ${n === 1 ? "Prompt" : "Prompts"}`;
});
const addedTexts = computed(() => props.round.prompts.map((p) => p.text));
</script>

<template>
  <article ref="card" class="dr-card dr-card--raised dr-round stack">
    <header class="dr-round__head">
      <div class="dr-round__name">
        <h3 class="dr-card__title">Round {{ number }}</h3>
        <span class="dr-round__count">{{ promptCount }}</span>
      </div>
      <span class="dr-round__actions">
        <template v-if="count > 1">
          <button
            type="button"
            class="link icon"
            :disabled="index === 0"
            :aria-label="`Move Round ${number} up`"
            @click="emit('send', { type: 'move-round', roundId: round.id, toIndex: index - 1 })"
          >
            <ArrowGlyph direction="up" />
          </button>
          <button
            type="button"
            class="link icon"
            :disabled="index === count - 1"
            :aria-label="`Move Round ${number} down`"
            @click="emit('send', { type: 'move-round', roundId: round.id, toIndex: index + 1 })"
          >
            <ArrowGlyph direction="down" />
          </button>
        </template>
        <Menu
          :presentation="presentation"
          @action="(value: unknown) => value === 'remove' && menu.later(confirmRemoveRound)"
          @open-change-complete="menu.settled"
        >
          <MenuTrigger class="dr-menu-trigger" :aria-label="`Actions for Round ${number}`">
            <MoreGlyph />
          </MenuTrigger>
          <MenuContent class="dr-menu" :aria-label="`Actions for Round ${number}`">
            <p class="dr-menu__title" aria-hidden="true">Round {{ number }}</p>
            <MenuItem
              class="dr-menu__item dr-menu__item--danger"
              value="remove"
              :aria-label="`Remove Round ${number}…`"
            >
              Remove Round {{ number }}…
            </MenuItem>
          </MenuContent>
        </Menu>
      </span>
    </header>

    <SelectField
      label="Format"
      :list-title="`Round ${number} · Format`"
      :options="formatOptions"
      :glyph-fill="fill"
      :model-value="round.setup.format"
      @update:model-value="pickFormat"
    />

    <div v-if="round.setup.format === 'middle-ground'" class="dr-sides">
      <template v-for="which in [0, 1] as const" :key="which">
        <span v-if="which === 1" class="dr-sides__vs" aria-hidden="true">vs</span>
        <form @submit.prevent="changeSide(which, sideDrafts[which])">
          <TextField
            v-model="sideDrafts[which]"
            :label="`Side ${which + 1}`"
            :messages="SIDE_MESSAGES"
            :maxlength="SIDE_MAX_LENGTH"
            pattern=".*\S.*"
            required
            @change="checkAndSave"
          />
        </form>
      </template>
    </div>

    <div v-else-if="round.setup.format === 'surrounded'" class="pair">
      <SelectField
        label="Center"
        :list-title="`Round ${number} · Center`"
        :options="centerOptions"
        :model-value="round.setup.centerId ?? VOLUNTEER"
        @update:model-value="
          (id) => changeSurrounded({ centerId: id === VOLUNTEER || id === null ? null : id })
        "
      />
      <form @submit.prevent="changeSurrounded({ exchangeSeconds: Number(timerDraft) })">
        <TextField
          v-model="timerDraft"
          label="Exchange timer (seconds)"
          :messages="TIMER_MESSAGES"
          type="number"
          inputmode="numeric"
          :min="MIN_EXCHANGE_SECONDS"
          :max="MAX_EXCHANGE_SECONDS"
          step="5"
          required
          @change="checkAndSave"
        />
      </form>
    </div>

    <ol v-if="round.prompts.length > 0" class="prompts">
      <li v-for="(prompt, i) in round.prompts" :key="prompt.id" :data-prompt-id="prompt.id">
        <form
          v-if="editingId === prompt.id"
          class="rename-row"
          @submit.prevent="saveEdit(prompt)"
          @keydown.esc="closeEdit()"
        >
          <TextField
            ref="editField"
            v-model="draft"
            label="Prompt text"
            hide-label
            :messages="PROMPT_MESSAGES"
            :maxlength="PROMPT_MAX_LENGTH"
            pattern=".*\S.*"
            required
          />
          <span class="rename-row__actions">
            <button type="submit">Save</button>
            <button type="button" @click="closeEdit()">Cancel</button>
          </span>
        </form>
        <template v-else>
          <span class="name">
            {{ prompt.text }}
            <span v-if="prompt.surprise" class="dr-surprise">
              <ShapeIcon name="veiled" :fill="fill" :size="20" />
              Surprise
            </span>
          </span>
          <Menu
            :presentation="presentation"
            @action="(value: unknown) => act(prompt, i, value)"
            @open-change-complete="menu.settled"
          >
            <MenuTrigger class="dr-menu-trigger" :aria-label="`Actions for “${prompt.text}”`">
              <MoreGlyph />
            </MenuTrigger>
            <MenuContent class="dr-menu" :aria-label="`Actions for “${prompt.text}”`">
              <!-- Each item already names the Prompt, so the title is for sighted people only. -->
              <p class="dr-menu__title dr-menu__title--quote" aria-hidden="true">
                {{ prompt.text }}
              </p>
              <MenuItem
                v-if="i > 0"
                class="dr-menu__item"
                value="up"
                :aria-label="`Move up “${prompt.text}”`"
              >
                Move up
              </MenuItem>
              <MenuItem
                v-if="i < round.prompts.length - 1"
                class="dr-menu__item"
                value="down"
                :aria-label="`Move down “${prompt.text}”`"
              >
                Move down
              </MenuItem>
              <MenuItem class="dr-menu__item" value="edit" :aria-label="`Edit “${prompt.text}”`">
                Edit…
              </MenuItem>
              <MenuCheckboxItem
                class="dr-menu__item"
                value="surprise"
                :checked="prompt.surprise"
                :aria-label="`Surprise Prompt “${prompt.text}”`"
                @checked-change="(surprise: boolean) => setSurprise(prompt, surprise)"
              >
                Surprise Prompt
                <MenuItemIndicator class="dr-menu__check">
                  <svg viewBox="-50 -50 100 100" aria-hidden="true">
                    <path :d="SHAPES.sparkle" />
                  </svg>
                </MenuItemIndicator>
              </MenuCheckboxItem>
              <MenuSeparator class="dr-menu__sep" />
              <MenuItem
                class="dr-menu__item dr-menu__item--danger"
                value="remove"
                :aria-label="`Remove “${prompt.text}”`"
              >
                Remove
              </MenuItem>
            </MenuContent>
          </Menu>
        </template>
      </li>
    </ol>

    <PromptPicker
      v-if="pickerOpen"
      ref="picker"
      :format="round.setup.format"
      :round="number"
      :added="addedTexts"
      @add="addPrompts"
      @done="closePicker"
    />
    <button v-else ref="pickButton" type="button" class="dr-round__pick" @click="openPicker">
      <svg class="dr-plus" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 4v12M4 10h12" />
      </svg>
      Pick Prompts
    </button>
  </article>
</template>
