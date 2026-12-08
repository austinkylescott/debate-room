<script setup lang="ts">
// The Spectrum Stage: the Prompt's amoeba, the Floor's strip, and the orbit, the same picture
// before and after the reveal (SpectrumOrbit.vue). Your position control sits right under the
// orbit, drawn as its skeleton laid flat: an ink line with the five starburst notches, flat
// pole-coloured halves and a compass-star thumb. Before the reveal, someone Playing sees only
// their own electron, and who has locked in, never where (DESIGN.md, hidden information).
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/vue/field";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
  type SliderValueChangeDetails,
} from "@ui-sdk/vue/slider";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { COMPASS_SMALL, compassPoints } from "../design/shapes";
import { poleOf } from "../lib/electron";
import { useDiagramMarks, useRowMarks } from "../lib/floorRings";
import { useSpectrumDraft } from "../lib/spectrumDraft";
import { describePosition, nextNotch } from "../lib/spectrumTrack";
import type { FloorView, Intent, StageView } from "../room/room";
import { notchesCrossed, SPECTRUM_MAX, SPECTRUM_MIN, SPECTRUM_NOTCHES } from "../room/spectrum";
import AtomShape from "./AtomShape.vue";
import Electron from "./Electron.vue";
import MoodPanel from "./MoodPanel.vue";
import Notice from "./Notice.vue";
import PromptAmoeba from "./PromptAmoeba.vue";
import SpectrumOrbit from "./SpectrumOrbit.vue";
import SpectrumSummary from "./SpectrumSummary.vue";

const props = defineProps<{
  stage: Extract<StageView, { format: "spectrum" }>;
  isHost: boolean;
  personId: string;
  isSpectator?: boolean;
  /** Who has the Floor and whose hands are up, marked on their electrons. */
  floor?: FloorView | null;
}>();
const emit = defineEmits<{ send: [intent: Intent] }>();

/** How often slider moves go to the Room while dragging. */
const MOVE_INTERVAL_MS = 120;
/** The thumb: a compass star, like your notch on the orbit, with fattened diagonals so it reads small. */
const STAR = compassPoints(COMPASS_SMALL);

const spectrum = computed(() => props.stage.spectrum);
const yours = computed(() => spectrum.value.yours);
const lockedIn = computed(() => yours.value?.lockedPosition != null);
const canMove = computed(
  () =>
    yours.value !== null &&
    (spectrum.value.step === "revealed" ||
      (spectrum.value.step === "positioning" && !lockedIn.value)),
);
const lockedCount = computed(() => spectrum.value.people.filter((p) => p.lockedIn).length);

const draft = useSpectrumDraft(() => props.stage);

let lastSent = 0;
let pending: ReturnType<typeof setTimeout> | undefined;

/** Page Up, Page Down and Shift with an arrow jump to the next notch, instead of UI SDK's fixed large step. */
function onSlide(value: number | number[], details: SliderValueChangeDetails) {
  const next = value as number;
  const event = details.reason === "step-key" ? details.event : undefined;
  const largeStep = event && (event.key === "PageUp" || event.key === "PageDown" || event.shiftKey);
  draft.value = largeStep ? nextNotch(draft.value, next > draft.value ? 1 : -1) : next;
  clearTimeout(pending);
  const wait = lastSent + MOVE_INTERVAL_MS - Date.now();
  if (wait <= 0) sendMove();
  else pending = setTimeout(sendMove, wait);
}

function sendMove() {
  lastSent = Date.now();
  emit("send", { type: "move-position", position: draft.value });
}

/** The slider was let go: the Room records where it settled (after the reveal). */
function onSettle() {
  clearTimeout(pending);
  lastSent = Date.now();
  emit("send", { type: "move-position", position: draft.value, settled: true });
}

// After the reveal, the notch your own move crosses briefly lights up (the "quantum
// jump" in HANDOFF.md's motion spec), with a tap where the device can vibrate.
const CROSSED_MS = 600;
const crossedNotch = ref<number | null>(null);
const flashTimers: ReturnType<typeof setTimeout>[] = [];

function flash(apply: () => void, clear: () => void) {
  apply();
  flashTimers.push(setTimeout(clear, CROSSED_MS));
}

watch(draft, (to, from) => {
  if (spectrum.value.step !== "revealed") return;
  const notch = notchesCrossed(from, to).at(-1);
  if (notch === undefined) return;
  navigator.vibrate?.(10);
  flash(
    () => (crossedNotch.value = notch),
    () => {
      if (crossedNotch.value === notch) crossedNotch.value = null;
    },
  );
});

function lock() {
  clearTimeout(pending);
  emit("send", { type: "lock-in", position: draft.value });
}

