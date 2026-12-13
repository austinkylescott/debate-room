<script setup lang="ts">
// PROTOTYPE (#89), throwaway: the night as a molecule, one atom per Prompt joined in running
// order, heading the Recap's Prompt by Prompt. Two layouts to compare:
//   snake:  one chain that wraps as a zigzag down the column (boustrophedon rows), the bond
//           into each new Round marked with that Round's Format glyph.
//   rounds: one row per Round, led by its Format glyph, the atoms chained along it.
// Tapping an atom jumps to that Prompt's section and moves focus there.
import { computed, useTemplateRef } from "vue";
import { FORMAT_GLYPH, shapeFill } from "../../design/shapes";
import { useMeasured } from "../../lib/useMeasured";
import { FORMAT_NAMES } from "../../room/lineup";
import type { RecapSummary } from "../../room/recap";
import { endCard } from "../../room/recap-card";
import ShapeIcon from "../../components/ShapeIcon.vue";
import SplitAtom from "./SplitAtom.vue";
import { splitLabel, splitOf } from "./split";

const props = defineProps<{
  summary: RecapSummary;
  variant: "A" | "B" | "C";
  layout: "snake" | "rounds";
  youId?: string;
}>();

const box = useTemplateRef<HTMLElement>("box");
const { width } = useMeasured(box, { width: 326, height: 0 });

const standout = computed(() => endCard(props.summary).standout);

const atoms = computed(() =>
  props.summary.rounds.flatMap((round, r) =>
    round.prompts.map((prompt, p) => {
      const split = splitOf(props.summary, round, prompt);
      return {
        key: prompt.promptId,
        round: r,
        first: p === 0,
        format: round.format,
        split,
        label: splitLabel(prompt.text, split),
        sparkle:
          standout.value?.roundId === round.roundId &&
          standout.value.promptNumber === prompt.promptNumber,
      };
    }),
  ),
);

const caption = computed(() => {
  const r = props.summary.rounds.length;
  const p = atoms.value.length;
  return `${r} ${r === 1 ? "Round" : "Rounds"} · ${p} ${p === 1 ? "Prompt" : "Prompts"}`;
});

const one = computed(() => atoms.value.length === 1);
const S = computed(() => (one.value ? 168 : width.value < 420 ? 84 : 96));
const GAP = 30;
const ROW_GAP = 34;
const perRow = computed(() =>
  Math.max(1, Math.min(5, Math.floor((width.value + GAP) / (S.value + GAP)))),
);

const snake = computed(() => {
  const k = perRow.value;
  const s = S.value;
  const used = Math.min(k, atoms.value.length) * (s + GAP) - GAP;
  const left = Math.max(0, (width.value - used) / 2);
  const placed = atoms.value.map((atom, i) => {
    const row = Math.floor(i / k);
    let col = i % k;
    if (row % 2 === 1) col = k - 1 - col;
    const lift = col % 2 === 1 ? s * 0.26 : 0;
    return { ...atom, x: left + col * (s + GAP), y: row * (s + ROW_GAP) + lift };
  });
  const rows = Math.ceil(atoms.value.length / k);
  const height = rows * s + (rows - 1) * ROW_GAP + (atoms.value.length > 1 ? s * 0.26 : 0);
  const bonds = placed.slice(1).map((b, i) => {
    const a = placed[i]!;
    return {
      key: b.key,
      x1: a.x + s / 2,
      y1: a.y + s / 2,
      x2: b.x + s / 2,
      y2: b.y + s / 2,
      glyph: b.first ? b : null,
    };
  });
  return { placed, bonds, height };
});

const rounds = computed(() =>
  props.summary.rounds.map((round, r) => ({
    key: round.roundId,
    r,
    format: round.format,
    atoms: atoms.value.filter((a) => a.round === r),
  })),
);

function jump(key: string) {
  const heading = document.getElementById(`proto-prompt-${key}`);
  if (!heading) return;
  heading.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });
  heading.focus({ preventScroll: true });
}
</script>

