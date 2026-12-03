<script setup lang="ts">
import { announce } from "@ui-sdk/core";
import { RadioGroup } from "@ui-sdk/vue/radio";
import { computed, nextTick, ref, useId, watch } from "vue";
import BusyButton from "../components/BusyButton.vue";
import ChoiceCheckbox from "../components/ChoiceCheckbox.vue";
import ChoiceRadio from "../components/ChoiceRadio.vue";
import Disclosure from "../components/Disclosure.vue";
import EdgeState from "../components/EdgeState.vue";
import FloorPanel from "../components/FloorPanel.vue";
import { ask } from "../lib/ask";
import InviteCard from "../components/InviteCard.vue";
import LineupEditor from "../components/LineupEditor.vue";
import LineupPreview from "../components/LineupPreview.vue";
import Notice from "../components/Notice.vue";
import MiddleGroundStage from "../components/MiddleGroundStage.vue";
import NicknameField from "../components/NicknameField.vue";
import ParticipantLimitField from "../components/ParticipantLimitField.vue";
import HomeLink from "../components/HomeLink.vue";
import HostPinForm from "../components/HostPinForm.vue";
import RecapEndCard from "../components/RecapEndCard.vue";
import RecapPanel from "../components/RecapPanel.vue";
import RoomConnecting from "../components/RoomConnecting.vue";
import SpectrumStage from "../components/SpectrumStage.vue";
import SurroundedStage from "../components/SurroundedStage.vue";
import WaitingRoomList from "../components/WaitingRoomList.vue";
import { forgetHostSecret } from "../lib/device";
import { provideFloorRings } from "../lib/floorRings";
import { rejectedField } from "../lib/rejectedField";
import { inviteUrl, navigate } from "../lib/route";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { useRoom } from "../lib/useRoom";
import { useRoomToasts } from "../lib/useRoomToasts";
import { FORMAT_NAMES } from "../room/lineup";
import { DEFAULT_PARTICIPANT_LIMIT, type JoinRole } from "../room/room";

const props = defineProps<{ roomId: string }>();
// Each Floor ring drawn once, across the Stage and the Floor (lib/floorRings.ts).
provideFloorRings();
const room = useRoom(props.roomId);
const { view, rejection, status, recap, reconnect } = room;
const send = useRoomToasts(room);

/** The edge state the page is in, if any, before there's a Room to show. */
const edge = computed(() => {
  if (status.value === "missing") return "missing";
  if (status.value === "removed" || view.value?.you.role === "removed") return "removed";
  return null;
});
const EDGE_TITLES = { missing: "Room not found", removed: "Removed from the Room" } as const;
useDocumentTitle(() => {
  if (edge.value) return EDGE_TITLES[edge.value];
  if (status.value === "reconnecting") return "Reconnecting…";
  if (!view.value) return "Connecting…";
  return null;
});

const nickname = ref("");
const hostFormOpen = ref(false);
/** The "I'm the Host" link the PIN form swaps in for: focus goes back to it on Back. */
const hostTrigger = ref<HTMLButtonElement | null>(null);
/** Asked to join, and waiting on the Room to let this device in or refuse it. */
const joining = ref(false);
const limitDraft = ref(DEFAULT_PARTICIPANT_LIMIT);
const hostPlaying = ref(false);

const you = computed(() => view.value?.you);
const personId = computed(() => (you.value && "personId" in you.value ? you.value.personId : ""));
const isFull = (capacity: { joined: number; limit: number } | undefined) =>
  capacity !== undefined && capacity.joined >= capacity.limit;
const participantsFull = computed(() => isFull(view.value?.capacity));
const spectatorsFull = computed(() => isFull(view.value?.spectatorCapacity));
const joinAs = ref<JoinRole>("participant");
/** Whether the Host is the Center of the next Round, and so has to be Playing it. */
const hostIsNextCenter = computed(() => {
  const setup = nextRound.value?.round.setup;
  return setup?.format === "surrounded" && setup.centerId === personId.value;
});
const nextRound = computed(() => {
  const id = view.value?.nextRoundId;
  if (!id) return null;
  const index = view.value?.lineup?.findIndex((r) => r.id === id) ?? -1;
  const round = view.value?.lineup?.[index];
  return round ? { round, number: index + 1 } : null;
});
const joinAsLegend = useId();
const setJoinAs = (role: string | null) => {
  if (role === "participant" || role === "spectator") joinAs.value = role;
};
/** The field a refusal is about, which shows it as its own error. */
const fieldRejected = computed(() => rejectedField(rejection.value?.code));
const fieldError = (field: "nickname" | "limit") =>
  fieldRejected.value === field ? (rejection.value?.message ?? null) : null;
