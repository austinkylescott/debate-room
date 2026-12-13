<script setup lang="ts">
// The atom leading a Prompt in the Recap's Prompt by Prompt: how the room split, drawn from
// lib/recapAtom.ts. Spectrum's Starburst (ink spokes, one per notch, with people stacked out
// along the notch they ended nearest), Middle Ground's Sides over the bowl, or Surrounded's
// Center, Chair and shell. People are AtomElectrons: initials, the you star on yours, and a
// dashed ink ring on whoever changed their mind. Still (nothing moves), never the spark (the
// Prompt is over), and one image to a screen reader, named with the split in words.
import { computed } from "vue";
import { SHAPES } from "../design/shapes";
import { ATOM_VIEW, MOVED_RING, type RecapAtom } from "../lib/recapAtom";
import { useDiagram } from "../lib/useDiagram";
import AtomElectron from "./AtomElectron.vue";

const props = defineProps<{ atom: RecapAtom }>();

const { vars } = useDiagram(ATOM_VIEW.width, () => null);

/** SHAPES.bowl is a half-disc of radius 48 hanging from (0, -12). */
const bowl = computed(() => {
  if (props.atom.format !== "middle-ground") return null;
  const { x, y, radius } = props.atom.bowl;
  const scale = radius / 48;
  return `translate(${x} ${y + 12 * scale}) scale(${scale})`;
});
</script>

<template>
  <div ref="diagram" class="dr-recap-atom" :style="vars">
    <div role="img" :aria-label="atom.name">
      <svg :viewBox="`0 0 ${ATOM_VIEW.width} ${ATOM_VIEW.height}`" aria-hidden="true">
        <template v-if="atom.format === 'spectrum'">
          <g v-for="(spoke, i) in atom.spokes" :key="i">
            <line
              class="dr-recap-atom__spoke"
              :x1="spoke.from.x"
              :y1="spoke.from.y"
              :x2="spoke.to.x"
              :y2="spoke.to.y"
            />
            <circle class="dr-recap-atom__ink" :cx="spoke.to.x" :cy="spoke.to.y" r="3.5" />
          </g>
          <circle
            class="dr-recap-atom__ink"
            :cx="atom.nucleus.x"
            :cy="atom.nucleus.y"
            :r="atom.nucleus.radius"
          />
        </template>

        <template v-else-if="atom.format === 'middle-ground'">
          <path class="dr-atoms__bowl" :d="SHAPES.bowl" :transform="bowl ?? undefined" />
          <g v-for="(side, i) in atom.sides" :key="i">
            <ellipse
              class="dr-atoms__orbit"
              :cx="side.x"
              :cy="side.y"
              :rx="side.rx"
              :ry="side.ry"
            />
            <circle
              v-if="side.nucleus"
              class="dr-atoms__nucleus"
              :class="`is-${side.fill}`"
              :cx="side.x"
              :cy="side.y"
              r="10"
            />
          </g>
        </template>

        <template v-else>
          <circle
            class="dr-atoms__orbit dr-atoms__orbit--shell"
            :cx="atom.center.x"
            :cy="atom.center.y"
            :r="atom.shell"
          />
          <circle class="dr-atoms__orbit" :cx="atom.center.x" :cy="atom.center.y" :r="atom.ring" />
          <circle
            v-if="atom.open.center"
            class="dr-atoms__seat"
            :cx="atom.center.x"
            :cy="atom.center.y"
            :r="atom.center.radius"
          />
          <circle
            v-if="atom.open.chair"
            class="dr-atoms__seat"
            :cx="atom.chair.x"
            :cy="atom.chair.y"
            r="12"
          />
        </template>

        <g v-for="e in atom.electrons" :key="e.key">
          <circle
            v-if="e.moved"
            class="dr-recap-atom__moved"
            :cx="e.x"
            :cy="e.y"
            :r="e.radius + MOVED_RING"
          />
          <AtomElectron
            :x="e.x"
            :y="e.y"
            :name="e.name"
            :fill="e.fill"
            :radius="e.radius"
            :you="e.you"
          />
        </g>
      </svg>
    </div>
  </div>
</template>
