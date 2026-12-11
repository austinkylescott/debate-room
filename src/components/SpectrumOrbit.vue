<script setup lang="ts">
// The Spectrum as an orbit (AtomicStage.md): five notches on an arc around a turning
// atom, and each notch's people as electrons on a small orbit. It's the same picture
// before and after the reveal. Before it, someone who may not see positions gets the
// skeleton (`hidden`): the arc, its notches and their labels with no counts, and only
// their own electron; a Host or Co-Host who isn't Playing sees everyone dimmed (`peek`).
// Your orbit is open, with name pills; tapping another orbit opens it instead.
// Geometry lives in lib/orbit.ts. The drawing is hidden from screen readers: each
// orbit is a toggle button that names its notch, its count and its people, and
// the group of them is named with every count. Your position control sits right
// under the drawing, in the `control` slot.
import { Toggle, ToggleGroup } from "@ui-sdk/vue/toggle";
import { computed, ref, watch } from "vue";
import { compassPoints } from "../design/shapes";
import type { FloorMarks } from "../lib/electron";
import {
  ELECTRON_RADIUS,
  electronReach,
  labelPoints,
  ringPath,
  layoutOrbit,
  NUCLEUS,
  notchPoint,
  orbitLabel,
  orbitSummary,
  pillName,
  PILL_MAX_WIDTH,
  placePills,
  BOX,
  CENTER,
  ARC_RADIUS,
  markAway,
} from "../lib/orbit";
import { useDrawsRings, useRowMarks } from "../lib/floorRings";
import { useDiagram } from "../lib/useDiagram";
import type { Mood } from "../room/mood";
import { nearestNotch, SPECTRUM_NOTCHES } from "../room/spectrum";
import PeopleCluster from "./PeopleCluster.vue";
import AtomElectron from "./AtomElectron.vue";
import StageTargets from "./StageTargets.vue";

const props = defineProps<{
  people: { personId: string; nickname: string; position: number }[];
  /** You, when you're Playing: your electron follows `yourPosition`, your slider. */
  youId: string | null;
  yourPosition: number | null;
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
  /** The notch value your own move just crossed: its starburst flashes. */
  crossedNotch: number | null;
  /**
   * Before the reveal, for anyone who may not see positions: `people` holds no one else,
   * and the drawing shows no counts and offers no orbits to open.
   */
  hidden?: boolean;
  /** Before the reveal, for a Host or Co-Host who isn't Playing: everyone, dimmed. */
  peek?: boolean;
  /** After the reveal: your own notch's star steps down from the spark to ink, like your slider's thumb. */
  revealed?: boolean;
  /**
   * Who has the Floor, so the orbit leaves room for their spark rings. Never read `marks` for
   * this inside the orbit's layout: `useDrawsRings` below reports the people this orbit draws
   * (`drawers.set`), which makes `led` (a fresh Set each time) and so `marks` change, which
   * re-lays the orbit out, which reports again: "Maximum recursive updates exceeded".
   * The Stage passes the holders from the Floor itself instead (lib/floorRings.ts).
   */
  holders?: readonly string[];
  /** The people the Host might call on, ringed in ink on their electrons. */
  called?: readonly string[];
}>();

const ARC = `M${CENTER.x - ARC_RADIUS},${CENTER.y} A${ARC_RADIUS},${ARC_RADIUS} 0 0 1 ${CENTER.x + ARC_RADIUS},${CENTER.y}`;
const STAR = compassPoints();
const ATOM_ORBITS = [0, 60, 120];
/** A notch's ball starburst, 16px across. */
const BURST = Array.from({ length: 8 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 8;
  const length = i % 2 ? 5.8 : 8;
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
});
/** The widest an orbit's button gets, in the drawing's units, so neighbours never overlap. */
const BUTTON_MAX = 96;

// Text sized apart from the drawing, so it never renders below 12px (design/diagramText.ts).
const { vars, unit, scale } = useDiagram(BOX.width, () => props.youId);

const yourNotch = computed(() =>
  props.youId !== null && props.yourPosition !== null ? nearestNotch(props.yourPosition) : null,
);

const groups = computed(() =>
  SPECTRUM_NOTCHES.map((_, i) =>
    props.people
      .map((person) => ({
        ...person,
        you: person.personId === props.youId,
        notch: nearestNotch(
          person.personId === props.youId && props.yourPosition !== null
            ? props.yourPosition
            : person.position,
        ),
      }))
      .filter((person) => person.notch === i),
  ),
);

const open = ref<number | null>(yourNotch.value);
watch(yourNotch, (notch) => (open.value = notch));

function onToggle(value: string[]) {
  open.value = value.length ? Number(value[0]) : null;
}

/** How far each person's drawing reaches: their ink ring when called on, their spark ring with the Floor. */
function reaches(people: { personId: string }[]): number[] {
  return people.map((person) =>
    electronReach(
      props.called?.includes(person.personId) ?? false,
      props.holders?.includes(person.personId) ?? false,
    ),
  );
}