onBeforeUnmount(() => {
  clearTimeout(pending);
  flashTimers.forEach(clearTimeout);
});

/** Someone's current Mood, shown on their electron. */
const moodOf = (personId: string) => props.stage.moods[personId] ?? null;

const marks = useDiagramMarks(() => props.floor);
const rowMarks = useRowMarks(() => marks.value);

/**
 * A Host or Co-Host who isn't Playing sees positions before the reveal: dimmed,
 * with "Only you can see this" (hard rule 4).
 */
const peeking = computed(
  () => spectrum.value.positionsVisible && spectrum.value.step === "positioning",
);

/**
 * Everyone placed, for the orbit. Your own electron follows your slider there. Before the
 * reveal, for anyone who may not see positions, the Room sends none but yours: the orbit
 * draws you alone.
 */
const orbitPeople = computed(() => {
  if (!spectrum.value.positionsVisible) {
    const you = spectrum.value.people.find((person) => person.personId === props.personId);
    return yours.value && you ? [{ ...you, position: draft.value }] : [];
  }
  return spectrum.value.people.flatMap((person) =>
    person.position === null ? [] : [{ ...person, position: person.position }],
  );
});

const checkInOpen = computed(() => props.stage.checkIn?.status === "open");

const advanceLabel = computed(() => {
  if (spectrum.value.step === "revealed") return "End this Prompt";
  return props.stage.promptNumber < props.stage.promptCount
    ? "Next Prompt"
    : "Back to the Waiting Room";
});

/** Who the Host might call on, and why: changed their mind, or furthest apart. */
const callOn = computed(() => {
  const aids = spectrum.value.callingAids;
  if (!aids) return null;
  const apart = aids.furthestApart ? [aids.furthestApart.low, aids.furthestApart.high] : [];
  return spectrum.value.people
    .map((person) => ({
      ...person,
      changedMind: aids.changedMind.includes(person.personId),
      furthestApart: apart.includes(person.personId),
    }))
    .filter((person) => person.changedMind || person.furthestApart);
});
const calledIds = computed(() => callOn.value?.map((person) => person.personId) ?? []);

const holderIds = computed(() => props.floor?.holders.map((holder) => holder.personId) ?? []);
const holdsFloor = (personId: string) => holderIds.value.includes(personId);

function giveFloor(personId: string) {
  emit("send", { type: "give-floor", personId });
}

function percent(position: number) {
  return `${((position - SPECTRUM_MIN) / (SPECTRUM_MAX - SPECTRUM_MIN)) * 100}%`;
}
</script>

