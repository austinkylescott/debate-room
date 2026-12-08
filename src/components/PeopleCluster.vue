<script setup lang="ts">
// One cluster's people by name, under a diagram that opens a cluster on tap (a Spectrum
// orbit too full for its name pills, Middle Ground's Side atoms and bowl): its title and
// count, then each person as a small electron with their whole name (or an ellipsis), their
// Mood and their Floor ring, wrapping. `marks` are row marks (lib/floorRings useRowMarks), so
// a holder the drawing bundled into a "+N" electron is ringed here, and nobody twice.
import type { FloorMarks, Pole } from "../lib/electron";
import type { Mood } from "../room/mood";
import CheckGlyph from "./CheckGlyph.vue";
import Electron from "./Electron.vue";

export interface ClusterPerson {
  personId: string;
  nickname: string;
  /** The viewer: the YOU badge. */
  you?: boolean;
  pole?: Pole | null;
  /** A Host or Co-Host who isn't Playing, seeing a choice before the reveal. */
  peek?: boolean;
  /** Has chosen, before the reveal (never which way). */
  ticked?: boolean;
}

defineProps<{
  title: string;
  people: ClusterPerson[];
  moods: Record<string, Mood>;
  marks: (personId: string) => FloorMarks;
}>();
</script>

<template>
  <div class="dr-cluster">
    <p class="dr-cluster__title">
      {{ title }} <span class="dr-cluster__count">{{ people.length }}</span>
    </p>
    <ul v-if="people.length" class="dr-cluster__people">
      <li
        v-for="person in people"
        :key="person.personId"
        class="dr-cluster__person"
        :class="{ 'is-you': person.you }"
      >
        <Electron
          :name="person.nickname"
          size="sm"
          layout="row"
          :pole="person.pole ?? null"
          :mood="moods[person.personId] ?? null"
          :you="person.you"
          :peek="person.peek"
          v-bind="marks(person.personId)"
        />
        <template v-if="person.ticked">
          <CheckGlyph class="dr-cluster__tick" />
          <span class="sr-only">has chosen</span>
        </template>
      </li>
    </ul>
    <p v-else class="dr-cluster__empty">No one here yet.</p>
  </div>
</template>
