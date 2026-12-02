<script setup lang="ts">
import { ask } from "../lib/ask";
import { ref } from "vue";
import { PACKS, packsByTopic } from "../content/packs";
import { packOptions } from "../lib/selectOptions";
import {
  defaultSetup,
  type Format,
  FORMAT_NAMES,
  FORMATS,
  type LineupIntent,
  MAX_ROUNDS,
  type Round,
} from "../room/lineup";
import type { WaitingRoomPerson } from "../room/room";
import { FORMAT_GLYPH, shapeFill } from "../design/shapes";
import Disclosure from "./Disclosure.vue";
import RoundCard from "./RoundCard.vue";
import SelectField from "./SelectField.vue";
import StarburstBadge from "./StarburstBadge.vue";

const props = defineProps<{ rounds: Round[]; people: WaitingRoomPerson[] }>();
const emit = defineEmits<{ send: [intent: LineupIntent] }>();

const newFormat = ref<Format>("spectrum");
const shortcutFormat = ref<Format>("middle-ground");
const shortcutPack = ref(PACKS[0]?.id);
const formatOptions = FORMATS.map((f) => ({
  value: f,
  label: FORMAT_NAMES[f],
  glyph: FORMAT_GLYPH[f],
}));
/** Each Round's fill down the rundown, so neighbours differ; no pink, as it's one per screen. */
const roundFill = (i: number) => shapeFill(i, { pinkOnScreen: true });
const packChoices = packOptions(packsByTopic(PACKS));
const isFormat = (value: string | null): value is Format =>
  (FORMATS as readonly string[]).includes(value ?? "");

function addRound() {
  emit("send", { type: "add-round", setup: defaultSetup(newFormat.value), prompts: [] });
}

/** "A whole night of one Format": one Round with every suitable Prompt from a Pack. */
async function planWholeNight() {
  const pack = PACKS.find((p) => p.id === shortcutPack.value);
  if (!pack) return;
  if (
    props.rounds.length > 0 &&
    !(await ask({
      title: "Replace your whole Lineup?",
      description: "This one Round takes the place of your current Rounds.",
      confirmLabel: "Replace the Lineup",
    }))
  ) {
    return;
  }
  const format = shortcutFormat.value;
  emit("send", {
    type: "plan-single-round",
    setup: defaultSetup(format, pack.sides),
    prompts: pack.prompts
      .filter((p) => p.formats.includes(format))
      .map((p) => ({ text: p.text, surprise: false })),
  });
}
</script>

<template>
  <section class="dr-card stack">
    <h2>
      Lineup
      <span class="count">{{ rounds.length }} {{ rounds.length === 1 ? "Round" : "Rounds" }}</span>
    </h2>

    <p v-if="rounds.length === 0" class="muted">
      Plan the night: add Rounds, pick a Format for each and choose its Prompts.
    </p>

    <!-- The running order: each Round hangs off a dashed spine on its starburst number. -->
    <ol v-if="rounds.length > 0" class="dr-rundown">
      <li v-for="(round, i) in rounds" :key="round.id" class="dr-rundown__round">
        <span class="dr-rundown__badge" aria-hidden="true">
          <StarburstBadge :value="i + 1" :fill="roundFill(i)" :size="40" />
        </span>
        <RoundCard
          :round="round"
          :index="i"
          :count="rounds.length"
          :people="people"
          :fill="roundFill(i)"
          @send="(intent) => emit('send', intent)"
        />
      </li>
    </ol>

    <form class="inline-form" @submit.prevent="addRound">
      <SelectField
        label="New Round"
        list-title="New Round · Format"
        :glyph-fill="roundFill(rounds.length)"
        :options="formatOptions"
        :model-value="newFormat"
        @update:model-value="(f) => isFormat(f) && (newFormat = f)"
      />
      <button type="submit" :disabled="rounds.length >= MAX_ROUNDS">Add Round</button>
    </form>

    <Disclosure label="Plan a whole night">
      <form class="stack" @submit.prevent="planWholeNight">
        <div class="pair">
          <SelectField
            label="Format"
            list-title="A whole night · Format"
            :options="formatOptions"
            :model-value="shortcutFormat"
            @update:model-value="(f) => isFormat(f) && (shortcutFormat = f)"
          />
          <SelectField
            label="Pack"
            list-title="A whole night · Pack"
            :options="packChoices"
            :model-value="shortcutPack ?? null"
            @update:model-value="(id) => id && (shortcutPack = id)"
          />
        </div>
        <button type="submit">Plan the night</button>
      </form>
    </Disclosure>
  </section>
</template>