// Visitors see refusals next to the form they just used, the Host sees a refused
// Participant limit on its field, and a refused rename shows on its row; everyone else
// sees them in a card.
const rejectionInline = computed(
  () =>
    (you.value?.role === "visitor" && (hostFormOpen.value || view.value?.phase === "live")) ||
    (you.value?.role === "host" && fieldRejected.value === "limit") ||
    Boolean(view.value?.runsRoom && fieldRejected.value === "nickname"),
);

watch(
  () => view.value?.capacity.limit,
  (limit) => {
    if (limit !== undefined) limitDraft.value = limit;
  },
  { immediate: true },
);

// The Preview turns into Join by itself when the Host opens the Room: say so to screen
// readers too, politely, since the page changed under them.
watch(
  () => view.value?.phase,
  (phase, was) => {
    if (was === "planning" && phase === "live" && you.value?.role === "visitor") {
      announce("The Room is open. Pick a nickname to join.");
    }
  },
);

// A full Participant limit offers Spectator instead.
watch(
  participantsFull,
  (full) => {
    if (full) joinAs.value = "spectator";
  },
  { immediate: true },
);

async function closeHostForm() {
  hostFormOpen.value = false;
  await nextTick();
  hostTrigger.value?.focus();
}

function join() {
  if (joining.value) return;
  joining.value = true;
  send({ type: "join", nickname: nickname.value, as: joinAs.value });
}

// A refusal, a dropped connection or getting in all end the wait.
watch([rejection, status, () => you.value?.role], ([refused, connection, role]) => {
  if (refused || connection !== "open" || role !== "visitor") joining.value = false;
});

/** Someone running the Room is already in it, so a nickname refusal can only be a rename's. */
const renameError = computed(() =>
  view.value?.runsRoom && fieldRejected.value === "nickname"
    ? (rejection.value?.message ?? null)
    : null,
);

function renamePerson(personId: string, newNickname: string) {
  send({ type: "rename-person", personId, nickname: newNickname });
}

function removePerson(personId: string) {
  send({ type: "remove-person", personId });
}

const expiresOn = computed(() =>
  view.value
    ? new Date(view.value.expiresAt).toLocaleDateString(undefined, { dateStyle: "long" })
    : "",
);

async function endRoom() {
  const yes = await ask({
    title: "End the Room for everyone?",
    description: "Nobody can join or play after this. The Recap stays.",
    confirmLabel: "End the Room",
  });
  if (yes) send({ type: "end-room" });
}

/** Nothing has happened in Planning, so cancelling discards the Room and goes home. */
async function cancelRoom() {
  const yes = await ask({
    title: "Cancel this Room?",
    description: "It will be deleted, along with its Lineup.",
    confirmLabel: "Cancel the Room",
    cancelLabel: "Keep it",
  });
  if (!yes) return;
  send({ type: "cancel-room" });
  forgetHostSecret(props.roomId);
  navigate("/");
}

function claimHostWithPin(pin: string) {
  send({ type: "claim-host-pin", pin });
}
</script>

