<script setup lang="ts">
import { announce } from "@ui-sdk/core";
import { computed, watch } from "vue";
import { ask } from "../lib/ask";
import { useDiagramMarks } from "../lib/floorRings";
import { endedLine, surroundedLine } from "../lib/surroundedCopy";
import type { FloorView, Intent, StageView } from "../room/room";
import type { ExchangeEnd, Yielder } from "../room/surrounded";
import MoodPanel from "./MoodPanel.vue";
import PromptAmoeba from "./PromptAmoeba.vue";
import SelectField from "./SelectField.vue";
import SurroundedAtom from "./SurroundedAtom.vue";

const props = defineProps<{
  stage: Extract<StageView, { format: "surrounded" }>;
  isHost: boolean;
  personId: string;
  isSpectator?: boolean;
  /** Who has the Floor and whose hands are up, marked on their electrons. */
  floor?: FloorView | null;
}>();
const emit = defineEmits<{ send: [intent: Intent] }>();

const surrounded = computed(() => props.stage.surrounded);
const chair = computed(() => surrounded.value.chair);
const playing = computed(() => props.stage.playing);
const isCenter = computed(() => surrounded.value.center?.personId === props.personId);
const inChair = computed(() => chair.value?.challenger.personId === props.personId);
const onCooldown = computed(() => surrounded.value.cooldown?.personId === props.personId);
const youVoted = computed(
  () => chair.value?.votes.some((v) => v.personId === props.personId) ?? false,
);
const canVote = computed(
  () => playing.value && chair.value !== null && !isCenter.value && !inChair.value,
);
const over = computed(() => surrounded.value.step === "summary");
const checkInOpen = computed(() => props.stage.checkIn?.status === "open");

/** The line under the atom: who's who, what an Exchange is and how it ends. */
const line = computed(() => surroundedLine(surrounded.value, props.personId));
/** How the last Exchange ended, while the Chair stands open after it. */
const ended = computed(() => endedLine(surrounded.value, props.personId));
// Said once, politely, when an Exchange ends on this Prompt (not on arriving mid-Prompt).
watch(
  () => surrounded.value.exchanges.length,
  (count, before) => {
    if (count > before && ended.value) announce(ended.value);
  },
);
/** The Challenger in the Chair, by their whole name (Whole-Name Rule), for the vote button. */
const challengerName = computed(() => chair.value?.challenger.nickname ?? "");

const ENDED_BY: Record<ExchangeEnd, string> = {
  timer: "Time ran out",
  vote: "Voted out",
  yield: "Yielded",
  host: "Ended by the Host",
  left: "Left the Room",
};

const YIELDED_BY: Record<Yielder, string> = { center: "the Center", challenger: "the Challenger" };

function endedLabel(endedBy: ExchangeEnd, yieldedBy?: Yielder): string {
  return endedBy === "yield" && yieldedBy
    ? `${ENDED_BY.yield} by ${YIELDED_BY[yieldedBy]}`
    : ENDED_BY[endedBy];
}

// The atom draws everyone once, each with their Floor ring (SurroundedAtom reports them).
const marks = useDiagramMarks(() => props.floor);

const centerChoices = computed(() =>
  props.stage.surrounded.challengers.map((person) => ({
    value: person.personId,
    label: person.nickname,
  })),
);
/** Menu.md: a disabled item says why in its label. */
const chairChoices = computed(() =>
  props.stage.surrounded.challengers.map((person) => {
    const seated = person.personId === chair.value?.challenger.personId;
    return {
      value: person.personId,
      label: seated ? `${person.nickname} (in the Chair)` : person.nickname,
      disabled: seated,
    };
  }),
);

function send(intent: Intent) {
  emit("send", intent);
}

/** Ending the Prompt mid-Round can't be undone, so the Host is asked first. */
async function endPrompt() {
  const yes = await ask({
    title: "End this Prompt?",
    description: chair.value
      ? `${chair.value.challenger.nickname}'s Exchange ends with it, and nobody else takes the Chair on this Prompt.`
      : "Nobody else takes the Chair on this Prompt.",
    confirmLabel: "End this Prompt",
    cancelLabel: "Keep going",
  });
  if (yes) send({ type: "advance" });
}

const nextLabel = computed(() =>
  props.stage.promptNumber < props.stage.promptCount ? "Next Prompt" : "Back to the Waiting Room",
);
</script>

