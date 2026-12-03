<script setup lang="ts">
// Join's one big shape (lib/joinAtom.ts): the Room as the nucleus, holding the welcome in
// its calm centre; the Host and the Participants who have joined as electrons on its orbit,
// anonymous apart from the Host, so the door shows counts only; and your place on the
// dashed outer shell (people waiting), upper right where the Preview's poster kept its live
// electron. Your place is an open seat whose dashes turn slowly while you wait (still under
// reduced motion), and it becomes your electron, initials and you star, as you type a
// nickname. While the Room is full it stays an open seat with no you star: there's no
// place for you yet. The drawing is hidden from screen
// readers: the page says the same in words. Styled by styles/components/join.css.
import { computed } from "vue";
import { electronMarks, SHAPES, shapeFill } from "../design/shapes";
import { JOIN_ATOM, joinAtom } from "../lib/joinAtom";
import { initials } from "../lib/electron";
import { useDiagram } from "../lib/useDiagram";
import AtomElectron from "./AtomElectron.vue";
import ShapeGlyph from "./ShapeGlyph.vue";

const props = defineProps<{
  /** The Host's nickname. */
  host: string;
  /** How many Participants have joined. */
  joined: number;
  /** The nickname being typed, previewed as your electron. Empty leaves an open seat. */
  nickname: string;
  /** Whether there's a place for you: the open seat carries the you star only then. */
  open: boolean;
}>();

const { vars, unit } = useDiagram(JOIN_ATOM.view, () => null);
const atom = computed(() => joinAtom(props.joined));
const seatStar = computed(() => electronMarks(atom.value.you.r, unit.value, { you: true }).you);
const yours = computed(() => (initials(props.nickname) ? props.nickname.trim() : ""));
const half = JOIN_ATOM.view / 2;
const viewBox = `${-half} ${-half} ${JOIN_ATOM.view} ${JOIN_ATOM.view}`;

// Pink stays off the page (the one-pink rule), and neighbours step through the other four.
const fill = (index: number) => shapeFill(index, { pinkOnScreen: true });
const SPARKLE = SHAPES.sparkle;
</script>

<template>
  <div ref="diagram" class="dr-join-atom" :style="vars">
    <svg class="dr-join-atom__drawing" :viewBox="viewBox" aria-hidden="true">
      <!-- Back-layer accents in the corners, clear of the shell. -->
      <g class="dr-join-atom__accents">
        <path :d="SPARKLE" transform="translate(-140 -136) scale(0.18)" class="is-sparkle" />
        <circle cx="-150" cy="-108" r="3" />
        <circle cx="-118" cy="146" r="3.5" />
        <circle cx="-136" cy="132" r="2" />
        <path :d="SPARKLE" transform="translate(140 138) scale(0.13)" class="is-sparkle" />
      </g>
      <circle class="dr-join-atom__shell" :r="JOIN_ATOM.shell" />
      <circle class="dr-join-atom__orbit" :r="JOIN_ATOM.orbit" />
      <template
        v-for="electron in atom.electrons"
        :key="`${electron.kind}-${'index' in electron ? electron.index : 0}`"
      >
        <AtomElectron
          v-if="electron.kind === 'host'"
          :x="electron.x"
          :y="electron.y"
          :name="host"
          fill="raised"
          :radius="electron.r"
        />
        <AtomElectron
          v-else-if="electron.kind === 'more'"
          :x="electron.x"
          :y="electron.y"
          :name="`+${electron.count}`"
          fill="raised"
          :radius="electron.r"
        />
        <circle
          v-else
          class="dr-join-atom__electron"
          :class="`is-${fill(electron.index)}`"
          :cx="electron.x.toFixed(2)"
          :cy="electron.y.toFixed(2)"
          :r="electron.r"
        />
      </template>
      <AtomElectron
        v-if="yours"
        :x="atom.you.x"
        :y="atom.you.y"
        :name="yours"
        fill="surface"
        :radius="atom.you.r"
        you
      />
      <g v-else :transform="`translate(${atom.you.x.toFixed(2)} ${atom.you.y.toFixed(2)})`">
        <circle class="dr-join-atom__seat" :r="atom.you.r" />
        <ShapeGlyph v-if="open" name="you" :x="seatStar.x" :y="seatStar.y" :size="seatStar.r * 2" />
      </g>
    </svg>
    <div class="dr-join-atom__calm">
      <slot />
    </div>
  </div>
</template>
