<script setup lang="ts">
// The Recap, Prompt by Prompt: Floor time, then each Round with its Format glyph and each Prompt with what
// happened on it (the reveal, moves, the summary card in the notch language, Exchanges) and
// its Moods inline. The viewer's own lines carry the you star. On the Ended screen it follows
// the end card (RecapEndCard), which holds the save actions; while Live it's the "Recap so
// far" and saves itself.
import { computed, onBeforeUnmount, ref } from "vue";
import {
  centerMove,
  duration,
  exchange,
  notchLabel,
  middleSteps,
  notRevealed,
  revealed,
  sideMove,
  spectrumMoves,
} from "../lib/recapCopy";
import { serverClock } from "../lib/serverClock";
import { FORMAT_GLYPH, shapeFill } from "../design/shapes";
import { FORMAT_NAMES } from "../room/lineup";
import { summarizeRecap } from "../room/recap";
import type { RecapEvent } from "../room/room";
import RecapMoods from "./RecapMoods.vue";
import RecapSave from "./RecapSave.vue";
import ShapeIcon from "./ShapeIcon.vue";
import SpectrumSummary from "./SpectrumSummary.vue";
import YouMark from "./YouMark.vue";
// PROTOTYPE (#89), throwaway: the molecule and the large atoms, only on the prototype page.
import RecapMolecule from "../prototype/recap-molecule/RecapMolecule.vue";
import SplitAtom from "../prototype/recap-molecule/SplitAtom.vue";
import { splitOf } from "../prototype/recap-molecule/split";

const props = defineProps<{
  roomId: string;
  events: RecapEvent[];
  /** The viewer, whose lines are marked; empty for a visitor. */
  youId?: string;
  /** Show the save actions here (the live Recap); the Ended screen has them on its end card. */
  saveable?: boolean;
  /** PROTOTYPE (#89): draw the molecule and each Prompt's atom in this variant. */
  prototype?: { variant: "A" | "B" | "C"; layout: "snake" | "rounds" };
}>();

// Floor turns still running count up to now, so keep now moving while the Room is Live.
// Recap times are the server's, so now is too.
const now = ref(serverClock.now());
const clock = setInterval(() => (now.value = serverClock.now()), 1000);
onBeforeUnmount(() => clearInterval(clock));

const recap = computed(() => summarizeRecap(props.events, now.value));
const floorMax = computed(() => Math.max(1, ...recap.value.floorTime.map((p) => p.ms)));
const yours = (personId: string) => !!props.youId && personId === props.youId;

/** Where the viewer ended a Spectrum Prompt, for the you star on its notch row. */
function yourEnd(positions: { after: Record<string, number | null> } | null): number | null {
  if (!props.youId || !positions) return null;
  return positions.after[props.youId] ?? null;
}
</script>

