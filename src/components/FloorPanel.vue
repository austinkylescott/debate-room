<script setup lang="ts">
// The Floor (DESIGN.md "The Floor"): a compact strip right under the Prompt on every Stage,
// and a card of its own outside a Round. A small kidney carries the atom: whoever has the
// Floor is its nucleus with the 3px spark ring, the speaking timer's arc rings them, and the
// raised hands ride the outer orbit as numbered electrons. Beside it, who has the Floor, the
// time left at the Count size and who's next. During a Surrounded Exchange the clock (arc and
// digits) is the Exchange's, a copy of the atom's. Under it, the one thing you can do: raise or
// lower your hand, or for the Host, give it to the next hand in one tap. Giving the Floor to
// anyone else happens on their row in the Waiting Room.
import { computed, useId } from "vue";
import {
  FLOOR_ATOM as A,
  FLOOR_KIDNEY,
  floorFill,
  NUCLEUS_YOU,
  queueSeats,
} from "../design/floorAtom";
import { ON_FILL, type ShapeFill } from "../design/shapes";
import { firstName, initials } from "../lib/electron";
import { useDrawsRings, useRingsDrawnElsewhere } from "../lib/floorRings";
import { useTimer } from "../lib/useTimer";
import { MOODS, type Mood } from "../room/mood";
import type { FloorView, Intent } from "../room/room";
import SpeakingTimerField from "./SpeakingTimerField.vue";
import Electron from "./Electron.vue";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = defineProps<{
  floor: FloorView;
  youId: string;
  /** Runs the Room (the Host or a Co-Host): gives the Floor, takes it back, sets the timer. */
  isHost: boolean;
  isSpectator?: boolean;
  /** Each Playing person's Mood, shown beside the speaker's name. */
  moods?: Record<string, Mood>;
  /** The kidney's fill (design/floorAtom.ts floorFill). */
  fill?: ShapeFill;
  /** Inside a Stage, as its strip under the Prompt; otherwise a card of its own. */
  onStage?: boolean;
  /** Surrounded: whoever is in the Chair. The atom draws and rings them, so the strip names
   *  and rings no second chip for them. */
  chairId?: string | null;
  /** Surrounded: the Exchange under way, whose time the strip's clock shows. */
  exchange?: { startedAt: number; endsAt: number } | null;
}>();
const emit = defineEmits<{ send: [intent: Intent] }>();

const heading = useId();
const kidneyFill = computed(() => props.fill ?? floorFill(null));
const style = computed(() => ({
  "--floor-fill": `var(--${kidneyFill.value})`,
  "--floor-ink": `var(--${ON_FILL[kidneyFill.value]})`,
}));

/** Who the nucleus features: the first person with the Floor. */
const speaker = computed(() => props.floor.holders[0] ?? null);
// The nucleus rings the speaker, so the Stage's diagrams and seats leave them unringed.
useDrawsRings(() => (speaker.value ? [speaker.value.personId] : []), { lead: true });
/** Everyone else with the Floor: named beside the speaker (not the Chair, whom the atom shows). */
const others = computed(() =>
  props.floor.holders.slice(1).filter((h) => h.personId !== props.chairId),
);
// Each of them is ringed here only if no diagram or seat rings them (between Rounds, or a Host
// who isn't Playing): every holder ringed once, visibly.
const self = Symbol("floor strip");
const ringedElsewhere = useRingsDrawnElsewhere(self);
useDrawsRings(
  () => others.value.map((h) => h.personId).filter((id) => !ringedElsewhere.value.has(id)),
  { key: self },
);

const youHaveFloor = computed(() => props.floor.holders.some((h) => h.personId === props.youId));
const yourHand = computed(() => {
  const index = props.floor.raisedHands.findIndex((h) => h.personId === props.youId);
  return index === -1 ? null : index + 1;
});
const speakerMood = computed(
  () => MOODS.find((m) => m.id === props.moods?.[speaker.value?.personId ?? ""]) ?? null,
);

const timer = useTimer(() => {
  const e = props.exchange;
  if (e) {
    return {
      endsAt: e.endsAt,
      totalSeconds: (e.endsAt - e.startedAt) / 1000,
      label: "Exchange time",
    };
  }
  const s = speaker.value;
  if (!s || s.endsAt === null) return null;
  return {
    endsAt: s.endsAt,
    totalSeconds: s.durationSeconds ?? 0,
    timeUp: s.timeUp,
    label: s.personId === props.youId ? "Your speaking time" : `${s.nickname}'s speaking time`,
  };
});
const timed = computed(() => Boolean(props.exchange) || (speaker.value?.endsAt ?? null) !== null);
const ARC_LENGTH = 2 * Math.PI * A.timer;
/** The arc and its tip turn about the nucleus. */
const CENTRE = `${A.cx}px ${A.cy}px`;
const arcDash = computed(() => ({
  strokeDasharray: `${ARC_LENGTH * timer.fraction.value} ${ARC_LENGTH}`,
  transformOrigin: CENTRE,
}));

