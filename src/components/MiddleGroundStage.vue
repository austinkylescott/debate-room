<script setup lang="ts">
import { announce } from "@ui-sdk/core";
import { computed, watch } from "vue";
import { useDiagramMarks, useRowMarks } from "../lib/floorRings";
import { plural } from "../lib/plural";
import type { MiddleGroundPersonView, SideIndex } from "../room/middle-ground";
import type { FloorView, Intent, StageView } from "../room/room";
import Electron from "./Electron.vue";
import MiddleGroundAtoms from "./MiddleGroundAtoms.vue";
import MoodPanel from "./MoodPanel.vue";
import Notice from "./Notice.vue";
import PromptAmoeba from "./PromptAmoeba.vue";

const props = defineProps<{
  stage: Extract<StageView, { format: "middle-ground" }>;
  isHost: boolean;
  personId: string;
  isSpectator?: boolean;
  /** Who has the Floor and whose hands are up, marked on their electrons. */
  floor?: FloorView | null;
}>();
const emit = defineEmits<{ send: [intent: Intent] }>();

const middle = computed(() => props.stage.middleGround);
const yours = computed(() => middle.value.yours);
const chosenCount = computed(() => middle.value.people.filter((p) => p.playing && p.chosen).length);
const playingCount = computed(() => middle.value.people.filter((p) => p.playing).length);
const unsided = computed(() => middle.value.people.filter((p) => p.side === null));
/** How many are in the middle: only ever known here once this viewer may see choices. */
const steppedIn = computed(() => middle.value.people.filter((p) => p.inMiddle === true).length);
const headline = computed(() =>
  steppedIn.value === 0
    ? "No one stepped into the middle"
    : `${plural(steppedIn.value, "person", "people")} stepped into the middle`,
);

// The reveal is a moment: the drawing's starburst, the headline, and a word for screen readers.
watch(
  () => middle.value.step,
  (step, before) => {
    if (step === "revealed" && before === "choosing") {
      announce(`Choices are out. ${headline.value}.`);
    }
  },
);

const canChoose = computed(
  () =>
    yours.value !== null &&
    yours.value.playing &&
    yours.value.side !== null &&
    (middle.value.step === "revealed" ||
      (middle.value.step === "choosing" && yours.value.inMiddle === null)),
);

function pick(side: SideIndex) {
  emit("send", { type: "pick-side", side });
}

function choose(stepIn: boolean) {
  emit("send", { type: "choose-middle", stepIn });
}

function moveToOtherSide(personId: string, side: SideIndex) {
  emit("send", { type: "move-to-side", personId, side: side === 0 ? 1 : 0 });
}

/** Someone's current Mood, shown on their electron. */
const moodOf = (personId: string) => props.stage.moods[personId] ?? null;

const marks = useDiagramMarks(() => props.floor);
const rowMarks = useRowMarks(() => marks.value);

/**
 * A Host or Co-Host who isn't Playing sees choices before the reveal: dimmed,
 * with "Only you can see this" (hard rule 4).
 */
const peeking = computed(() => middle.value.choicesVisible && middle.value.step === "choosing");

/**
 * Where someone is, for the Host's list (in Waiting Room order, whatever anyone chose).
 * Before the reveal it says who has chosen, and what only to a Host who may see it. After
 * it the drawing shows who stepped in (and each Mood), so a row says only the Side Move changes.
 */
function placeOf(person: MiddleGroundPersonView): string {
  if (person.side === null) return "Picking a Side";
  const side = middle.value.sides[person.side];
  if (middle.value.step === "revealed") return side;
  if (person.inMiddle === true)
    return `${side} · ${peeking.value ? "stepping in" : "in the middle"}`;
  if (!person.playing) return side;
  if (!person.chosen) return `${side} · deciding`;
  return `${side} · ${peeking.value ? "staying" : "has chosen"}`;
}

const checkInOpen = computed(() => props.stage.checkIn?.status === "open");

const advanceLabel = computed(() => {
  if (middle.value.step === "revealed") return "End this Prompt";
  return props.stage.promptNumber < props.stage.promptCount
    ? "Next Prompt"
    : "Back to the Waiting Room";
});
</script>

