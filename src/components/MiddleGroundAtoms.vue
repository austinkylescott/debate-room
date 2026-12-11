<script setup lang="ts">
// Middle Ground in the orbit language (AtomicOrbitLanguage.md, directional): each Side is
// an atom with its people as electrons, and stepping in moves an electron into the shared
// bond between them, the avocado bowl. Electrons keep their Side's colour, so the middle
// shows who crossed over. The drawing is the list: tapping an atom or the bowl names its
// people under it (as the Spectrum's orbits do), and each one is a toggle button whose
// accessible name says who's there. Draws only what this viewer may see: before the reveal
// someone Playing sees everyone on their Side, and the bowl closed under a dashed lid and an
// ink veil (hard rule 4). At the reveal a starburst stands out once round the bowl.
import { Toggle, ToggleGroup } from "@ui-sdk/vue/toggle";
import { computed, onUnmounted, ref, watch } from "vue";
import { SHAPES } from "../design/shapes";
import { awayFrom, bowlRows, seatsInRows, seatsOnOrbit } from "../lib/atoms";
import type { FloorMarks } from "../lib/electron";
import { useDrawsRings, useRowMarks } from "../lib/floorRings";
import { pct, useDiagram } from "../lib/useDiagram";
import type { MiddleGroundPersonView, MiddleGroundView } from "../room/middle-ground";
import type { Mood } from "../room/mood";
import AtomElectron from "./AtomElectron.vue";
import CheckGlyph from "./CheckGlyph.vue";
import PeopleCluster from "./PeopleCluster.vue";
import StageTargets from "./StageTargets.vue";

const props = defineProps<{
  middle: MiddleGroundView;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
  /** A Host or Co-Host who isn't Playing, seeing choices before the reveal. */
  peeking: boolean;
  /** The viewer, whose electron carries the compass star. */
  youId?: string | null;
}>();

const VIEW = { width: 358, height: 308 };
const R = 13;
const ATOMS = [
  { x: 92, y: 104 },
  { x: 266, y: 104 },
];
const ORBIT = 54;
const NUCLEUS = 22;
/** The bowl: a half-disc of radius 80 hanging from its rim at y 200, centred between the atoms. */
const BOWL = { x: 179, y: 200, radius: 80 };
/** SHAPES.bowl is a half-disc of radius 48 hanging from (0, -12). */
const BOWL_SCALE = BOWL.radius / 48;
/** Rows from about 40% down the bowl, or from just under the rim when they don't all fit. */
const BOWL_ROWS = {
  low: bowlRows(BOWL, R, BOWL.radius * 0.4),
  high: bowlRows(BOWL, R),
};
/** While choices are hidden, a dashed lid closes the bowl's flat top, a little above the rim. */
const LID = { y: BOWL.y - 4, reach: BOWL.radius + 8 };
/**
 * The veil over the closed bowl: three parallel ink hairlines rising to the right, as on a
 * Surprise Prompt's amoeba, low in the bowl and clear of its words.
 */
const VEIL = [-26, 0, 26].map((shift, i) => {
  const half = i === 1 ? 12 : 9;
  const cx = BOWL.x + shift;
  const cy = BOWL.y + 58;
  return { x1: cx - half, y1: cy + half, x2: cx + half, y2: cy - half };
});
/** The reveal's starburst: twelve ball-tipped rays, evenly round the bowl's centre. */
const BURST = Array.from({ length: 12 }, (_, i) => {
  const angle = (Math.PI * 2 * (i + 0.5)) / 12;
  const reach = i % 2 ? 50 : 62;
  return {
    x1: BOWL.x + Math.cos(angle) * 24,
    y1: BOWL.y + Math.sin(angle) * 24,
    x2: BOWL.x + Math.cos(angle) * reach,
    y2: BOWL.y + Math.sin(angle) * reach,
  };
});
const FILLS = ["disagree", "agree"] as const;

const { vars, scale, isYou } = useDiagram(VIEW.width, () => props.youId);

const placed = computed(() => props.middle.people.filter((p) => p.side !== null));
const onSide = (side: 0 | 1) => placed.value.filter((p) => p.side === side && p.inMiddle !== true);
const inMiddle = computed(() => placed.value.filter((p) => p.inMiddle === true));