<template>
  <EdgeState v-if="edge === 'missing'" motif="shell-empty" heading="Room not found">
    <p class="dr-edge__lead">Ask whoever sent the link for a fresh one.</p>
    <p class="muted">
      This link is for Room <span class="dr-edge__code">{{ roomId }}</span>, which isn't here. It
      may have a typo, or the Room may have expired: Rooms expire after 7 days without activity.
    </p>
    <div class="dr-edge__foot">
      <p class="muted">
        New to Debate Room? Stage a discussion night with your friends, alongside your own call.
      </p>
      <HomeLink>Create a Room</HomeLink>
    </div>
  </EdgeState>

  <EdgeState
    v-else-if="edge === 'removed'"
    motif="outside"
    heading="You've been removed from this Room"
  >
    <p>The Host took you out of this Room. You can still start your own and invite your friends.</p>
    <p class="dr-edge__actions"><HomeLink>Start your own Room</HomeLink></p>
  </EdgeState>

  <RoomConnecting v-else-if="!view" :status="status" @retry="reconnect" />

  <template v-else>
    <RoomConnecting :status="status" compact @retry="reconnect" />
    <!-- Ended: everyone, whatever their role, sees the Recap. There's no Host PIN form:
         an Ended Room is read-only and the Room refuses a PIN there, even the right one
         (only the Host link still gets the Host back in). -->
    <template v-if="view.phase === 'ended'">
      <template v-if="recap">
        <RecapEndCard
          :room-id="roomId"
          :events="recap"
          :you-id="personId"
          :is-host="view.you.role === 'host'"
          :expires-on="expiresOn"
        />
        <RecapPanel :room-id="roomId" :events="recap" :you-id="personId" />
      </template>
      <section v-else class="card">
        <p><span class="dr-tag">Ended</span></p>
        <h1>This Room has ended</h1>
        <p class="muted">Fetching the Recap…</p>
      </section>
    </template>

    <!-- Host -->
    <template v-else-if="view.you.role === 'host'">
      <section v-if="view.phase === 'planning'" class="card">
        <p><span class="dr-tag">Planning</span></p>
        <h1>Your Room isn't open yet</h1>
        <p>Open it when you're ready for people to join.</p>
        <button class="primary" type="button" @click="send({ type: 'open-room' })">
          Open the Room
        </button>
        <p class="dr-card__foot dr-card__foot--apart">
          <span class="muted">Not running it after all?</span>
          <button type="button" class="link danger" @click="cancelRoom">Cancel the Room</button>
        </p>
      </section>
      <template v-else>
        <SpectrumStage
          v-if="view.stage?.format === 'spectrum'"
          :stage="view.stage"
          is-host
          :person-id="personId"
          :floor="view.floor"
          @send="send"
        />
        <MiddleGroundStage
          v-else-if="view.stage?.format === 'middle-ground'"
          :stage="view.stage"
          is-host
          :person-id="personId"
          :floor="view.floor"
          @send="send"
        />
        <SurroundedStage
          v-else-if="view.stage?.format === 'surrounded'"
          :stage="view.stage"
          is-host
          :person-id="personId"
          :floor="view.floor"
          @send="send"
        />
        <section v-else-if="view.phase === 'live'" class="card">
          <p class="eyebrow">Waiting Room</p>
          <template v-if="nextRound">
            <h1>Up next: Round {{ nextRound.number }}</h1>
            <p>
              {{ FORMAT_NAMES[nextRound.round.setup.format] }} ·
              {{ nextRound.round.prompts.length }}
              {{ nextRound.round.prompts.length === 1 ? "Prompt" : "Prompts" }}
            </p>
            <form class="stack" @submit.prevent="send({ type: 'start-round', hostPlaying })">
              <ChoiceCheckbox v-model:checked="hostPlaying">I'm Playing this Round</ChoiceCheckbox>
              <p v-if="hostIsNextCenter" class="muted small">
                You're this Round's Center, so you need to be Playing it.
              </p>
              <p v-else class="muted small">
                If you're not Playing, you'll see where people are leaning before the reveal.
              </p>
              <button class="primary" type="submit">Start the Round</button>
            </form>
          </template>
          <template v-else>
            <h1>No Rounds left to play</h1>
            <p class="muted">Add a Round to the Lineup to keep going.</p>
          </template>
        </section>
        <FloorPanel
          v-if="view.floor"
          :floor="view.floor"
          :people="view.waitingRoom?.people ?? []"
          :you-id="personId"
          is-host
          :moods="view.stage?.moods"
          @send="send"
        />
        <section class="card">
          <p><span class="dr-tag dr-tag--live">Live</span></p>
          <h2>Invite your friends</h2>
          <InviteCard :url="inviteUrl(roomId)" />
        </section>
      </template>

      <LineupEditor
        v-if="view.lineup"
        :rounds="view.lineup"
        :people="view.waitingRoom?.people ?? []"
        @send="send"
      />

      <section class="card">
        <h2>Room settings</h2>
        <form
          class="inline-form"
          @submit.prevent="send({ type: 'set-participant-limit', limit: limitDraft })"
        >
          <ParticipantLimitField v-model="limitDraft" :error="fieldError('limit')" />
          <button type="submit" :disabled="limitDraft === view.capacity.limit">Save</button>
        </form>
        <p v-if="view.phase === 'live'">
          <button type="button" class="danger" @click="endRoom">End the Room</button>
        </p>
      </section>
    </template>

    <!-- Participant or Spectator: the Stage, while a Round is being played, and the Floor -->
    <template v-else-if="view.you.role === 'participant' || view.you.role === 'spectator'">
      <!-- A Co-Host gets the controls for running Rounds -->
      <SpectrumStage
        v-if="view.stage?.format === 'spectrum'"
        :stage="view.stage"
        :is-host="view.runsRoom"
        :person-id="personId"
        :floor="view.floor"
        :is-spectator="view.you.role === 'spectator'"
        @send="send"
      />
      <MiddleGroundStage
        v-else-if="view.stage?.format === 'middle-ground'"
        :stage="view.stage"
        :is-host="view.runsRoom"
        :person-id="personId"
        :floor="view.floor"
        :is-spectator="view.you.role === 'spectator'"
        @send="send"
      />
      <SurroundedStage
        v-else-if="view.stage?.format === 'surrounded'"
        :stage="view.stage"
        :is-host="view.runsRoom"
        :person-id="personId"
        :floor="view.floor"
        :is-spectator="view.you.role === 'spectator'"
        @send="send"
      />
      <section v-else-if="view.coHost && view.phase === 'live'" class="card">
        <p class="eyebrow">Waiting Room · Co-Host</p>
        <h1 v-if="nextRound">Up next: Round {{ nextRound.number }}</h1>
        <h1 v-else>No Rounds left to play</h1>
        <p v-if="nextRound">
          {{ FORMAT_NAMES[nextRound.round.setup.format] }} · The Host starts the Round.
        </p>
        <ChoiceCheckbox
          :checked="view.coHost.playingNextRound"
          @update:checked="(playing: boolean) => send({ type: 'set-playing', playing })"
        >
          I'm Playing the next Round
        </ChoiceCheckbox>
        <p class="muted small">
          If you're not Playing, you'll see where people are leaning before the reveal.
        </p>
      </section>
      <FloorPanel
        v-if="view.floor"
        :floor="view.floor"
        :people="view.waitingRoom?.people ?? []"
        :you-id="personId"
        :is-host="view.runsRoom"
        :is-spectator="view.you.role === 'spectator'"
        :moods="view.stage?.moods"
        @send="send"
      />
      <LineupEditor
        v-if="view.lineup"
        :rounds="view.lineup"
        :people="view.waitingRoom?.people ?? []"
        @send="send"
      />
      <p v-if="view.coHost">
        <button type="button" class="link" @click="send({ type: 'step-down' })">
          Step down as Co-Host
        </button>
      </p>
    </template>

    <!-- Visitor: not in the Room yet -->
    <section v-else-if="view.you.role === 'visitor'" class="card">
      <template v-if="hostFormOpen">
        <h1>Take back Host control</h1>
        <HostPinForm
          :rejection="rejection"
          :online="status === 'open'"
          @submit="claimHostWithPin"
          @back="closeHostForm"
        />
      </template>
      <template v-else-if="view.phase === 'planning'">
        <LineupPreview :rounds="view.preview ?? []" :host="view.previewHost" />
      </template>
      <template v-else-if="view.phase === 'live'">
        <h1>Join the Room</h1>
        <Notice v-if="participantsFull && spectatorsFull" tone="warning">
          This Room is full right now, for Participants and Spectators.
        </Notice>
        <Notice v-else-if="participantsFull" tone="warning">
          The Participant places are all taken, but you can watch as a Spectator.
        </Notice>
        <form class="stack" @submit.prevent="join">
          <NicknameField v-model="nickname" :error="fieldError('nickname')" />
          <fieldset class="join-as">
            <legend :id="joinAsLegend" class="field__label">Join as</legend>
            <RadioGroup
              :value="joinAs"
              class="choices"
              :aria-labelledby="joinAsLegend"
              @value-change="setJoinAs"
            >
              <ChoiceRadio value="participant" :disabled="participantsFull">
                Participant
                <template #hint>
                  Take part in the Rounds · {{ view.capacity.joined }} of
                  {{ view.capacity.limit }} joined
                </template>
              </ChoiceRadio>
              <ChoiceRadio value="spectator" :disabled="spectatorsFull">
                Spectator
                <template #hint>
                  Watch the Stage · {{ view.spectatorCapacity.joined }} of
                  {{ view.spectatorCapacity.limit }} joined (Spectators have their own limit)
                </template>
              </ChoiceRadio>
            </RadioGroup>
          </fieldset>
          <p v-if="rejection && fieldRejected !== 'nickname'" class="error" role="alert">
            {{ rejection.message }}
          </p>
          <BusyButton class="primary" type="submit" :busy="joining" busy-label="Joining the Room…">
            Join
          </BusyButton>
        </form>
      </template>

      <p v-if="!hostFormOpen" class="dr-card__foot">
        <span class="muted">Created this Room?</span>
        <button ref="hostTrigger" type="button" class="link" @click="hostFormOpen = true">
          I'm the Host
        </button>
      </p>
    </section>

    <Notice
      v-if="rejection && !rejectionInline && view.phase !== 'ended'"
      tone="error"
      role="alert"
    >
      {{ rejection.message }}
    </Notice>

    <!-- Waiting Room, for everyone in the Room -->
    <section v-if="view.waitingRoom && view.phase !== 'ended'" class="card">
      <h2>
        Waiting Room
        <span class="count">{{ view.capacity.joined }} of {{ view.capacity.limit }} joined</span>
      </h2>
      <WaitingRoomList
        :people="view.waitingRoom.people"
        :you-id="personId"
        :can-manage="view.runsRoom"
        :is-host="view.you.role === 'host'"
        can-be-co-hosts
        :rename-error="renameError"
        @rename="renamePerson"
        @remove="removePerson"
        @grant="(id) => send({ type: 'grant-co-host', personIds: [id] })"
        @revoke="(id) => send({ type: 'revoke-co-host', personId: id })"
      />
      <p v-if="view.you.role === 'participant' && !view.stage && !view.coHost" class="muted">
        You're in. The Host will start the first Round soon.
      </p>

      <h3>
        Spectators
        <span class="count">
          {{ view.spectatorCapacity.joined }} of {{ view.spectatorCapacity.limit }}
        </span>
      </h3>
      <WaitingRoomList
        v-if="view.waitingRoom.spectators.length"
        :people="view.waitingRoom.spectators"
        spectators
        :you-id="personId"
        :can-manage="view.runsRoom"
        :is-host="view.you.role === 'host'"
        :rename-error="renameError"
        @rename="renamePerson"
        @remove="removePerson"
      />
      <p v-else class="muted small">No one is watching yet.</p>

      <template v-if="view.you.role === 'spectator'">
        <p class="muted">You're watching as a Spectator.</p>
        <template v-if="!view.stage">
          <button
            v-if="!participantsFull"
            type="button"
            @click="send({ type: 'become-participant' })"
          >
            Switch to Participant
          </button>
          <p v-else class="muted small">
            The Participant places are all taken. You can switch if one frees up.
          </p>
        </template>
        <p v-else class="muted small">You can switch to Participant once this Round is over.</p>
      </template>
    </section>

    <!-- The live Recap, for everyone in the Room -->
    <Disclosure v-if="view.phase === 'live' && recap" label="Recap so far">
      <RecapPanel :room-id="roomId" :events="recap" :you-id="personId" saveable />
    </Disclosure>
  </template>
</template>