<template>
  <section class="card stage dr-mg-stage">
    <p class="dr-stage-meta">
      Middle Ground · Prompt {{ stage.promptNumber }} of {{ stage.promptCount }}
    </p>
    <PromptAmoeba
      :prompt="stage.prompt"
      :round-id="stage.roundId"
      :prompt-number="stage.promptNumber"
      :avoid="['avocado']"
    />
    <!-- The Floor, right under the Prompt, so who has it is on the first screen -->
    <slot name="floor" />
    <Notice v-if="peeking" tone="host" glyph="👁">
      <b>Only you can see this.</b> You're running the Room and not Playing, so choices show before
      the reveal.
    </Notice>

    <template v-if="middle.step !== 'summary'">
      <!-- The Sides as two atoms, and the middle as the bowl between them: names on tap -->
      <MiddleGroundAtoms
        :middle="middle"
        :moods="stage.moods"
        :marks="marks"
        :peeking="peeking"
        :you-id="personId"
      >
        <!-- Where the Prompt stands, and the Host's next step, right under the drawing -->
        <template #status="{ revealing }">
          <div class="dr-mg-status">
            <p v-if="middle.step === 'choosing'" class="dr-mg-status__count">
              {{ chosenCount }} of {{ playingCount }} have chosen
            </p>
            <!-- It arrives with the reveal only, never for someone who comes in after it -->
            <p v-else class="dr-mg-headline" :class="{ 'is-arriving': revealing }">
              {{ headline }}
            </p>
            <button
              v-if="isHost && middle.step === 'choosing'"
              type="button"
              @click="emit('send', { type: 'reveal-positions' })"
            >
              Reveal now
            </button>
            <button
              v-else-if="isHost && !checkInOpen"
              class="primary"
              type="button"
              @click="emit('send', { type: 'advance' })"
            >
              {{ advanceLabel }}
            </button>
          </div>
        </template>
      </MiddleGroundAtoms>
      <p v-if="unsided.length" class="muted small">
        Picking a Side: {{ unsided.map((p) => p.nickname).join(", ") }}
      </p>

      <!-- Your own place -->
      <div v-if="yours" class="stack">
        <template v-if="yours.side === null">
          <p>Pick your Side for this Round. Only the Host can move you after that.</p>
          <!-- Two equal choices, so neither is the spark; is-your-move still quiets Raise hand -->
          <div class="pair is-your-move">
            <button v-for="side in [0, 1] as const" :key="side" type="button" @click="pick(side)">
              {{ middle.sides[side] }}
            </button>
          </div>
        </template>
        <template v-else-if="!yours.playing">
          <p class="muted">You joined mid-Prompt: you'll be in from the next one.</p>
        </template>
        <template v-else-if="middle.step === 'choosing' && canChoose">
          <p>Do you step into the middle? Your choice stays hidden until the reveal.</p>
          <div class="pair">
            <button class="primary" type="button" @click="choose(true)">
              Step into the middle
            </button>
            <button type="button" @click="choose(false)">Stay</button>
          </div>
        </template>
        <p v-else-if="middle.step === 'choosing'" class="muted">
          You chose to {{ yours.inMiddle ? "step in" : "stay" }}. Waiting for everyone else…
        </p>
        <div v-else class="dr-mg-move">
          <p class="muted">Choices are out. You can still move.</p>
          <button v-if="yours.inMiddle" type="button" @click="choose(false)">Step back</button>
          <button v-else type="button" @click="choose(true)">Step into the middle</button>
        </div>
      </div>
      <p v-else-if="isSpectator" class="muted">
        You're a Spectator: you see what the people Playing see.
      </p>
      <p v-else-if="!stage.playing && !isHost" class="muted">
        You joined mid-Prompt: you'll be in from the next one.
      </p>

      <!-- The Host's list: everyone, one compact row each, to move between Sides -->
      <ul v-if="isHost && middle.people.length" class="dr-mg-roster">
        <li v-for="person in middle.people" :key="person.personId">
          <span class="dr-mg-roster__who">
            <Electron
              :name="person.nickname"
              size="sm"
              layout="row"
              :mood="middle.step === 'revealed' ? null : moodOf(person.personId)"
              :peek="peeking && person.chosen"
              v-bind="rowMarks(person.personId)"
            />
            <span class="dr-mg-roster__place">{{ placeOf(person) }}</span>
          </span>
          <button
            v-if="person.side !== null"
            type="button"
            class="link"
            :aria-label="`Move ${person.nickname} to ${middle.sides[person.side === 0 ? 1 : 0]}`"
            :title="`Move ${person.nickname} to ${middle.sides[person.side === 0 ? 1 : 0]}`"
            @click="moveToOtherSide(person.personId, person.side)"
          >
            Move
          </button>
        </li>
      </ul>
    </template>

    <MoodPanel :stage="stage" :person-id="personId" @send="emit('send', $event)" />

    <!-- Summary card -->
    <template v-if="middle.summary">
      <h2>Who stepped in</h2>
      <table class="summary">
        <tbody>
          <tr v-for="side in [0, 1] as const" :key="side">
            <th scope="row">{{ middle.sides[side] }}</th>
            <td>
              {{ middle.summary.steppedIn[side] }} of {{ middle.summary.onSide[side] }} stepped in
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- The Host's next step, once the Prompt is over -->
    <div v-if="isHost && middle.step === 'summary' && !checkInOpen" class="host-controls">
      <button class="primary" type="button" @click="emit('send', { type: 'advance' })">
        {{ advanceLabel }}
      </button>
    </div>
  </section>
</template>