const layouts = computed(() =>
  groups.value.map((people, i) => layoutOrbit(i, people.length, open.value === i, reaches(people))),
);
/** Each notch's label, clear of every orbit; the hairline atom gives way to a crowd's. */
const labels = computed(() => labelPoints(layouts.value, unit.value));

const orbits = computed(() =>
  groups.value.map((people, i) => {
    const isOpen = open.value === i;
    const layout = layouts.value[i];
    const label = labels.value.places[i];
    const names = people.map((p) => pillName(p.nickname, p.you));
    const pills = isOpen && people.length ? placePills(layout, names) : null;
    const reach = Math.min((layout.rings.at(-1)! + layout.reach) * 2, BUTTON_MAX);
    // Closed orbits bob along their own tangent, each electron a little out of step.
    const electrons = layout.seats.map((seat, j) => ({
      ...seat,
      person: people[j],
      bob: {
        "--bx": `${(Math.cos(seat.angle + Math.PI / 2) * 3).toFixed(2)}px`,
        "--by": `${(Math.sin(seat.angle + Math.PI / 2) * 3).toFixed(2)}px`,
        "--bd": `${(6 + j * 1.3).toFixed(1)}s`,
        "--bdelay": `${-j}s`,
      },
    }));
    return {
      index: i,
      label: SPECTRUM_NOTCHES[i].label,
      words: SPECTRUM_NOTCHES[i].label.split(" "),
      count: people.length,
      people,
      isOpen,
      isYours: yourNotch.value === i,
      crossed: props.crossedNotch === SPECTRUM_NOTCHES[i].value,
      layout,
      electrons,
      extra: layout.extra,
      pills: pills?.map((pill, j) => ({ ...pill, text: names[j], person: people[j] })) ?? null,
      fallback: isOpen && people.length > 0 && pills === null,
      point: notchPoint(i),
      labelAt: label,
      // Before the reveal the labels carry no counts: a "1" by your own notch reads like a tally.
      countLine: props.hidden ? null : label.stacked ? "own" : "after",
      ringPaths: layout.rings.map((_, r) => ringPath(layout, r)),
      reach,
      buttonLabel: orbitLabel(
        i,
        people.map((p) => (p.you ? "You" : p.nickname)),
      ),
    };
  }),
);

const summary = computed(() =>
  orbitSummary(
    groups.value.map((g) => g.length),
    yourNotch.value,
  ),
);
const listed = computed(() => orbits.value.find((orbit) => orbit.fallback) ?? null);

/** Where the Host's orbit menu can be tapped: each electron, and everyone behind a "+N". */
const seats = computed(() =>
  orbits.value.flatMap((orbit) => {
    const group = `notch-${orbit.index}`;
    const at = orbit.electrons.map((e) => ({
      group,
      x: e.x,
      y: e.y,
      radius: ELECTRON_RADIUS,
      people: [e.person],
    }));
    if (!orbit.extra) return at;
    const rest = orbit.people.slice(orbit.electrons.length);
    return [...at, { group, ...orbit.extra, radius: ELECTRON_RADIUS, people: rest }];
  }),
);

// The orbits ring the people they seat; a holder bundled into a "+N" keeps the ring in the list.
useDrawsRings(() => orbits.value.flatMap((orbit) => orbit.electrons.map((e) => e.person.personId)));
const rowMarks = useRowMarks(() => props.marks);

const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;
const poleFill = (notch: number) => (notch < 2 ? "disagree" : notch > 2 ? "agree" : "surface");
</script>

