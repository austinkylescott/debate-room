<script setup lang="ts">
// Middle Ground in the orbit language (AtomicOrbitLanguage.md, directional): each Side is
// an atom with its people as electrons, and stepping in moves an electron into the shared
// bond between them, the avocado bowl. Electrons keep their Side's colour, so the middle
// shows who crossed over. The drawing is the list: tapping an atom or the bowl names its
// people under it (as the Spectrum's orbits do), and each one is a toggle button whose
// accessible name says who's there. Draws only what this viewer may see: before the reveal
// someone Playing sees everyone on their Side and the bowl under a dashed shell (hard rule
// 4). At the reveal a starburst rises once behind the bowl.
import { Toggle, ToggleGroup } from "@ui-sdk/vue/toggle";
import { computed, onUnmounted, ref, watch } from "vue";
import { SHAPES } from "../design/shapes";
import { awayFrom, bowlRows, seatsInRows, seatsOnOrbit } from "../lib/atoms";
import type { FloorMarks } from "../lib/electron";
import { useDrawsRings } from "../lib/floorRings";
import { useDiagram } from "../lib/useDiagram";
import type { MiddleGroundPersonView, MiddleGroundView } from "../room/middle-ground";
import type { Mood } from "../room/mood";
import AtomElectron from "./AtomElectron.vue";
import CheckGlyph from "./CheckGlyph.vue";
import YouMark from "./YouMark.vue";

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
const BOWL_ROWS = bowlRows(BOWL, R);
/** While choices are hidden, a dashed shell closes over the bowl: its lid's height. */
const LID = 40;
const SHELL = `M${BOWL.x - BOWL.radius - 6},${BOWL.y} A${BOWL.radius + 6},${LID} 0 0 1 ${BOWL.x + BOWL.radius + 6},${BOWL.y} A${BOWL.radius + 6},${BOWL.radius + 6} 0 0 1 ${BOWL.x - BOWL.radius - 6},${BOWL.y}Z`;
/**
 * The reveal's starburst: ball-tipped rays standing out from the bowl all round, clear of
 * the atoms above it and the caption below, as if it lit up.
 */
const BURST = [
  ...[18, 40, 140, 162].map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    const ray = (r: number) => ({
      x: BOWL.x + Math.cos(angle) * r,
      y: BOWL.y + Math.sin(angle) * r,
    });
    const [from, to] = [
      ray(BOWL.radius + 6),
      ray(BOWL.radius + ([40, 140].includes(degrees) ? 28 : 20)),
    ];
    return { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  }),
  ...[-52, -26, 0, 26, 52].map((dx) => ({
    x1: BOWL.x + dx,
    y1: BOWL.y - 6,
    x2: BOWL.x + dx * 1.15,
    y2: BOWL.y - (dx % 52 ? 30 : 22),
  })),
];
const FILLS = ["disagree", "agree"] as const;

const { vars, isYou } = useDiagram(VIEW.width, () => props.youId);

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
    };
  }),
);

const bowl = computed(() => {
  const people = inMiddle.value;
  const seating = seatsInRows(BOWL.x, BOWL_ROWS, people.length, R);
  return {
    electrons: seating.seats.map((seat, i) => ({ ...seat, person: people[i] })),
    extra: seating.extra ? { ...seating.extra, overflow: seating.overflow } : null,
  };
});

useDrawsRings(() =>
  [...atoms.value.flatMap((atom) => atom.electrons), ...bowl.value.electrons].map(
    (e) => e.person.personId,
  ),
);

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
const opened = computed(() => clusters.value.find((c) => c.id === open.value) ?? null);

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

// The reveal is a moment: a starburst rises behind the bowl once, as choices come out.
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

const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;
</script>

<template>
  <div class="dr-mg">
    <div ref="diagram" class="dr-atoms dr-atoms--middle" :style="vars">
      <svg :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`" aria-hidden="true">
        <g v-if="burst" :key="burst" class="dr-mg__burst">
          <template v-for="(ray, i) in BURST" :key="i">
            <line :x1="ray.x1" :y1="ray.y1" :x2="ray.x2" :y2="ray.y2" />
            <circle :cx="ray.x2" :cy="ray.y2" r="4" />
          </template>
        </g>
        <path
          class="dr-atoms__bowl"
          :d="SHAPES.bowl"
          :transform="`translate(${BOWL.x} ${BOWL.y + 12 * BOWL_SCALE}) scale(${BOWL_SCALE})`"
        />
        <path v-if="hidden" class="dr-mg__shell" :d="SHELL" />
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
      <!-- The shell's calm centre says why it's closed, so the drawing never reads as a face -->
      <span
        v-if="hidden"
        class="dr-mg__sealed"
        aria-hidden="true"
        :style="{
          left: pct(BOWL.x, VIEW.width),
          top: pct(BOWL.y - LID / 2, VIEW.height),
          maxWidth: pct(2 * BOWL.radius - 24, VIEW.width),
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
    </div>

    <!-- The open cluster's people, by name: the drawing's list -->
    <div v-if="opened" class="dr-mg__names" aria-hidden="true">
      <p class="dr-mg__names-title">
        {{ opened.title }} <span class="dr-mg__count">{{ opened.people.length }}</span>
      </p>
      <ul v-if="opened.people.length" class="dr-mg__chips">
        <li
          v-for="person in opened.people"
          :key="person.personId"
          class="dr-mg__chip"
          :class="{ 'is-you': isYou(person.personId) }"
          :title="person.nickname"
        >
          <YouMark v-if="isYou(person.personId)" />
          <span class="dr-mg__chip-name">{{ person.nickname }}</span>
          <CheckGlyph v-if="showsChosen(person)" class="dr-mg__chip-check" />
        </li>
      </ul>
      <p v-else class="dr-mg__hint">No one here yet.</p>
    </div>
    <p class="dr-mg__hint">
      {{ hidden ? "Tap a Side to see who's on it" : "Tap a Side or the middle to see who's there"
      }}<span v-if="middle.step === 'choosing'" class="dr-mg__key" aria-hidden="true">
        · <CheckGlyph class="dr-mg__chip-check" /> has chosen</span
      >
    </p>
  </div>
</template>