const atoms = computed(() =>
  ([0, 1] as const).map((side) => {
    const people = onSide(side);
    // Each Side's people start on its outer edge, away from the bowl.
    const seating = seatsOnOrbit(
      ATOMS[side],
      ORBIT,
      ORBIT,
      people.length,
      R,
      side === 0 ? Math.PI : 0,
    );
    return {
      side,
      center: ATOMS[side],
      fill: FILLS[side],
      electrons: seating.seats.map((seat, i) => ({ ...seat, person: people[i] })),
      extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
      rest: people.slice(seating.seats.length),
    };
  }),
);

const bowl = computed(() => {
  const people = inMiddle.value;
  const low = seatsInRows(BOWL.x, BOWL_ROWS.low, people.length, R);
  const seating = low.extra ? seatsInRows(BOWL.x, BOWL_ROWS.high, people.length, R) : low;
  return {
    electrons: seating.seats.map((seat, i) => ({ ...seat, person: people[i] })),
    extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
    rest: people.slice(seating.seats.length),
  };
});

/** Where the Host's orbit menu can be tapped: each electron, and everyone behind a "+N". */
const seats = computed(() => {
  const clustered = [
    ...atoms.value.map((atom) => ({ group: `side-${atom.side}`, hub: atom.center, ...atom })),
    { group: "middle", hub: { x: BOWL.x, y: BOWL.y + BOWL.radius / 2 }, ...bowl.value },
  ];
  return clustered.flatMap(({ group, hub, electrons, extra, rest }) => {
    const seat = (at: { x: number; y: number }) => ({ group, hub, x: at.x, y: at.y, radius: R });
    const at = electrons.map((e) => ({ ...seat(e), people: [e.person] }));
    return extra ? [...at, { ...seat(extra), people: rest }] : at;
  });
});

const hidden = computed(() => props.middle.step === "choosing" && !props.middle.choicesVisible);
const summary = computed(() => {
  const [a, b] = props.middle.sides;
  if (hidden.value) {
    return `${a}: ${onSide(0).length}. ${b}: ${onSide(1).length}. The middle stays hidden until the reveal.`;
  }
  const from = (side: 0 | 1) => inMiddle.value.filter((p) => p.side === side).length;
  return `${a}: ${onSide(0).length} staying. ${b}: ${onSide(1).length} staying. The middle: ${inMiddle.value.length}, ${from(0)} from ${a} and ${from(1)} from ${b}.`;
});

// Names on tap: one cluster open at a time, yours to begin with.
type Cluster = "0" | "1" | "middle";
const clusters = computed(() => {
  const list: { id: Cluster; title: string; people: MiddleGroundPersonView[] }[] = [
    { id: "0", title: props.middle.sides[0], people: onSide(0) },
    { id: "1", title: props.middle.sides[1], people: onSide(1) },
  ];
  // While choices are hidden the bowl has no one to name, for everyone who can't see them.
  if (!hidden.value)
    list.splice(1, 0, { id: "middle", title: "The middle", people: inMiddle.value });
  return list;
});

const yourCluster = computed<Cluster | null>(() => {
  const you = props.middle.people.find((p) => p.personId === props.youId);
  if (!you || you.side === null) return null;
  return you.inMiddle === true ? "middle" : (String(you.side) as Cluster);
});
const open = ref<Cluster | null>(yourCluster.value);
watch(yourCluster, (cluster) => (open.value = cluster));
watch(hidden, (isHidden) => {
  if (isHidden && open.value === "middle") open.value = yourCluster.value;
});
function onToggle(value: string[]) {
  open.value = (value[0] as Cluster | undefined) ?? null;
}
/** Row marks for the names: a holder bundled into a "+N" electron is ringed there instead. */
const rowMarks = useRowMarks(() => props.marks);

/** Everyone with an electron of their own on the drawing (not bundled into a "+N"). */
const drawn = computed(
  () =>
    new Set(
      [...atoms.value.flatMap((atom) => atom.electrons), ...bowl.value.electrons].map(
        (e) => e.person.personId,
      ),
    ),
);

