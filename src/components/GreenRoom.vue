<script setup lang="ts">
// The Waiting Room between Rounds as a green room (lib/greenRoom.ts): one atom, with what's
// up next in its calm centre (the Round, its Format's glyph and name, or "No Rounds left"),
// the Host and Participants as electrons on the dashed outer shell (people waiting), and the
// Spectators on a fainter dotted ring outside it. A "+N" stands in for the rest of a crowd;
// your own electron is always drawn, with the you star. The drawing is hidden from screen
// readers, who hear the people from the list under it; the calm centre is real text. No
// Floor ring here: between Rounds the Floor's strip rings its holders (lib/floorRings.ts).
// Styled by styles/components/green-room.css.
import { computed } from "vue";
import { FORMAT_GLYPH, shapeFill } from "../design/shapes";
import { GREEN_ROOM, greenRoom } from "../lib/greenRoom";
import { useDiagram } from "../lib/useDiagram";
import { FORMAT_NAMES, type Format } from "../room/lineup";
import type { WaitingRoomPerson } from "../room/room";
import AtomElectron from "./AtomElectron.vue";
import ShapeIcon from "./ShapeIcon.vue";

const props = defineProps<{
  /** The Host and Participants, in the Waiting Room's order. */
  people: WaitingRoomPerson[];
  spectators: WaitingRoomPerson[];
  youId: string;
  upNext: { number: number; format: Format } | null;
}>();

const { vars } = useDiagram(GREEN_ROOM.view, () => props.youId);
const you = computed(() => {
  const inPeople = props.people.findIndex((p) => p.id === props.youId);
  if (inPeople >= 0) return { list: "people" as const, index: inPeople };
  const inSpectators = props.spectators.findIndex((p) => p.id === props.youId);
  return inSpectators >= 0 ? { list: "spectators" as const, index: inSpectators } : null;
});
const layout = computed(() => greenRoom(props.people.length, props.spectators.length, you.value));
const half = GREEN_ROOM.view / 2;
const viewBox = `${-half} ${-half} ${GREEN_ROOM.view} ${GREEN_ROOM.view}`;
// Neighbours on the shell step through the varying fills, as on Join's atom; pink stays off
// (the one-pink rule), so it's free for whatever else is on the page. Spectators stay
// surface-filled with a dashed outline on their own ring, told apart without colour.
const personFill = (index: number) =>
  shapeFill(index, { pinkOnScreen: true }) as "mustard" | "teal" | "avocado" | "sky";
// The Round's glyph steps through the fills by its number, as its badge does in the Lineup.
const glyphFill = computed(() => shapeFill(props.upNext?.number ?? 0, { pinkOnScreen: true }));
</script>

<template>
  <div ref="diagram" class="dr-green-room" :style="vars">
    <svg class="dr-green-room__drawing" :viewBox="viewBox" aria-hidden="true">
      <circle
        v-if="spectators.length"
        class="dr-green-room__spectator-ring"
        :r="GREEN_ROOM.spectatorRing"
      />
      <circle class="dr-green-room__shell" :r="GREEN_ROOM.shell" />
      <template v-for="(electron, i) in layout.spectators" :key="`s${i}`">
        <AtomElectron
          :x="electron.x"
          :y="electron.y"
          :radius="electron.r"
          :name="
            electron.kind === 'more' ? `+${electron.count}` : spectators[electron.index].nickname
          "
          fill="surface"
          spectator
          :you="electron.kind === 'person' && spectators[electron.index].id === youId"
        />
      </template>
      <template v-for="(electron, i) in layout.people" :key="`p${i}`">
        <AtomElectron
          :x="electron.x"
          :y="electron.y"
          :radius="electron.r"
          :name="electron.kind === 'more' ? `+${electron.count}` : people[electron.index].nickname"
          :fill="electron.kind === 'more' ? 'raised' : personFill(electron.index)"
          :you="electron.kind === 'person' && people[electron.index].id === youId"
        />
      </template>
    </svg>
    <p
      class="dr-green-room__calm"
      :style="{ width: `${(GREEN_ROOM.calm / GREEN_ROOM.view) * 100}%` }"
    >
      <template v-if="upNext">
        <!-- The trailing spaces keep the words apart when read as one line. -->
        <span class="dr-green-room__kicker">Up next </span>
        <ShapeIcon :name="FORMAT_GLYPH[upNext.format]" :fill="glyphFill" :size="36" />
        <strong class="dr-green-room__round">{{ `Round ${upNext.number} ` }}</strong>
        <span class="dr-green-room__format">{{ FORMAT_NAMES[upNext.format] }}</span>
      </template>
      <strong v-else class="dr-green-room__round">No Rounds left</strong>
    </p>
  </div>
</template>