/** The raised-hand queue on the outer orbit. */
const seats = computed(() => queueSeats(props.floor.raisedHands, props.youId));
/** "Next: Dev, then Kiki": the first two raised hands. */
const next = computed(() => {
  const [first, second] = props.floor.raisedHands;
  if (!first) return null;
  const [a, b] = [first, second].map((h) => h && firstName(h.nickname));
  return b ? `Next: ${a}, then ${b}` : `Next: ${a}`;
});
const nextHand = computed(() => props.floor.raisedHands[0] ?? null);

const canRaise = computed(
  () => !props.isHost && !props.isSpectator && !youHaveFloor.value && yourHand.value === null,
);

function takeBack() {
  const [only, ...rest] = props.floor.holders;
  if (!only) return;
  emit(
    "send",
    rest.length ? { type: "clear-floor" } : { type: "take-floor", personId: only.personId },
  );
}
</script>

<template>
  <section
    class="dr-floor"
    :class="{ card: !onStage, 'dr-floor--stage': onStage }"
    :aria-labelledby="heading"
    :style="style"
  >
    <h2 :id="heading" :class="onStage ? 'sr-only' : 'dr-floor__title'">The Floor</h2>

    <div class="dr-floor__strip">
      <svg
        class="dr-floor__atom"
        :viewBox="`0 0 ${A.width} ${A.height}`"
        :width="A.width"
        :height="A.height"
        aria-hidden="true"
      >
        <path class="dr-floor__kidney" :d="FLOOR_KIDNEY.d" :transform="FLOOR_KIDNEY.transform" />
        <circle class="dr-floor__face" :cx="A.cx" :cy="A.cy" :r="A.face" />
        <circle class="dr-floor__orbit" :cx="A.cx" :cy="A.cy" :r="A.queue" />

        <!-- The speaking time left, ringing the nucleus; with no timer, two plain orbits -->
        <template v-if="timed">
          <g :class="{ 'is-low': timer.low.value, 'is-done': timer.done.value }">
            <circle class="dr-floor__keyline" :cx="A.cx" :cy="A.cy" :r="A.timer" :style="arcDash" />
            <circle class="dr-floor__arc" :cx="A.cx" :cy="A.cy" :r="A.timer" :style="arcDash" />
            <g
              v-if="!timer.done.value"
              class="dr-floor__tip"
              :style="{
                transform: `rotate(${timer.fraction.value * 360}deg)`,
                transformOrigin: CENTRE,
              }"
            >
              <circle :cx="A.cx" :cy="A.cy - A.timer" r="4" />
            </g>
          </g>
        </template>
        <template v-else>
          <ellipse
            v-for="angle in [-45, 45]"
            :key="angle"
            class="dr-floor__atom-orbit"
            :cx="A.cx"
            :cy="A.cy"
            :rx="A.timer"
            ry="11"
            :transform="`rotate(${angle} ${A.cx} ${A.cy})`"
          />
        </template>

        <!-- The nucleus: whoever has the Floor, or a dashed empty seat -->
        <g v-if="speaker">
          <circle class="dr-atom-electron__speaking" :cx="A.cx" :cy="A.cy" :r="A.ring" />
          <circle class="dr-atom-electron__disc is-raised" :cx="A.cx" :cy="A.cy" :r="A.nucleus" />
          <text class="dr-floor__initials" :x="A.cx" :y="A.cy" dominant-baseline="central">
            {{ initials(speaker.nickname) }}
          </text>
          <ShapeGlyph
            v-if="speaker.personId === youId"
            name="you"
            :x="A.cx + NUCLEUS_YOU.x"
            :y="A.cy + NUCLEUS_YOU.y"
            :size="16"
          />
        </g>
        <circle v-else class="dr-floor__empty" :cx="A.cx" :cy="A.cy" :r="A.nucleus" />

        <!-- The raised hands, in order, on the outer orbit -->
        <g v-for="seat in seats" :key="seat.personId">
          <circle
            class="dr-atom-electron__disc is-surface"
            :cx="seat.x"
            :cy="seat.y"
            :r="A.electron"
          />
          <text class="dr-floor__queued" :x="seat.x" :y="seat.y" dominant-baseline="central">
            {{ seat.label }}
          </text>
          <g
            v-if="seat.number"
            :transform="`translate(${seat.hand.x.toFixed(2)} ${seat.hand.y.toFixed(2)})`"
          >
            <path class="dr-atom-electron__hand" d="M0,-10 L8,0 L0,10 L-8,0Z" />
            <text class="dr-atom-electron__hand-number" dominant-baseline="central">
              {{ seat.number }}
            </text>
          </g>
          <ShapeGlyph v-if="seat.you" name="you" :x="seat.you.x" :y="seat.you.y" :size="16" />
        </g>
      </svg>

      <div class="dr-floor__who">
        <p class="dr-floor__label">On the Floor</p>
        <!-- The Mood runs on after the name, so a long first word keeps the whole line -->
        <p v-if="speaker" class="dr-floor__speaker" :title="speaker.nickname">
          <span class="dr-floor__name">{{ speaker.nickname }}</span>
          <template v-if="speakerMood">
            {{ " "
            }}<span class="dr-floor__mood" role="img" :aria-label="speakerMood.label">{{
              speakerMood.emoji
            }}</span>
          </template>
        </p>
        <p v-else class="dr-floor__speaker">No one yet</p>
        <!-- Everyone else with the Floor, ringed here unless a diagram or seat rings them -->
        <ul v-if="others.length" class="dr-floor__also">
          <li v-for="holder in others" :key="holder.personId">
            <Electron
              :name="holder.nickname"
              size="sm"
              layout="row"
              speaking
              :ringless="ringedElsewhere.has(holder.personId)"
            />
          </li>
        </ul>
        <!-- The Exchange's clock is for the eyes only: the atom holds that one real timer -->
        <div v-if="timed" class="dr-floor__clock" :aria-hidden="exchange ? 'true' : undefined">
          <span
            class="dr-floor__count"
            :class="{ 'is-done': timer.done.value }"
            :role="exchange ? undefined : 'timer'"
            :aria-label="exchange ? undefined : timer.name.value"
            >{{ timer.digits.value }}</span
          >
          <span v-if="exchange" class="dr-floor__clock-label">Exchange time</span>
          <span v-if="timer.low.value" class="dr-floor__wrap-up" aria-hidden="true">Wrap up</span>
        </div>
        <p v-if="next" class="dr-floor__next" :title="next">{{ next }}</p>
        <p v-if="floor.raisedHands.length > 2" class="sr-only">
          Hands up, in order: {{ floor.raisedHands.map((h) => h.nickname).join(", ") }}.
        </p>
        <span class="sr-only" aria-live="polite">{{
          exchange ? "" : timer.announcement.value
        }}</span>
      </div>
    </div>

    <!-- The Host gives it to the next hand in one tap (anyone else, from their row) and takes
         it back, on one row; the speaking timer on its own line below -->
    <div v-if="isHost" class="dr-floor__host">
      <div v-if="nextHand || floor.holders.length" class="dr-floor__actions">
        <button
          v-if="nextHand"
          type="button"
          class="dr-floor__give"
          @click="emit('send', { type: 'give-floor', personId: nextHand.personId })"
        >
          Give it to {{ firstName(nextHand.nickname) }}
        </button>
        <button
          v-if="floor.holders.length"
          type="button"
          class="link dr-floor__take"
          @click="takeBack"
        >
          {{ floor.holders.length > 1 ? "Take it back from all" : "Take it back" }}
        </button>
      </div>
      <SpeakingTimerField
        class="dr-floor__timer-field"
        :seconds="floor.timerSeconds"
        @send="emit('send', $event)"
      />
    </div>

    <!-- Participants ask for the Floor; Spectators only watch -->
    <div v-else class="dr-floor__actions">
      <p v-if="isSpectator" class="muted small">Spectators watch: they don't raise hands.</p>
      <p v-else-if="youHaveFloor" class="dr-floor__state">You have the Floor.</p>
      <template v-else-if="yourHand !== null">
        <p class="dr-floor__state">Your hand is up: number {{ yourHand }}.</p>
        <button type="button" @click="emit('send', { type: 'lower-hand' })">Lower your hand</button>
      </template>
      <button
        v-else-if="canRaise"
        class="primary dr-floor__raise"
        type="button"
        @click="emit('send', { type: 'raise-hand' })"
      >
        Raise your hand
      </button>
    </div>
  </section>
</template>