<template>
  <section class="dr-card dr-recap">
    <div class="dr-recap__head">
      <h2 class="dr-card__title">Recap</h2>
      <RecapSave
        v-if="saveable"
        :room-id="roomId"
        :events="events"
        :summary="recap"
        :ended-on="null"
      />
    </div>

    <RecapMolecule
      v-if="prototype"
      :summary="recap"
      :variant="prototype.variant"
      :layout="prototype.layout"
      :you-id="youId"
    />

    <template v-if="recap.floorTime.length > 0">
      <h3 class="dr-recap__heading">Floor time</h3>
      <ul class="dr-recap__floor">
        <li
          v-for="person in recap.floorTime"
          :key="person.personId"
          :class="{ 'is-yours': yours(person.personId) }"
        >
          <span class="dr-recap__name" :title="person.nickname">
            <YouMark v-if="yours(person.personId)" />{{ person.nickname }}
          </span>
          <span class="dr-recap__bar" :style="{ width: `${(person.ms / floorMax) * 60}%` }" />
          <span class="dr-recap__time">{{ duration(person.ms) }}</span>
        </li>
      </ul>
    </template>

    <p v-if="recap.rounds.length === 0" class="muted">No Rounds have been played yet.</p>
    <article v-for="(round, r) in recap.rounds" :key="round.roundId" class="dr-recap__round">
      <h3 class="dr-recap__round-title">
        <ShapeIcon
          :name="FORMAT_GLYPH[round.format]"
          :fill="shapeFill(r, { pinkOnScreen: true })"
          :size="32"
        />
        Round {{ r + 1 }} · {{ FORMAT_NAMES[round.format] }}
      </h3>
      <ul v-if="round.sides.length + round.centers.length > 0" class="dr-recap__lines">
        <li
          v-for="(pick, i) in round.sides"
          :key="`side-${i}`"
          :class="{ 'is-yours': yours(pick.personId) }"
        >
          <YouMark v-if="yours(pick.personId)" />{{ pick.nickname }} {{ sideMove(pick) }}
        </li>
        <li
          v-for="(center, i) in round.centers"
          :key="`center-${i}`"
          :class="{ 'is-yours': yours(center.personId) }"
        >
          <YouMark v-if="yours(center.personId)" />{{ center.nickname }} {{ centerMove(center) }}
        </li>
      </ul>

      <section v-for="prompt in round.prompts" :key="prompt.promptId" class="dr-recap__prompt">
        <h4
          :id="prototype ? `proto-prompt-${prompt.promptId}` : undefined"
          class="dr-recap__prompt-text"
          :tabindex="prototype ? -1 : undefined"
        >
          {{ prompt.text }}
        </h4>
        <SplitAtom
          v-if="prototype"
          class="proto-large-atom"
          :split="splitOf(recap, round, prompt)"
          :variant="prototype.variant"
          :size="240"
          large
          :you-id="youId"
        />

        <template v-if="prompt.spectrum">
          <p v-if="!prompt.spectrum.revealed" class="muted">
            {{ notRevealed(prompt) }}
          </p>
          <template v-else>
            <p class="dr-recap__said">
              {{ revealed(prompt.spectrum.revealed.by) }}:
              <span class="dr-recap__names">
                <span
                  v-for="p in prompt.spectrum.revealed.positions"
                  :key="p.personId"
                  :class="{ 'is-yours': yours(p.personId) }"
                  ><YouMark v-if="yours(p.personId)" />{{ p.nickname }} ({{
                    notchLabel(p.position)
                  }})</span
                >
              </span>
            </p>
            <ul v-if="spectrumMoves(prompt).length > 0" class="dr-recap__lines">
              <li
                v-for="line in spectrumMoves(prompt)"
                :key="line.personId"
                :class="{ 'is-yours': yours(line.personId) }"
              >
                <YouMark v-if="yours(line.personId)" />{{ line.nickname }} {{ line.did }}
              </li>
            </ul>
          </template>
          <SpectrumSummary
            v-if="prompt.spectrum.summary"
            :before="prompt.spectrum.summary.before"
            :after="prompt.spectrum.summary.after"
            :yours="yourEnd(prompt.spectrum.positions)"
          />
        </template>

        <template v-if="prompt.middleGround">
          <p v-if="!prompt.middleGround.revealed" class="muted">
            {{ notRevealed(prompt) }}
          </p>
          <template v-else>
            <p class="dr-recap__said">
              {{ revealed(prompt.middleGround.revealed.by) }}. In the middle:
              <span
                v-if="prompt.middleGround.revealed.choices.some((c) => c.steppedIn)"
                class="dr-recap__names"
              >
                <span
                  v-for="c in prompt.middleGround.revealed.choices.filter((c) => c.steppedIn)"
                  :key="c.personId"
                  :class="{ 'is-yours': yours(c.personId) }"
                  ><YouMark v-if="yours(c.personId)" />{{ c.nickname
                  }}{{ c.side ? ` (${c.side})` : "" }}</span
                >
              </span>
              <template v-else>nobody</template>
            </p>
            <ul v-if="middleSteps(prompt).length > 0" class="dr-recap__lines">
              <li
                v-for="(line, i) in middleSteps(prompt)"
                :key="i"
                :class="{ 'is-yours': yours(line.personId) }"
              >
                <YouMark v-if="yours(line.personId)" />{{ line.nickname }} {{ line.did }}
              </li>
            </ul>
          </template>
          <ul v-if="prompt.middleGround.summary" class="dr-recap__lines">
            <li v-for="side in prompt.middleGround.summary.sides" :key="side.name">
              {{ side.name }}: {{ side.steppedIn }} of {{ side.onSide }} stepped in
            </li>
          </ul>
        </template>

        <template v-if="prompt.surrounded">
          <p v-if="prompt.surrounded.exchanges.length === 0" class="muted">
            Nobody took the Chair.
          </p>
          <ul v-else class="dr-recap__lines">
            <li
              v-for="(e, i) in prompt.surrounded.exchanges"
              :key="i"
              :class="{ 'is-yours': yours(e.challengerId) }"
            >
              <YouMark v-if="yours(e.challengerId)" />{{ e.nickname }} {{ exchange(e) }}
              <template v-if="e.votes.some((v) => v.remove)">
                (votes to remove:
                {{
                  e.votes
                    .filter((v) => v.remove)
                    .map((v) => v.nickname)
                    .join(", ")
                }})
              </template>
            </li>
          </ul>
          <p v-if="prompt.surrounded.summary" class="dr-recap__said">
            {{ prompt.surrounded.summary.exchanges }}
            {{ prompt.surrounded.summary.exchanges === 1 ? "Exchange" : "Exchanges" }}
          </p>
        </template>

        <RecapMoods :prompt="prompt" :you-id="youId" />
      </section>
    </article>
  </section>
</template>