<template>
  <figure ref="box" class="proto-mol" :class="`proto-mol--${layout}`">
    <figcaption class="proto-mol__caption">{{ caption }}</figcaption>

    <div
      v-if="layout === 'snake'"
      class="proto-mol__snake"
      :style="{ height: `${snake.height}px` }"
    >
      <svg class="proto-mol__bonds" :width="width" :height="snake.height" aria-hidden="true">
        <line
          v-for="b in snake.bonds"
          :key="b.key"
          :x1="b.x1"
          :y1="b.y1"
          :x2="b.x2"
          :y2="b.y2"
          :class="{ 'is-round': b.glyph }"
        />
      </svg>
      <template v-for="b in snake.bonds" :key="`g-${b.key}`">
        <span
          v-if="b.glyph"
          class="proto-mol__bond-glyph"
          :style="{ left: `${(b.x1 + b.x2) / 2 - 16}px`, top: `${(b.y1 + b.y2) / 2 - 16}px` }"
        >
          <ShapeIcon
            :name="FORMAT_GLYPH[b.glyph.format]"
            :fill="shapeFill(b.glyph.round, { pinkOnScreen: true })"
            :size="32"
            :label="`Round ${b.glyph.round + 1}: ${FORMAT_NAMES[b.glyph.format]}`"
          />
        </span>
      </template>
      <button
        v-for="a in snake.placed"
        :key="a.key"
        type="button"
        class="proto-mol__atom"
        :style="{ left: `${a.x}px`, top: `${a.y}px`, width: `${S}px`, height: `${S}px` }"
        :aria-label="a.label"
        @click="jump(a.key)"
      >
        <SplitAtom
          :split="a.split"
          :variant="variant"
          :size="S"
          :sparkle="a.sparkle"
          :you-id="youId"
        />
      </button>
    </div>

    <ol v-else class="proto-mol__rounds">
      <li v-for="round in rounds" :key="round.key" class="proto-mol__round">
        <ShapeIcon
          class="proto-mol__round-glyph"
          :name="FORMAT_GLYPH[round.format]"
          :fill="shapeFill(round.r, { pinkOnScreen: true })"
          :size="36"
          :label="`Round ${round.r + 1}: ${FORMAT_NAMES[round.format]}`"
        />
        <ul class="proto-mol__chain">
          <li v-for="a in round.atoms" :key="a.key">
            <button
              type="button"
              class="proto-mol__atom proto-mol__atom--flow"
              :style="{ width: `${S}px`, height: `${S}px` }"
              :aria-label="a.label"
              @click="jump(a.key)"
            >
              <SplitAtom
                :split="a.split"
                :variant="variant"
                :size="S"
                :sparkle="a.sparkle"
                :you-id="youId"
              />
            </button>
          </li>
        </ul>
      </li>
    </ol>
  </figure>
</template>

<style scoped>
.proto-mol {
  margin: 0 0 var(--space-6, 24px);
}
.proto-mol__caption {
  font-family: var(--font-display);
  font-size: 20px;
  line-height: 24px;
  margin-bottom: 16px;
  text-wrap: balance;
}
.proto-mol__snake {
  position: relative;
}
.proto-mol__bonds {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.proto-mol__bonds line {
  stroke: var(--ink);
  stroke-width: 2px;
}
.proto-mol__bonds line.is-round {
  stroke-dasharray: 2 5;
  stroke-linecap: round;
}
.proto-mol__bond-glyph {
  position: absolute;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  background: var(--surface);
  border-radius: 50%;
}
.proto-mol__atom {
  position: absolute;
  padding: 0;
  border: 0;
  background: var(--surface);
  border-radius: 50%;
  cursor: pointer;
}
.proto-mol__atom--flow {
  position: static;
}
.proto-mol__atom:hover {
  outline: 2px dashed var(--ink);
  outline-offset: 2px;
}
.proto-mol__atom:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}
.proto-mol__rounds {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 16px;
}
.proto-mol__round {
  display: grid;
  grid-template-columns: 36px 1fr;
  gap: 12px;
  align-items: start;
}
.proto-mol__round-glyph {
  margin-top: 30px;
}
.proto-mol__chain {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
}
.proto-mol__chain > li {
  position: relative;
}
.proto-mol__chain > li + li::before {
  content: "";
  position: absolute;
  left: -22px;
  top: 50%;
  width: 22px;
  border-top: 2px solid var(--ink);
}
</style>