useDrawsRings(() => drawn.value);

/** The open cluster's people, for PeopleCluster. */
const opened = computed(() => {
  const cluster = clusters.value.find((c) => c.id === open.value);
  if (!cluster) return null;
  return {
    title: cluster.title,
    people: cluster.people.map((person) => ({
      personId: person.personId,
      nickname: person.nickname,
      you: isYou(person.personId),
      pole: person.side === null ? null : FILLS[person.side],
      peek: props.peeking && cluster.id === "middle",
      ticked: showsChosen(person),
      drawn: drawn.value.has(person.personId),
    })),
  };
});

/** Whether to show someone has chosen: only while choosing, and never where. */
const showsChosen = (person: MiddleGroundPersonView) =>
  props.middle.step === "choosing" && person.playing && person.chosen;

function clusterLabel(cluster: { title: string; people: MiddleGroundPersonView[] }): string {
  const names = cluster.people.map((p) => {
    const name = isYou(p.personId) ? "You" : p.nickname;
    return showsChosen(p) ? `${name} (has chosen)` : name;
  });
  const count = `${cluster.people.length} ${cluster.people.length === 1 ? "person" : "people"}`;
  return names.length
    ? `${cluster.title}, ${count}: ${names.join(", ")}`
    : `${cluster.title}, no one`;
}

/** Where each cluster's tap target sits, in the drawing's units. */
const TARGETS: Record<Cluster, { x: number; y: number; width: number; height: number }> = {
  "0": { ...ATOMS[0], width: 2 * (ORBIT + R), height: 2 * (ORBIT + R) },
  "1": { ...ATOMS[1], width: 2 * (ORBIT + R), height: 2 * (ORBIT + R) },
  middle: { x: BOWL.x, y: BOWL.y + BOWL.radius / 2, width: 2 * BOWL.radius, height: BOWL.radius },
};

// The reveal is a moment: a starburst stands out once round the bowl, as choices come out.
const burst = ref(0);
let burstTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.middle.step,
  (step, before) => {
    if (step !== "revealed" || before !== "choosing") return;
    burst.value += 1;
    clearTimeout(burstTimer);
    burstTimer = setTimeout(() => (burst.value = 0), 1800);
  },
);
onUnmounted(() => clearTimeout(burstTimer));
</script>

