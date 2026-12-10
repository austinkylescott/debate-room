<script setup lang="ts">
// A labelled text input with help or an error under it (DESIGN.md Inputs), on UI SDK's
// Field. It checks itself in the page: a submit with a problem shows the field's own
// message in the host's voice, never the browser's bubble, and focuses the first field
// with one. Attributes go to the <input>; the default slot sits beside it (CopyField's button).
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  type ValidityKey,
} from "@ui-sdk/vue/field";
import { announce } from "@ui-sdk/core";
import { Input } from "@ui-sdk/vue/input";
import { computed, nextTick, ref, watch } from "vue";

defineOptions({ inheritAttrs: false });

export type FieldMessages = Partial<Record<ValidityKey, string>> & {
  /** For any problem without a message of its own. */
  invalid: string;
};

const props = defineProps<{
  label: string;
  /** The label stays for screen readers but isn't shown (a rename row's field). */
  hideLabel?: boolean;
  help?: string;
  counter?: string;
  /** What to say when the value breaks the input's own constraints. */
  messages?: FieldMessages;
  /** A refusal from the Room or the server: shown until the value is edited. */
  error?: string | null;
  /** Editing can't fix this refusal (a pause), so it stays while the value changes. */
  lasting?: boolean;
  /** An id for the refusal's words, for a control beside the field to point to. */
  errorId?: string;
}>();
const model = defineModel<string>({ default: "" });

const control = ref<{ $el?: HTMLInputElement } | HTMLInputElement | null>(null);
const inputEl = () => {
  const c = control.value;
  return c instanceof HTMLInputElement ? c : (c?.$el ?? null);
};

const shownError = ref<string | null>(props.error ?? null);
watch(
  () => props.error,
  async (error, previous) => {
    shownError.value = error ?? null;
    // A standing refusal that only rewords itself (a countdown) leaves focus where it is.
    if (!error || (props.lasting && previous)) return;
    // A refused value: focus goes back to the field it's about, ready to fix, and moving
    // there reads the error. Already there (sent with Enter), it's said instead.
    await nextTick();
    const input = inputEl();
    if (input && input === document.activeElement) announce(error);
    else input?.focus();
  },
);

function onValue(value: string) {
  model.value = value;
  if (!props.lasting) shownError.value = null;
}

const VALIDITY_KEYS: ValidityKey[] = [
  "valueMissing",
  "typeMismatch",
  "patternMismatch",
  "tooLong",
  "tooShort",
  "rangeUnderflow",
  "rangeOverflow",
  "stepMismatch",
  "badInput",
  "customError",
];

/** The field's own words for what's wrong with the value now. */
function messageFor(browserMessage: string): string {
  const validity = inputEl()?.validity;
  const key = validity && VALIDITY_KEYS.find((k) => validity[k]);
  return (key && props.messages?.[key]) ?? props.messages?.invalid ?? browserMessage;
}

const hasHelp = computed(() => Boolean(props.help || props.counter));
defineExpose({ focus: () => inputEl()?.focus() });
</script>

<template>
  <Field class="field" :invalid="shownError ? true : undefined">
    <FieldLabel class="field__label" :class="{ 'sr-only': hideLabel }">{{ label }}</FieldLabel>
    <div class="field__control">
      <Input
        ref="control"
        :value="model"
        v-bind="$attrs"
        class="field__input"
        @value-change="onValue"
      />
      <slot />
    </div>
    <!-- No role="alert": focus lands on the field with a problem, which reads its error. -->
    <FieldError v-if="shownError" match class="field__error">
      <span :id="errorId">{{ shownError }}</span>
    </FieldError>
    <FieldError v-else v-slot="{ state }" class="field__error">
      {{ messageFor(state.message) }}
    </FieldError>
    <FieldDescription v-if="hasHelp" class="field__help">
      <span>{{ help }}</span>
      <span v-if="counter" class="field__counter">{{ counter }}</span>
    </FieldDescription>
  </Field>
</template>
