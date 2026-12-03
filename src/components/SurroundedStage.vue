<script setup lang="ts">
import { computed } from "vue";
import { useDiagramMarks, useDrawsRings } from "../lib/floorRings";
import type { FloorView, Intent, StageView } from "../room/room";
import type { ExchangeEnd, Yielder } from "../room/surrounded";
import Electron from "./Electron.vue";
import MoodPanel from "./MoodPanel.vue";
import PromptAmoeba from "./PromptAmoeba.vue";
import SelectField from "./SelectField.vue";
import SurroundedAtom from "./SurroundedAtom.vue";
import Timer from "./Timer.vue";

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

/** Someone's current Mood, shown on their electron. */
const moodOf = (personId: string) => props.stage.moods[personId] ?? null;

const marks = useDiagramMarks(() => props.floor);
// The Center's and the Chair's seats carry their Floor rings (the atom above leaves them off).
useDrawsRings(() =>
  over.value
    ? []
    : [surrounded.value.center?.personId, chair.value?.challenger.personId].filter(
        (id): id is string => Boolean(id),
      ),
);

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

const advanceLabel = computed(() => {
  if (!over.value) return "End this Prompt";
  return props.stage.promptNumber < props.stage.promptCount
    ? "Next Prompt"
    : "Back to the Waiting Room";
});
</script>

<template>
  <section class="card stage">
    <p class="eyebrow">Surrounded · Prompt {{ stage.promptNumber }} of {{ stage.promptCount }}</p>
    <PromptAmoeba
      :prompt="stage.prompt"
      :round-id="stage.roundId"
      :prompt-number="stage.promptNumber"
    />
    <!-- The Floor, right under the Prompt, so who has it is on the first screen -->
    <slot name="floor" />

    <template v-if="!over">
      <!-- The Center as the nucleus, the Chair on its bond, the Challengers on the shell -->
      <SurroundedAtom
        :surrounded="surrounded"
        :moods="stage.moods"
        :marks="marks"
        :you-id="personId"
      />

      <!-- The Center and the Chair, by name, with the Exchange timer and the votes -->
      <div class="pair surrounded">
        <div class="seat">
          <p class="eyebrow">Center</p>
          <Electron
            v-if="surrounded.center"
            :name="surrounded.center.nickname"
            size="lg"
            :mood="moodOf(surrounded.center.personId)"
            v-bind="marks(surrounded.center.personId)"
          />
          <p v-else class="muted">Waiting for a Center to step up</p>
        </div>
        <div class="seat">
          <p class="eyebrow">The Chair</p>
          <template v-if="chair">
            <Electron
              :name="chair.challenger.nickname"
              size="lg"
              :mood="moodOf(chair.challenger.personId)"
              v-bind="marks(chair.challenger.personId)"
            />
            <Timer
              class="exchange-timer"
              :ends-at="chair.endsAt"
              :total-seconds="(chair.endsAt - chair.startedAt) / 1000"
              label="Exchange time"
            />
            <p class="small">
              Votes to remove: {{ chair.votes.length }} of {{ chair.votesNeeded }} needed
              <template v-if="chair.votes.length">
                ({{ chair.votes.map((v) => v.nickname).join(", ") }})
              </template>
            </p>
          </template>
          <p v-else class="muted">Empty</p>
        </div>
      </div>

      <!-- Your part -->
      <div v-if="playing" class="stack">
        <template v-if="!surrounded.center">
          <button class="primary" type="button" @click="send({ type: 'volunteer-center' })">
            Step up as the Center
          </button>
        </template>
        <template v-else-if="isCenter">
          <p class="muted">You're the Center: defend the Prompt.</p>
          <button v-if="chair" type="button" @click="send({ type: 'yield-chair' })">
            Yield this Exchange
          </button>
        </template>
        <template v-else-if="inChair">
          <p class="muted">You have the chair. Make your case.</p>
          <button type="button" @click="send({ type: 'yield-chair' })">Yield the Chair</button>
        </template>
        <template v-else>
          <button
            v-if="!chair && !onCooldown"
            class="primary"
            type="button"
            @click="send({ type: 'take-chair' })"
          >
            Take the Chair
          </button>
          <p v-else-if="!chair" class="muted">
            You just had the Chair. Someone else needs a turn first.
          </p>
          <button
            v-if="canVote"
            type="button"
            :class="{ danger: !youVoted }"
            @click="send({ type: 'vote-remove', remove: !youVoted })"
          >
            {{ youVoted ? "Take back your vote" : "Vote to remove the Challenger" }}
          </button>
        </template>
      </div>
      <p v-else-if="isSpectator" class="muted">
        You're a Spectator: you watch the Chair and the votes.
      </p>
      <p v-else-if="!isHost" class="muted">
        You joined mid-Prompt: you'll be in from the next one.
      </p>

      <p v-if="surrounded.cooldown && !onCooldown" class="muted small">
        {{ surrounded.cooldown.nickname }} just had the Chair and waits for someone else's turn.
      </p>

      <ul v-if="surrounded.exchanges.length" class="moves small">
        <li v-for="(exchange, i) in surrounded.exchanges" :key="i">
          {{ exchange.nickname }}: {{ endedLabel(exchange.endedBy, exchange.yieldedBy) }}
        </li>
      </ul>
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
      <p v-else class="muted">Nobody took the chair.</p>
    </template>

    <!-- Host controls -->
    <div v-if="isHost" class="host-controls stack">
      <template v-if="!over">
        <!-- Pick someone and it's sent; the select goes back to its placeholder. -->
        <SelectField
          :label="surrounded.center ? 'Replace the Center' : 'Pick the Center'"
          placeholder="Choose someone"
          :options="centerChoices"
          :model-value="null"
          @update:model-value="(id) => id && send({ type: 'choose-center', personId: id })"
        />
        <SelectField
          v-if="surrounded.center"
          label="Put in the Chair"
          placeholder="Choose a Challenger"
          :options="chairChoices"
          :model-value="null"
          @update:model-value="(id) => id && send({ type: 'seat-challenger', personId: id })"
        />
        <button v-if="chair" type="button" @click="send({ type: 'end-exchange' })">
          End this Exchange
        </button>
      </template>
      <button
        v-if="!checkInOpen"
        :class="{ primary: over }"
        type="button"
        @click="send({ type: 'advance' })"
      >
        {{ advanceLabel }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.surrounded .seat {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 0.75rem;
  text-align: center;
}
.exchange-timer {
  margin: 0.25rem 0;
}
</style>