<template>
  <section class="card stage">
    <p class="dr-stage-meta">
      Surrounded · Prompt {{ stage.promptNumber }} of {{ stage.promptCount }}
    </p>
    <PromptAmoeba
      :prompt="stage.prompt"
      :round-id="stage.roundId"
      :prompt-number="stage.promptNumber"
    />
    <!-- The Floor, right under the Prompt, so who has it is on the first screen -->
    <slot
      name="floor"
      :chair-id="chair?.challenger.personId ?? null"
      :exchange="chair ? { startedAt: chair.startedAt, endsAt: chair.endsAt } : null"
    />

    <template v-if="!over">
      <!-- The atom carries the Exchange: the Center, the Chair, the timer and the votes -->
      <SurroundedAtom
        :surrounded="surrounded"
        :moods="stage.moods"
        :marks="marks"
        :you-id="personId"
      />
      <p v-if="ended" class="dr-surrounded__ended">{{ ended }}</p>
      <p class="dr-surrounded__line">{{ line }}</p>

      <!-- Your part -->
      <div v-if="playing" class="stack dr-surrounded__yours">
        <button
          v-if="!surrounded.center"
          class="primary"
          type="button"
          @click="send({ type: 'volunteer-center' })"
        >
          Step up as the Center
        </button>
        <button v-else-if="isCenter && chair" type="button" @click="send({ type: 'yield-chair' })">
          Yield this Exchange
        </button>
        <button v-else-if="inChair" type="button" @click="send({ type: 'yield-chair' })">
          Yield the Chair
        </button>
        <template v-else-if="!isCenter">
          <button
            v-if="!chair && !onCooldown"
            class="primary"
            type="button"
            @click="send({ type: 'take-chair' })"
          >
            Take the Chair
          </button>
          <p v-else-if="!chair" class="muted">
            You just had the Chair: it's yours again once someone else has had it.
          </p>
          <button
            v-if="canVote"
            class="dr-surrounded__vote"
            type="button"
            :title="youVoted ? undefined : `Vote ${challengerName} out`"
            @click="send({ type: 'vote-remove', remove: !youVoted })"
          >
            <template v-if="youVoted">Take back your vote</template>
            <template v-else
              >Vote <span class="dr-surrounded__vote-name">{{ challengerName }}</span> out</template
            >
          </button>
        </template>
      </div>
      <p v-else-if="isSpectator" class="muted">
        You're a Spectator: watch the Exchanges and the votes.
      </p>
      <p v-else-if="!isHost" class="muted">
        You joined mid-Prompt: you'll be in from the next one.
      </p>

      <p v-if="surrounded.cooldown && !onCooldown && !chair && !ended" class="muted small">
        {{ surrounded.cooldown.nickname }} just had the Chair, and can take it again once someone
        else has had it.
      </p>
    </template>

    <MoodPanel :stage="stage" :person-id="personId" @send="send" />

    <!-- Summary card -->
    <template v-if="surrounded.summary">
      <h2>
        {{ surrounded.summary.exchanges }}
        {{ surrounded.summary.exchanges === 1 ? "Exchange" : "Exchanges" }}
      </h2>
      <table v-if="surrounded.exchanges.length" class="summary">
        <tbody>
          <tr v-for="(exchange, i) in surrounded.exchanges" :key="i">
            <th scope="row">{{ exchange.nickname }}</th>
            <td>{{ endedLabel(exchange.endedBy, exchange.yieldedBy) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">Nobody took the Chair.</p>
    </template>

    <!-- Host controls: the most used first; ending the Prompt set apart, and asked first -->
    <div v-if="isHost" class="dr-surrounded__host">
      <div v-if="!over" class="stack">
        <button v-if="chair" type="button" @click="send({ type: 'end-exchange' })">
          End this Exchange
        </button>
        <!-- Pick someone and it's sent; the select goes back to its placeholder. -->
        <SelectField
          v-if="surrounded.center"
          label="Put in the Chair"
          placeholder="Choose a Challenger"
          :options="chairChoices"
          :model-value="null"
          @update:model-value="(id) => id && send({ type: 'seat-challenger', personId: id })"
        />
        <SelectField
          :label="surrounded.center ? 'Replace the Center' : 'Pick the Center'"
          placeholder="Choose someone"
          :options="centerChoices"
          :model-value="null"
          @update:model-value="(id) => id && send({ type: 'choose-center', personId: id })"
        />
      </div>
      <div v-if="!checkInOpen" class="dr-surrounded__end" :class="{ 'is-over': over }">
        <button v-if="!over" type="button" class="danger" @click="endPrompt">
          End this Prompt
        </button>
        <button v-else class="primary" type="button" @click="send({ type: 'advance' })">
          {{ nextLabel }}
        </button>
      </div>
    </div>
  </section>
</template>