<template>
  <div class="dr-mg">
    <div ref="diagram" class="dr-atoms dr-atoms--middle" :style="vars">
      <svg :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`" aria-hidden="true">
        <path
          class="dr-atoms__bowl"
          :d="SHAPES.bowl"
          :transform="`translate(${BOWL.x} ${BOWL.y + 12 * BOWL_SCALE}) scale(${BOWL_SCALE})`"
        />
        <g v-if="hidden" class="dr-mg__cover">
          <line
            class="dr-mg__lid"
            :x1="BOWL.x - LID.reach"
            :y1="LID.y"
            :x2="BOWL.x + LID.reach"
            :y2="LID.y"
          />
          <line
            v-for="(line, i) in VEIL"
            :key="i"
            class="dr-mg__veil"
            :x1="line.x1"
            :y1="line.y1"
            :x2="line.x2"
            :y2="line.y2"
          />
        </g>
        <g v-if="burst" :key="burst" class="dr-mg__burst">
          <template v-for="(ray, i) in BURST" :key="i">
            <line :x1="ray.x1" :y1="ray.y1" :x2="ray.x2" :y2="ray.y2" />
            <circle :cx="ray.x2" :cy="ray.y2" r="4" />
          </template>
        </g>
        <g v-for="atom in atoms" :key="atom.side">
          <circle class="dr-atoms__orbit" :cx="atom.center.x" :cy="atom.center.y" :r="ORBIT" />
          <circle
            class="dr-atoms__nucleus"
            :class="`is-${atom.fill}`"
            :cx="atom.center.x"
            :cy="atom.center.y"
            :r="NUCLEUS"
          />
          <AtomElectron
            v-for="e in atom.electrons"
            :key="e.person.personId"
            :x="e.x"
            :y="e.y"
            :name="e.person.nickname"
            :fill="atom.fill"
            :mood="moods[e.person.personId] ?? null"
            :you="isYou(e.person.personId)"
            :away="awayFrom(atom.center, e)"
            v-bind="marks(e.person.personId)"
          />
          <AtomElectron
            v-if="atom.extra"
            :x="atom.extra.x"
            :y="atom.extra.y"
            :name="`+${atom.extra.overflow}`"
            fill="surface"
          />
        </g>
        <AtomElectron
          v-for="e in bowl.electrons"
          :key="e.person.personId"
          :x="e.x"
          :y="e.y"
          :name="e.person.nickname"
          :fill="FILLS[e.person.side ?? 0]"
          :peek="peeking"
          :mood="moods[e.person.personId] ?? null"
          :you="isYou(e.person.personId)"
          :away="awayFrom({ x: BOWL.x, y: BOWL.y - BOWL.radius }, e)"
          v-bind="marks(e.person.personId)"
        />
        <AtomElectron
          v-if="bowl.extra"
          :x="bowl.extra.x"
          :y="bowl.extra.y"
          :name="`+${bowl.extra.overflow}`"
          fill="surface"
        />
      </svg>
      <span
        v-for="side in [0, 1] as const"
        :key="side"
        class="dr-atoms__label"
        aria-hidden="true"
        :title="middle.sides[side]"
        :style="{ left: pct(ATOMS[side].x, VIEW.width), top: pct(18, VIEW.height) }"
        >{{ middle.sides[side] }}</span
      >
      <span
        class="dr-atoms__label dr-atoms__label--caption"
        aria-hidden="true"
        :style="{ left: pct(BOWL.x, VIEW.width), top: pct(VIEW.height - 10, VIEW.height) }"
        >The middle</span
      >
      <!-- The closed bowl's calm centre says why it's closed -->
      <span
        v-if="hidden"
        class="dr-mg__sealed"
        aria-hidden="true"
        :style="{
          left: pct(BOWL.x, VIEW.width),
          top: pct(BOWL.y + 26, VIEW.height),
          maxWidth: pct(2 * BOWL.radius - 40, VIEW.width),
        }"
        >Hidden until the reveal</span
      >

      <ToggleGroup
        class="dr-mg__targets"
        :aria-label="summary"
        :value="open === null ? [] : [open]"
        @value-change="onToggle"
      >
        <Toggle
          v-for="cluster in clusters"
          :key="cluster.id"
          class="dr-mg__target"
          :class="{ 'dr-mg__target--bowl': cluster.id === 'middle' }"
          :value="cluster.id"
          :aria-label="clusterLabel(cluster)"
          :style="{
            left: pct(TARGETS[cluster.id].x, VIEW.width),
            top: pct(TARGETS[cluster.id].y, VIEW.height),
            width: pct(TARGETS[cluster.id].width, VIEW.width),
            height: pct(TARGETS[cluster.id].height, VIEW.height),
          }"
        />
      </ToggleGroup>

      <!-- Only once choices are out, so the menu can't give one away -->
      <StageTargets v-if="middle.step === 'revealed'" :seats="seats" :box="VIEW" :scale="scale" />
    </div>

    <!-- Where the Prompt stands, straight under the drawing: the count, or the reveal's headline -->
    <slot name="status" :revealing="burst > 0" />

    <!-- The open cluster's people, by name: the drawing's list. Once choices are out the drawing
         carries each person, so the list is their names alone -->
    <PeopleCluster
      v-if="opened"
      class="dr-mg__names"
      aria-hidden="true"
      :title="opened.title"
      :people="opened.people"
      :moods="moods"
      :marks="rowMarks"
      :compact="middle.step === 'revealed'"
    />
    <p class="dr-mg__hint">
      {{ hidden ? "Tap a Side to see who's on it" : "Tap a Side or the middle to see who's there"
      }}<span v-if="middle.step === 'choosing'" class="dr-mg__key" aria-hidden="true">
        · <CheckGlyph class="dr-cluster__tick" /> has chosen</span
      >
    </p>
  </div>
</template>
