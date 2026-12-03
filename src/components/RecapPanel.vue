<script setup lang="ts">
// The Recap's log: Floor time, then each Round with its Format glyph and each Prompt with what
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
  revealed,
  sideMove,
  spectrumMove,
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

const props = defineProps<{
  roomId: string;
  events: RecapEvent[];
  /** The viewer, whose lines are marked; empty for a visitor. */
  youId?: string;
  /** Show the save actions here (the live Recap); the Ended screen has them on its end card. */
  saveable?: boolean;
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
        <p class="eyebrow">Prompt {{ prompt.promptNumber }}</p>
        <h4 class="dr-recap__prompt-text">{{ prompt.text }}</h4>

        <template v-if="prompt.spectrum">
          <p v-if="!prompt.spectrum.revealed" class="muted">
            {{ prompt.endedAt === null ? "Not revealed yet." : "Ended before the reveal." }}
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
            <ul v-if="prompt.spectrum.moves.length > 0" class="dr-recap__lines">
              <li
                v-for="(m, i) in prompt.spectrum.moves"
                :key="i"
                :class="{ 'is-yours': yours(m.personId) }"
              >
                <YouMark v-if="yours(m.personId)" />{{ m.nickname }} {{ spectrumMove(m) }}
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
            {{ prompt.endedAt === null ? "Not revealed yet." : "Ended before the reveal." }}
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
            <ul v-if="prompt.middleGround.steps.length > 0" class="dr-recap__lines">
              <li
                v-for="(step, i) in prompt.middleGround.steps"
                :key="i"
                :class="{ 'is-yours': yours(step.personId) }"
              >
                <YouMark v-if="yours(step.personId)" />{{ step.nickname }} ({{ step.side }})
                {{ step.steppedIn ? "stepped in" : "stepped back" }}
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
