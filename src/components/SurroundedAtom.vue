<script setup lang="ts">
// Surrounded in the orbit language (DESIGN.md, ring and dot): the Center is the nucleus,
// the ring its orbit, and the Chair the dot on the ring, joined to it by an ink bond (an
// open, dashed seat when it's empty). The drawing carries the Exchange: the Center's and the
// Chair's names and roles, the Exchange timer draining along the bond (mustard on an ink
// keyline, ink in the last 10 seconds, never the spark) with its digits beside it, and a
// ball-starburst badge counting the votes to remove the Challenger. The Challengers wait on
// the dashed outer shell, whose top stays clear for the Chair's name. Each person appears
// here once, carrying their own Floor ring; the drawing is summed up for screen readers in
// one sentence, and the Exchange timer is a real timer beside it.
import { computed } from "vue";
import { awayFrom, seatsOnOrbit } from "../lib/atoms";
import { BADGE_MIN_SIZE } from "../design/shapes";
import type { FloorMarks } from "../lib/electron";
import { useDrawsRings } from "../lib/floorRings";
import { pillName } from "../lib/orbit";
import { useDiagram } from "../lib/useDiagram";
import { useTimer } from "../lib/useTimer";
import type { Mood } from "../room/mood";
import type { SurroundedView } from "../room/surrounded";
import AtomElectron from "./AtomElectron.vue";
import ShapeGlyph from "./ShapeGlyph.vue";
import StageTargets from "./StageTargets.vue";

const props = defineProps<{
  surrounded: SurroundedView;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
  /** The viewer, whose electron carries the compass star and whose name reads "You". */
  youId?: string | null;
}>();

const VIEW = { width: 358, height: 284 };
const CENTER = { x: 179, y: 154 };
const NUCLEUS = 20;
const INNER = 80;
const SHELL = { rx: 166, ry: 112 };
const CHAIR = { x: CENTER.x, y: CENTER.y - INNER };
const R = 13;
/** The shell's top stays clear round the Chair's name: this much of the orbit, in radians. */
const SHELL_GAP = 1.3;
/** The bond between the Chair's rim and the Center's: the Exchange timer drains along it. */
const BOND = { from: CHAIR.y + R, to: CENTER.y - NUCLEUS };
/** The votes badge, beside the Chair: big enough that its count's calm centre holds 12px. */
const VOTES = { x: CHAIR.x + 36, y: CHAIR.y - 4, size: BADGE_MIN_SIZE };
/** Where the labels sit: the Chair's above its dot, the Center's under the nucleus. */
const LABELS = {
  chairRole: CHAIR.y - 52,
  chairName: CHAIR.y - R - 16,
  centerName: CENTER.y + NUCLEUS + 18,
  centerRole: CENTER.y + NUCLEUS + 40,
  clock: { x: CENTER.x + 12, y: (BOND.from + BOND.to) / 2 },
};

const { unit, scale, vars, isYou } = useDiagram(VIEW.width, () => props.youId);
const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;

const chair = computed(() => props.surrounded.chair);
const waiting = computed(() =>
  props.surrounded.challengers.filter((p) => p.personId !== chair.value?.challenger.personId),
);
// The shell's seats run clockwise from the upper right round to the upper left.
const shell = computed(() => {
  const seating = seatsOnOrbit(
    CENTER,
    SHELL.rx,
    SHELL.ry,
    waiting.value.length,
    R,
    -Math.PI / 2 + SHELL_GAP / 2,
    2 * Math.PI - SHELL_GAP,
  );
  return {
    electrons: seating.seats.map((seat, i) => ({ ...seat, person: waiting.value[i] })),
    extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
    rest: waiting.value.slice(seating.seats.length),
  };
});

/**
 * Where the Host's orbit menu can be tapped. The Center and the Chair only give the Floor
 * back: an Exchange's own rules decide who speaks.
 */
