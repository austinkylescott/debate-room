<script setup lang="ts">
// The shape vocabulary on one page (dev only, at /_shapes): every glyph with its job, the
// fill rule, and an electron carrying its marks. A reference for the surface tickets that
// use these shapes, and a capture surface (tests/capture, 90-shape-vocabulary).
import { FORMAT_GLYPH, SHAPE_FILLS, shapeFill, type GlyphName } from "../design/shapes";
import AtomElectron from "../components/AtomElectron.vue";
import ShapeIcon from "../components/ShapeIcon.vue";
import StarburstBadge from "../components/StarburstBadge.vue";

const FORMATS: { glyph: GlyphName; name: string }[] = [
  { glyph: FORMAT_GLYPH.spectrum, name: "Spectrum" },
  { glyph: FORMAT_GLYPH["middle-ground"], name: "Middle Ground" },
  { glyph: FORMAT_GLYPH.surrounded, name: "Surrounded" },
];
const MARKS: { glyph: GlyphName; job: string }[] = [
  { glyph: "surrounded", job: "Ring and dot: the Center and a taken Chair" },
  { glyph: "surrounded-empty", job: "An empty Chair: a dashed dot" },
  { glyph: "shell", job: "The dashed outer shell: people waiting" },
  { glyph: "you", job: "The compass star: you" },
];
</script>

<template>
  <div class="dr-shapes">
    <section class="card">
      <h1>Shape vocabulary</h1>
      <p class="muted">
        Every shape has one job. Its fill varies across mustard, teal, avocado, pink and sky; orange
        fills a shape only when it means your move.
      </p>
    </section>

    <section class="card">
      <h2>Format glyphs</h2>
      <ul class="dr-shapes__grid">
        <li v-for="(format, i) in FORMATS" :key="format.glyph" class="dr-shapes__item">
          <ShapeIcon :name="format.glyph" :fill="shapeFill(i + 2)" :size="56" />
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
        <li class="dr-shapes__item">
          <svg viewBox="-28 -28 56 56" width="56" height="56" aria-hidden="true">
            <AtomElectron
              :x="0"
              :y="0"
              name="Ada Lovelace"
              fill="agree"
              mood="amused"
              :hand="2"
              you
            />
          </svg>
          Your electron: hand up, a Mood, the compass star
        </li>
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
          :label="`${fill}, ${i + 1}`"
        />
        <StarburstBadge value="Go" fill="primary" label="Your move" />
      </div>
    </section>
  </div>
</template>
