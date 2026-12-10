<script setup lang="ts">
// Picking Prompts for one Round, as its own step: a titled panel whose add button rides in
// a bar stuck to the bottom of the screen while the list scrolls, so on a phone it's never
// far away. Prompts already in the Round show as Added and can't be picked twice.
import { CheckboxGroup } from "@ui-sdk/vue/checkbox";
import { computed, nextTick, ref, useId, useTemplateRef, watch } from "vue";
import {
  type Intensity,
  INTENSITY_NAMES,
  newPackPrompt,
  type Pack,
  PACKS,
  packsByTopic,
} from "../content/packs";
import { customPrompts, forgetCustomPrompt, saveCustomPrompt } from "../lib/customPrompts";
import { packOptions } from "../lib/selectOptions";
import { type Format, FORMAT_NAMES, type NewPrompt, PROMPT_MAX_LENGTH } from "../room/lineup";
import CheckGlyph from "./CheckGlyph.vue";
import ChoiceCheckbox from "./ChoiceCheckbox.vue";
import SelectField from "./SelectField.vue";
import TextField from "./TextField.vue";

const WRITTEN_MESSAGES = { invalid: "Write your Prompt first, then add it." };
const ALREADY_ADDED = "That one's already in this Round. Write another, or pick from a Pack.";

const props = defineProps<{
  format: Format;
  /** The Round's number, for the step's title. */
  round: number;
  /** The Prompts already in the Round. */
  added: string[];
}>();
// The Pack is passed along so a Middle Ground Round can take its suggested Sides.
const emit = defineEmits<{ add: [prompts: NewPrompt[], pack?: Pack]; done: [] }>();

const WRITE = "write";
const intensity = ref<Intensity | "any">("any");
const topics = computed(() => packsByTopic(PACKS, intensity.value));
const source = ref<string>(PACKS[0]?.id ?? WRITE);
const picked = ref<string[]>([]);
const draft = ref("");
const draftSurprise = ref(false);

const pack = computed(() => PACKS.find((p) => p.id === source.value));
const tidy = (text: string) => text.trim().replace(/\s+/g, " ");
const isAdded = (text: string) => props.added.includes(tidy(text));
// A line may break after a hyphen, so hyphenated words are marked to be held whole.
const hyphenParts = (text: string) =>
  text.split(/(\S+-\S+)/).map((part, i) => ({ text: part, whole: i % 2 === 1 }));
/** Writing in a Prompt the Round already has: refused on the field (which clears as they type). */
const writtenError = ref<string | null>(null);

const sourceOptions = computed(() => [
  ...packOptions(topics.value),
  { value: WRITE, label: "Write your own" },
]);
const INTENSITIES = Object.keys(INTENSITY_NAMES) as Intensity[];
const intensityOptions = [
  { value: "any", label: "Chill or Spicy" },
  ...INTENSITIES.map((key) => ({ value: key, label: `${INTENSITY_NAMES[key]} only` })),
];

function pickSource(id: string | null) {
  if (id === null || id === source.value) return;
  source.value = id;
  picked.value = [];
}

function pickIntensity(value: string | null) {
  if (value === "any" || INTENSITIES.includes(value as Intensity)) {
    intensity.value = value as Intensity | "any";
  }
}
const titleId = useId();
const packLine = useId();
const title = useTemplateRef<HTMLElement>("title");
defineExpose({ focus: () => title.value?.focus() });

// Filtering by Intensity can hide the chosen Pack: move to the first one left.
watch(topics, (groups) => {
  if (source.value === WRITE) return;
  if (groups.some((g) => g.packs.some((p) => p.id === source.value))) return;
  source.value = groups[0]?.packs[0]?.id ?? WRITE;
  picked.value = [];
});

// Prompts that suit this Round's Format come first.
const packPrompts = computed(() => {
  const all = pack.value?.prompts ?? [];
  return [
    ...all.filter((p) => p.formats.includes(props.format)),
    ...all.filter((p) => !p.formats.includes(props.format)),
  ];
});

// The Prompts already added show ticked (and can't be unticked); `picked` holds only new ones.
const ticked = computed(() => [
  ...packPrompts.value.filter((p) => isAdded(p.text)).map((p) => p.text),
  ...picked.value,
]);
function tick(value: string[]) {
  picked.value = value.filter((text) => !isAdded(text));
}

// The add button disables once its picks clear: focus goes back to the step's title.
async function addPicked() {
  const from = pack.value;
  emit(
    "add",
    picked.value.map((text) => (from ? newPackPrompt(from, text) : { text, surprise: false })),
    from,
  );
  picked.value = [];
  await nextTick();
  title.value?.focus();
}