<template>
  <section class="card stage">
    <p class="dr-stage-meta">
      Spectrum · Prompt {{ stage.promptNumber }} of {{ stage.promptCount }}
    </p>
    <PromptAmoeba
      :prompt="stage.prompt"
      :round-id="stage.roundId"
      :prompt-number="stage.promptNumber"
    />
    <!-- The Floor, right under the Prompt, so who has it is on the first screen -->
    <slot name="floor" />
    <p v-if="spectrum.step === 'revealed'" class="dr-stage-status">
      <span class="dr-tag dr-tag--revealed"
        ><span class="dr-tag__glyph" aria-hidden="true">✦</span>Revealed</span
      >
      <span>
        {{ lockedCount }} of {{ spectrum.people.length }} locked in<template v-if="canMove">
          · you can move now</template
        >
      </span>
    </p>
    <Notice v-if="peeking" tone="host" glyph="👁">
      <b>Only you can see this.</b> You're running the Room and not Playing, so positions show
      before the reveal.
    </Notice>

    <!-- The orbit: the same picture before and after the reveal -->
    <SpectrumOrbit
      v-if="spectrum.step !== 'summary'"
      :people="orbitPeople"
      :you-id="yours ? personId : null"
      :your-position="yours ? draft : null"
      :moods="stage.moods"
      :marks="marks"
      :crossed-notch="crossedNotch"
      :hidden="!spectrum.positionsVisible"
      :peek="peeking"
      :revealed="spectrum.step === 'revealed'"
      :holders="holderIds"
      :called="calledIds"
    >
      <template v-if="yours" #control>
        <Field class="spectrum" :class="{ 'is-revealed': spectrum.step === 'revealed' }">
          <FieldLabel class="spectrum-label">Your position</FieldLabel>
          <Slider
            :value="draft"
            :min="SPECTRUM_MIN"
            :max="SPECTRUM_MAX"
            :step="1"
            :large-step="25"
            :format="describePosition"
            :disabled="!canMove"
            @value-change="onSlide"
            @value-commit="onSettle"
          >
            <SliderControl>
              <SliderTrack>
                <!-- Flat pole halves, then the orbit's starburst notches over them -->
                <span class="dr-spectrum-track__pole is-disagree" aria-hidden="true" />
                <span class="dr-spectrum-track__pole is-agree" aria-hidden="true" />
                <span
                  v-for="notch in SPECTRUM_NOTCHES"
                  :key="notch.value"
                  class="dr-spectrum-track__notch"
                  :class="{ 'is-crossed': crossedNotch === notch.value }"
                  :style="{ left: percent(notch.value) }"
                  aria-hidden="true"
                >
                  <svg viewBox="-50 -50 100 100">
                    <circle class="dr-spectrum-track__ground" r="48" />
                    <g transform="scale(0.62)"><AtomShape kind="burst" /></g>
                  </svg>
                </span>
                <SliderThumb>
                  <svg class="dr-spectrum-track__star" viewBox="-50 -50 100 100" aria-hidden="true">
                    <polygon :points="STAR" />
                  </svg>
                </SliderThumb>
              </SliderTrack>
            </SliderControl>
          </Slider>
          <div class="notch-labels" aria-hidden="true">
            <span
              v-for="notch in SPECTRUM_NOTCHES"
              :key="notch.value"
              :class="{ crossed: crossedNotch === notch.value }"
            >
              {{ notch.label }}
            </span>
          </div>
          <FieldDescription v-if="spectrum.step === 'positioning'" class="spectrum-secret">
            Your place stays hidden until the reveal.
          </FieldDescription>
        </Field>
      </template>
    </SpectrumOrbit>

    <div v-if="yours && spectrum.step === 'positioning'" class="stack dr-spectrum-move">
      <button v-if="!lockedIn" class="primary" type="button" @click="lock">Lock in</button>
      <p v-else class="muted">Locked in. Waiting for everyone else…</p>
    </div>
    <p v-else-if="isSpectator" class="muted">
      You're a Spectator: you see what the people Playing see.
    </p>
    <p v-else-if="!stage.playing && !isHost" class="muted">
      You joined mid-Prompt: you'll be in from the next one.
    </p>

    <!-- Who the Host might call on, once positions are out, each a tap from the Floor -->
    <template v-if="callOn">
      <h2>Who to call on</h2>
      <ul v-if="callOn.length" class="people dr-call-on">
        <li v-for="person in callOn" :key="person.personId">
          <Electron
            :name="person.nickname"
            layout="row"
            :pole="poleOf(person.position)"
            :mood="moodOf(person.personId)"
            v-bind="rowMarks(person.personId)"
          />
          <span class="dr-people__tags">
            <span v-if="person.changedMind" class="tag">Changed their mind</span>
            <span v-if="person.furthestApart" class="tag subtle">Furthest apart</span>
          </span>
          <span v-if="holdsFloor(person.personId)" class="dr-call-on__has" aria-hidden="true"
            >Has the Floor</span
          >
          <button
            v-else
            type="button"
            class="dr-call-on__give"
            :aria-label="`Give the Floor to ${person.nickname}`"
            @click="giveFloor(person.personId)"
          >
            Give the Floor
          </button>
        </li>
      </ul>
      <p v-else class="muted">No one has changed their mind, and no one stands apart yet.</p>
    </template>

    <MoodPanel :stage="stage" :person-id="personId" @send="emit('send', $event)" />

    <!-- Who has locked in, before the reveal: never where -->
    <template v-if="spectrum.step === 'positioning'">
      <h2>
        Locked in
        <span class="count">{{ lockedCount }} of {{ spectrum.people.length }}</span>
      </h2>
      <ul class="people">
        <li v-for="person in spectrum.people" :key="person.personId">
          <Electron
            :name="person.nickname"
            layout="row"
            :mood="moodOf(person.personId)"
            :locked="person.lockedIn"
            v-bind="rowMarks(person.personId)"
          />
          <span v-if="person.lockedIn" class="tag">Locked in</span>
          <span v-else class="tag subtle">Deciding</span>
        </li>
      </ul>
    </template>

    <!-- Summary card -->
    <template v-if="spectrum.summary">
      <h2>How it moved</h2>
      <SpectrumSummary
        :before="spectrum.summary.before"
        :after="spectrum.summary.after"
        :yours="yours?.position ?? null"
      />
    </template>

    <!-- Host controls -->
    <div v-if="isHost" class="host-controls">
      <button
        v-if="spectrum.step === 'positioning'"
        type="button"
        @click="emit('send', { type: 'reveal-positions' })"
      >
        Reveal now
      </button>
      <button
        v-else-if="!checkInOpen"
        class="primary"
        type="button"
        @click="emit('send', { type: 'advance' })"
      >
        {{ advanceLabel }}
      </button>
    </div>
  </section>
</template>