const seats = computed(() => {
  const held = (group: string, x: number, y: number, radius: number) => ({ group, x, y, radius });
  const { center } = props.surrounded;
  const { electrons, extra, rest } = shell.value;
  return [
    ...(center
      ? [{ ...held("center", CENTER.x, CENTER.y, NUCLEUS), people: [center], floorOnly: true }]
      : []),
    ...(chair.value
      ? [
          {
            ...held("chair", CHAIR.x, CHAIR.y, R),
            people: [chair.value.challenger],
            floorOnly: true,
          },
        ]
      : []),
    ...electrons.map((e) => ({ ...held("shell", e.x, e.y, R), people: [e.person] })),
    ...(extra ? [{ ...held("shell", extra.x, extra.y, R), people: rest }] : []),
  ];
});

// Everyone drawn here carries their own Floor ring, the Center and the Chair included.
useDrawsRings(() =>
  [
    props.surrounded.center?.personId,
    chair.value?.challenger.personId,
    ...shell.value.electrons.map((e) => e.person.personId),
  ].filter((id): id is string => Boolean(id)),
);

/**
 * Your electron's free side, turned to the nearest diagonal: the you star then sits on the
 * disc's rim at a corner, as on the other diagrams, clear of wide initials ("AM") that a
 * star straight beside them would cover.
 */