async function addWritten() {
  writtenError.value = null;
  if (isAdded(draft.value)) {
    // Set afresh each time, so a second try says it again.
    await nextTick();
    writtenError.value = ALREADY_ADDED;
    return;
  }
  saveCustomPrompt(draft.value);
  emit("add", [{ text: draft.value, surprise: draftSurprise.value }]);
  draft.value = "";
  draftSurprise.value = false;
}
</script>

<template>
  <section class="dr-picker" :aria-labelledby="titleId">
    <h4 :id="titleId" ref="title" class="dr-picker__title" tabindex="-1">
      Add Prompts to Round {{ round }}
    </h4>
    <div class="pair">
      <SelectField
        label="Prompts from"
        :list-title="`Round ${round} · Prompts from`"
        :options="sourceOptions"
        :model-value="source"
        @update:model-value="pickSource"
      />
      <SelectField
        label="Intensity"
        :list-title="`Round ${round} · Intensity`"
        :options="intensityOptions"
        :model-value="intensity"
        @update:model-value="pickIntensity"
      />
    </div>

    <form v-if="pack" class="stack" @submit.prevent="addPicked">
      <div class="dr-picker__pack">
        <p :id="packLine" class="t-title">{{ pack.title }}</p>
        <p class="muted small">
          {{ pack.topic }} · {{ pack.prompts.length }}
          {{ pack.prompts.length === 1 ? "Prompt" : "Prompts" }} ·
          <span class="dr-tag" :class="`dr-tag--${pack.intensity}`">
            {{ INTENSITY_NAMES[pack.intensity] }}
          </span>
        </p>
        <p v-if="format === 'middle-ground' && pack.sides" class="muted small">
          Suggested Sides: {{ pack.sides[0] }} / {{ pack.sides[1] }}
        </p>
      </div>
      <CheckboxGroup
        :value="ticked"
        class="choices"
        :aria-labelledby="packLine"
        @update:value="tick"
      >
        <ChoiceCheckbox
          v-for="prompt in packPrompts"
          :key="prompt.text"
          :value="prompt.text"
          :disabled="isAdded(prompt.text)"
          :class="{ 'dr-picker__added': isAdded(prompt.text) }"
        >
          {{ prompt.text }}
          <template v-if="isAdded(prompt.text)" #hint>Added to this Round</template>
          <template v-else-if="!prompt.formats.includes(format)" #hint>
            Best for {{ prompt.formats.map((f) => FORMAT_NAMES[f]).join(", ") }}
          </template>
        </ChoiceCheckbox>
      </CheckboxGroup>
      <div class="dr-add-bar">
        <button type="button" class="link" @click="emit('done')">Done</button>
        <button type="submit" :disabled="picked.length === 0">
          Add
          <span v-if="picked.length > 0" class="dr-count-pill">{{ picked.length }}</span>
          {{ picked.length === 1 ? "Prompt" : "Prompts" }}
        </button>
      </div>
    </form>

    <template v-else>
      <form class="stack" @submit.prevent="addWritten">
        <TextField
          v-model="draft"
          label="Your Prompt"
          :messages="WRITTEN_MESSAGES"
          :error="writtenError"
          :maxlength="PROMPT_MAX_LENGTH"
          placeholder="e.g. Group chats should have a mute-all button"
          pattern=".*\S.*"
          required
        />
        <ChoiceCheckbox v-model:checked="draftSurprise">
          Surprise Prompt (hidden in the Preview)
        </ChoiceCheckbox>
        <button type="submit">Add Prompt</button>
      </form>
      <div v-if="customPrompts.length > 0">
        <p class="muted small">Saved in this browser for your future Rooms</p>
        <ul class="choices">
          <li v-for="text in customPrompts" :key="text" class="dr-saved">
            <span class="dr-saved__text">
              <template v-for="(part, i) in hyphenParts(text)" :key="i">
                <span v-if="part.whole" class="dr-saved__word">{{ part.text }}</span>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
            <span v-if="isAdded(text)" class="dr-tag dr-tag--added">
              <CheckGlyph />
              Added
            </span>
            <button
              v-else
              type="button"
              class="link"
              :aria-label="`Add “${text}”`"
              @click="emit('add', [{ text, surprise: false }])"
            >
              Add
            </button>
            <button
              type="button"
              class="link"
              :aria-label="`Forget “${text}”`"
              @click="forgetCustomPrompt(text)"
            >
              Forget
            </button>
          </li>
        </ul>
      </div>
      <div class="dr-add-bar dr-add-bar--done">
        <button type="button" class="link" @click="emit('done')">Done</button>
      </div>
    </template>
  </section>
</template>
