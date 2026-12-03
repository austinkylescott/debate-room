<script setup lang="ts">
// Saving the Recap: in words people read (a plain-text file, lib/recapText.ts) first, and the
// full record as JSON as the quiet second option. Neither is the spark: saving isn't anyone's
// move, and the Ended screen's one primary is the next step.
import { saveFile } from "../lib/saveFile";
import { recapText } from "../lib/recapText";
import type { RecapSummary } from "../room/recap";
import type { RecapEvent } from "../room/room";

const props = defineProps<{
  roomId: string;
  events: RecapEvent[];
  summary: RecapSummary;
  /** The date the Room ended, written out, or null while it's Live. */
  endedOn: string | null;
}>();

const fileName = (ext: string) => `debate-room-${props.roomId}-recap.${ext}`;

function saveText() {
  saveFile(fileName("txt"), recapText(props.summary, props.endedOn), "text/plain;charset=utf-8");
}

function saveJson() {
  const file = {
    roomId: props.roomId,
    downloadedAt: new Date().toISOString(),
    summary: props.summary,
    events: props.events,
  };
  saveFile(fileName("json"), JSON.stringify(file, null, 2), "application/json");
}
</script>

<template>
  <div class="dr-recap-save">
    <button type="button" @click="saveText">Save the Recap</button>
    <button type="button" class="link" @click="saveJson">Save as JSON</button>
  </div>
</template>