const onDiagonal = (away: number) =>
  Math.round((away - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4;

const nameOf = (person: { personId: string; nickname: string }) =>
  pillName(person.nickname, isYou(person.personId));

const timer = useTimer(() =>
  chair.value
    ? {
        endsAt: chair.value.endsAt,
        totalSeconds: (chair.value.endsAt - chair.value.startedAt) / 1000,
        label: "Exchange time",
      }
    : null,
);
/** The timer's stripe runs from the Chair's rim toward the Center, shrinking back to the Chair. */
const stripeEnd = computed(() => BOND.from + (BOND.to - BOND.from) * timer.fraction.value);

const summary = computed(() => {
  const s = props.surrounded;
  const center = s.center ? `Center: ${s.center.nickname}.` : "No Center yet.";
  const seat = chair.value
    ? ` In the Chair: ${chair.value.challenger.nickname}, ${chair.value.votes.length} of ${chair.value.votesNeeded} votes to remove.`
    : " The Chair is open.";
  const n = waiting.value.length;
  return `${center}${seat} ${n} ${n === 1 ? "Challenger" : "Challengers"} waiting.`;
});
</script>

<template>
  <div ref="diagram" class="dr-atoms dr-atoms--surrounded" :style="vars">
    <div role="img" :aria-label="summary">
      <svg :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`" aria-hidden="true">
        <ellipse
          class="dr-atoms__orbit dr-atoms__orbit--shell"
          :cx="CENTER.x"
          :cy="CENTER.y"
          :rx="SHELL.rx"
          :ry="SHELL.ry"
        />
        <circle class="dr-atoms__orbit" :cx="CENTER.x" :cy="CENTER.y" :r="INNER" />

        <!-- The bond is the Exchange, and its timer drains along it -->
        <template v-if="chair">
          <line
            class="dr-atoms__bond"
            :x1="CENTER.x"
            :y1="BOND.from"
            :x2="CENTER.x"
            :y2="BOND.to"
          />
          <g v-if="!timer.done.value" :class="{ 'is-low': timer.low.value }">
            <line
              class="dr-atoms__bond-keyline"
              :x1="CENTER.x"
              :y1="BOND.from"
              :x2="CENTER.x"
              :y2="stripeEnd"
            />
            <line
              class="dr-atoms__bond-time"
              :x1="CENTER.x"
              :y1="BOND.from"
              :x2="CENTER.x"
              :y2="stripeEnd"
            />
          </g>
        </template>

        <AtomElectron
          v-if="surrounded.center"
          :x="CENTER.x"
          :y="CENTER.y"
          :radius="NUCLEUS"
          :name="surrounded.center.nickname"
          fill="surface"
          :mood="moods[surrounded.center.personId] ?? null"
          :you="isYou(surrounded.center.personId)"
          :data-person-id="surrounded.center.personId"
          v-bind="marks(surrounded.center.personId)"
        />
        <!-- No Center yet: an open nucleus -->
        <circle v-else class="dr-atoms__seat" :cx="CENTER.x" :cy="CENTER.y" :r="NUCLEUS" />

        <template v-if="chair">
          <AtomElectron
            :x="CHAIR.x"
            :y="CHAIR.y"
            :name="chair.challenger.nickname"
            fill="raised"
            :mood="moods[chair.challenger.personId] ?? null"
            :you="isYou(chair.challenger.personId)"
            :away="Math.PI / 4"
            :data-person-id="chair.challenger.personId"
            v-bind="marks(chair.challenger.personId)"
          />
          <g
            v-if="chair.votes.length"
            :transform="`translate(${VOTES.x} ${VOTES.y}) scale(${unit.toFixed(4)})`"
          >
            <ShapeGlyph name="badge" fill="mustard" :size="VOTES.size" />
            <text class="dr-atoms__votes-number" dominant-baseline="central">
              {{ chair.votes.length }}
            </text>
          </g>
        </template>
        <!-- An empty Chair: an open seat on the ring, an invitation -->
        <circle v-else class="dr-atoms__seat" :cx="CHAIR.x" :cy="CHAIR.y" :r="R" />

        <AtomElectron
          v-for="e in shell.electrons"
          :key="e.person.personId"
          :x="e.x"
          :y="e.y"
          :name="e.person.nickname"
          fill="raised"
          :mood="moods[e.person.personId] ?? null"
          :you="isYou(e.person.personId)"
          :away="isYou(e.person.personId) ? onDiagonal(awayFrom(CENTER, e)) : awayFrom(CENTER, e)"
          :data-person-id="e.person.personId"
          v-bind="marks(e.person.personId)"
        />
        <AtomElectron
          v-if="shell.extra"
          :x="shell.extra.x"
          :y="shell.extra.y"
          :name="`+${shell.extra.overflow}`"
          fill="surface"
        />
      </svg>

      <!-- Names and roles: the Chair's above its dot, the Center's under the nucleus -->
      <span
        class="dr-atoms__label dr-atoms__label--caption dr-atoms__label--role"
        :style="{ left: pct(CHAIR.x, VIEW.width), top: pct(LABELS.chairRole, VIEW.height) }"
        >The Chair</span
      >
      <span
        class="dr-atoms__name"
        :class="{ 'is-open': !chair }"
        :title="chair?.challenger.nickname"
        :style="{ left: pct(CHAIR.x, VIEW.width), top: pct(LABELS.chairName, VIEW.height) }"
        >{{ chair ? nameOf(chair.challenger) : "Open" }}</span
      >
      <span
        class="dr-atoms__name"
        :class="{ 'is-open': !surrounded.center }"
        :title="surrounded.center?.nickname"
        :style="{ left: pct(CENTER.x, VIEW.width), top: pct(LABELS.centerName, VIEW.height) }"
        >{{ surrounded.center ? nameOf(surrounded.center) : "Open" }}</span
      >
      <span
        class="dr-atoms__label dr-atoms__label--caption dr-atoms__label--role"
        :style="{ left: pct(CENTER.x, VIEW.width), top: pct(LABELS.centerRole, VIEW.height) }"
        >Center</span
      >
    </div>

    <!-- The Exchange timer's digits, beside the bond: a real timer, outside the picture -->
    <span
      v-if="chair"
      class="dr-atoms__clock"
      :class="{ 'is-low': timer.low.value }"
      role="timer"
      :aria-label="timer.name.value"
      :style="{ left: pct(LABELS.clock.x, VIEW.width), top: pct(LABELS.clock.y, VIEW.height) }"
      >{{ timer.digits.value }}</span
    >
    <span class="sr-only" aria-live="polite">{{ timer.announcement.value }}</span>
    <StageTargets :seats="seats" :box="VIEW" :scale="scale" />
  </div>
</template>
