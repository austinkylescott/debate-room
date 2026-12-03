<script setup lang="ts">
// The shape vocabulary on one page (dev only, at /_shapes): every glyph with its job, the
// fill rule, the Format glyphs at the size a list uses them, and electrons carrying their
// marks at the size the Stage draws them. A reference for the surface tickets that use
// these shapes, and a capture surface (tests/capture, 90-shape-vocabulary).
import { FORMAT_GLYPH, SHAPE_FILLS, shapeFill, type GlyphName } from "../design/shapes";
import { ELECTRON_RADIUS } from "../lib/orbit";
import type { Mood } from "../room/mood";
import AtomElectron from "../components/AtomElectron.vue";
import AtomEmblem from "../components/AtomEmblem.vue";
import ShapeIcon from "../components/ShapeIcon.vue";
import StarburstBadge from "../components/StarburstBadge.vue";

const FORMATS: { glyph: GlyphName; name: string }[] = [
  { glyph: FORMAT_GLYPH.spectrum, name: "Spectrum" },
  { glyph: FORMAT_GLYPH["middle-ground"], name: "Middle Ground" },
  { glyph: FORMAT_GLYPH.surrounded, name: "Surrounded" },
];
const MARKS: { glyph: GlyphName; job: string }[] = [
  { glyph: "surrounded", job: "Ring and dot: the Center and a taken Chair" },
  { glyph: "surrounded-empty", job: "An empty Chair: an open, dashed seat" },
  { glyph: "shell", job: "The dashed outer shell: people waiting" },
  { glyph: "shell-empty", job: "An empty shell: no Room here (Room not found)" },
  { glyph: "outside", job: "One electron outside the shell: removed from the Room" },
  { glyph: "you", job: "The compass star: you" },
  { glyph: "veiled", job: "The veiled amoeba: a Surprise Prompt" },
];
/** Electrons at the Spectrum orbit's size, one mark at a time and then all together. */
const ELECTRONS: {
  label: string;
  name: string;
  fill: "disagree" | "agree" | "surface" | "raised";
  hand?: number;
  you?: boolean;
  mood?: Mood;
}[] = [
  { label: "Plain", name: "Ada Lovelace", fill: "disagree" },
  { label: "Hand up", name: "Grace Hopper", fill: "agree", hand: 2 },
  { label: "You", name: "Kiki", fill: "surface", you: true },
  { label: "A Mood", name: "Linus", fill: "raised", mood: "amused" },
  { label: "All", name: "Margaret Hamilton", fill: "agree", hand: 3, you: true, mood: "love" },
];
const SPACING = 64;
</script>

<template>
  <div class="dr-shapes">
    <section class="card">
      <h1>Shape vocabulary</h1>
      <p class="muted">
        Every shape has one job. Its fill varies across mustard, teal, avocado, pink and sky (pink
        on one shape per screen); orange fills a shape only when it means your move.
      </p>
    </section>

    <section class="card">
      <h2>The atom emblem</h2>
      <p class="muted">
        Ink nucleus, dashed orbits, an electron in each of three fills: no orange, no pink. Small
        beside the wordmark; large as the hero, turning slowly unless motion is reduced.
      </p>
      <div class="dr-shapes__emblems">
        <AtomEmblem size="hero" />
        <AtomEmblem />
      </div>
    </section>

    <section class="card">
      <h2>Format glyphs</h2>
      <ul class="dr-shapes__grid">
        <li v-for="(format, i) in FORMATS" :key="format.glyph" class="dr-shapes__item">
          <ShapeIcon :name="format.glyph" :fill="shapeFill(i + 2)" :size="56" />
          {{ format.name }}
        </li>
      </ul>
      <h3>At 24px, as a list shows them</h3>
      <ul class="dr-shapes__row">
        <li v-for="format in FORMATS" :key="format.glyph">
          <ShapeIcon :name="format.glyph" :size="24" />
          {{ format.name }}
        </li>
      </ul>
    </section>

    <section class="card">
      <h2>Marks</h2>
      <ul class="dr-shapes__grid">
        <li v-for="(mark, i) in MARKS" :key="mark.glyph" class="dr-shapes__item">
          <ShapeIcon :name="mark.glyph" :fill="shapeFill(i)" :size="56" />
          {{ mark.job }}
        </li>
        <li class="dr-shapes__item">
          <StarburstBadge :value="2" label="Round 2" :size="56" />
          The ball-starburst badge: Round numbers and counts
        </li>
      </ul>
      <h3>A Surprise Prompt at 20px and 24px, as the Lineup shows it</h3>
      <ul class="dr-shapes__row">
        <li v-for="size in [20, 24]" :key="size">
          <ShapeIcon name="veiled" :fill="shapeFill(size)" :size="size" />
          Surprise
        </li>
      </ul>
      <h3>On an electron, at the Stage's size</h3>
      <svg
        class="dr-shapes__electrons"
        :viewBox="`0 0 ${SPACING * ELECTRONS.length} 64`"
        :width="SPACING * ELECTRONS.length"
        height="64"
        aria-hidden="true"
      >
        <AtomElectron
          v-for="(e, i) in ELECTRONS"
          :key="e.label"
          :x="SPACING * i + SPACING / 2"
          :y="28"
          :radius="ELECTRON_RADIUS"
          :name="e.name"
          :fill="e.fill"
          :hand="e.hand"
          :you="e.you"
          :mood="e.mood"
        />
      </svg>
      <ul class="dr-shapes__captions">
        <li v-for="e in ELECTRONS" :key="e.label">{{ e.label }}</li>
      </ul>
    </section>

    <section class="card">
      <h2>The fill rule</h2>
      <p class="muted">
        The badge in each fill, with its on- token for the number. The last one means your move.
      </p>
      <div class="dr-shapes__fills">
        <StarburstBadge
          v-for="(fill, i) in SHAPE_FILLS"
          :key="fill"
          :value="i + 1"
          :fill="fill"
          :size="44"
          :label="`${fill}, ${i + 1}`"
        />
        <StarburstBadge value="Go" fill="primary" :size="44" label="Your move" />
      </div>
    </section>
  </div>
</template>

<style>
/* Dev only: these rules ship with this page's chunk, never in the app's stylesheet. */
.dr-shapes {
  display: grid;
  gap: var(--space-4);
}

.dr-shapes h3 {
  margin: var(--space-6) 0 var(--space-3);
  font: 600 13px/18px var(--font-body);
  color: var(--muted);
}

.dr-shapes__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dr-shapes__item {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--muted);
  font: 600 13px/18px var(--font-body);
  text-align: center;
}

.dr-shapes__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dr-shapes__row li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font: 600 16px/24px var(--font-body);
}

.dr-shapes__electrons {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
}

.dr-shapes__captions {
  display: grid;
  grid-template-columns: repeat(5, 64px);
  max-width: 100%;
  margin: var(--space-1) 0 0;
  padding: 0;
  list-style: none;
  color: var(--muted);
  font: 600 12px/16px var(--font-body);
  text-align: center;
}

.dr-shapes__emblems {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-6);
}

.dr-shapes__fills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