<template>
  <div class="dr-orbit" :style="{ '--pill-max': pct(PILL_MAX_WIDTH, BOX.width) }">
    <div
      ref="diagram"
      class="dr-orbit__stage"
      :style="{ ...vars, aspectRatio: `${BOX.width} / ${BOX.height}` }"
    >
      <svg
        class="dr-orbit__drawing"
        :viewBox="`${BOX.x} 0 ${BOX.width} ${BOX.height}`"
        aria-hidden="true"
      >
        <path class="dr-orbit__arc" :d="ARC" />
        <g
          v-if="labels.nucleus"
          class="dr-orbit__nucleus"
          :style="{ transformOrigin: `${NUCLEUS.x}px ${NUCLEUS.y}px` }"
        >
          <ellipse
            v-for="angle in ATOM_ORBITS"
            :key="angle"
            :cx="NUCLEUS.x"
            :cy="NUCLEUS.y"
            :rx="NUCLEUS.size / 2"
            :ry="NUCLEUS.size * 0.18"
            :transform="`rotate(${angle} ${NUCLEUS.x} ${NUCLEUS.y})`"
          />
          <circle :cx="NUCLEUS.x" :cy="NUCLEUS.y" :r="NUCLEUS.size / 14" />
        </g>

        <g
          v-for="orbit in orbits"
          :key="orbit.index"
          class="dr-orbit__notch"
          :class="{
            'is-open': orbit.isOpen,
            'is-yours': orbit.isYours,
            'is-crossed': orbit.crossed,
          }"
        >
          <path
            v-for="(d, r) in orbit.ringPaths"
            :key="r"
            class="dr-orbit__ring"
            :class="{ 'is-filled': orbit.isOpen && r === 0 }"
            :d="d"
          />
          <polygon
            v-if="orbit.isYours"
            class="dr-orbit__star"
            :class="{ 'is-revealed': revealed }"
            :points="STAR"
            :transform="`translate(${orbit.point.x} ${orbit.point.y}) scale(0.34)`"
          />
          <g
            v-else
            class="dr-orbit__burst"
            :transform="`translate(${orbit.point.x} ${orbit.point.y})`"
          >
            <template v-for="(spoke, s) in BURST" :key="s">
              <line x1="0" y1="0" :x2="spoke.x" :y2="spoke.y" />
              <circle :cx="spoke.x" :cy="spoke.y" r="1.8" />
            </template>
            <circle r="2" />
          </g>

          <g
            v-for="electron in orbit.electrons"
            :key="electron.person.personId"
            :transform="`translate(${electron.x.toFixed(2)} ${electron.y.toFixed(2)})`"
          >
            <g
              class="dr-orbit__electron"
              :class="{ 'is-bobbing': !orbit.isOpen }"
              :style="electron.bob"
            >
              <AtomElectron
                :x="0"
                :y="0"
                :radius="ELECTRON_RADIUS"
                :name="electron.person.nickname"
                :fill="poleFill(orbit.index)"
                :mood="moods[electron.person.personId] ?? null"
                :you="electron.person.you"
                :peek="peek"
                :called="called?.includes(electron.person.personId)"
                :away="markAway(orbit.layout, electron)"
                v-bind="marks(electron.person.personId)"
              />
            </g>
          </g>
          <AtomElectron
            v-if="orbit.extra"
            :x="orbit.extra.x"
            :y="orbit.extra.y"
            :radius="ELECTRON_RADIUS"
            :name="`+${orbit.layout.overflow}`"
            fill="surface"
          />

          <text
            class="dr-orbit__label"
            :x="orbit.labelAt.x.toFixed(1)"
            :y="orbit.labelAt.y.toFixed(1)"
          >
            <tspan
              v-for="(word, w) in orbit.words"
              :key="w"
              :x="orbit.labelAt.x.toFixed(1)"
              :dy="w ? '1.15em' : 0"
            >
              {{ word
              }}<tspan
                v-if="w === orbit.words.length - 1 && orbit.countLine === 'after'"
                class="dr-orbit__count"
                dx="4"
                >{{ orbit.count }}</tspan
              >
            </tspan>
            <tspan
              v-if="orbit.countLine === 'own'"
              class="dr-orbit__count"
              :x="orbit.labelAt.x.toFixed(1)"
              dy="1.15em"
              >{{ orbit.count }}</tspan
            >
          </text>
        </g>
      </svg>

      <template v-for="orbit in orbits" :key="orbit.index">
        <span
          v-for="pill in orbit.pills ?? []"
          :key="pill.person.personId"
          class="dr-orbit__pill"
          aria-hidden="true"
          :title="pill.person.nickname"
          :style="{
            left: pct(pill.x - BOX.x, BOX.width),
            top: pct(pill.y, BOX.height),
          }"
        >
          {{ pill.text }}
        </span>
      </template>

      <ToggleGroup
        v-if="!hidden"
        class="dr-orbit__buttons"
        :aria-label="summary"
        :value="open === null ? [] : [String(open)]"
        @value-change="onToggle"
      >
        <Toggle
          v-for="orbit in orbits"
          :key="orbit.index"
          class="dr-orbit__button"
          :value="String(orbit.index)"
          :aria-label="orbit.buttonLabel"
          :style="{
            left: pct(orbit.point.x - BOX.x, BOX.width),
            top: pct(orbit.point.y, BOX.height),
            width: pct(orbit.reach, BOX.width),
          }"
        />
      </ToggleGroup>

      <!-- Only once positions are out, so the menu can't give one away -->
      <StageTargets v-if="revealed" :seats="seats" :box="BOX" :scale="scale" />
    </div>

    <!-- Your position, right under the orbit it moves you on -->
    <slot name="control" />

    <p v-if="hidden && !$slots.control" class="dr-orbit__hint">
      Everyone's place on the orbit shows at the reveal
    </p>
    <p v-else-if="!hidden" class="dr-orbit__hint">
      Tap any orbit to see who's in it<template v-if="yourNotch !== null">
        · yours is open</template
      >
    </p>

    <!-- An open orbit too full for name pills lists its people instead -->
    <PeopleCluster
      v-if="listed"
      class="dr-orbit__list"
      :title="listed.label"
      :people="
        listed.people.map((person) => ({
          ...person,
          peek,
          pole: listed!.index < 2 ? 'disagree' : listed!.index > 2 ? 'agree' : null,
        }))
      "
      :moods="moods"
      :marks="rowMarks"
    />
  </div>
</template>
