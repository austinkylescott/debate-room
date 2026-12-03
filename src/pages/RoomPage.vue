<script setup lang="ts">
import { announce } from "@ui-sdk/core";
import { RadioGroup } from "@ui-sdk/vue/radio";
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from "vue";
import BusyButton from "../components/BusyButton.vue";
import ChoiceCheckbox from "../components/ChoiceCheckbox.vue";
import ChoiceRadio from "../components/ChoiceRadio.vue";
import Disclosure from "../components/Disclosure.vue";
import EdgeState from "../components/EdgeState.vue";
import FloorPanel from "../components/FloorPanel.vue";
import FrontDoor from "../components/FrontDoor.vue";
import SpeakingTimerField from "../components/SpeakingTimerField.vue";
import { ask } from "../lib/ask";
import InviteCard from "../components/InviteCard.vue";
import LineupEditor from "../components/LineupEditor.vue";
import LineupPreview from "../components/LineupPreview.vue";
import Notice from "../components/Notice.vue";
import MiddleGroundStage from "../components/MiddleGroundStage.vue";
import NicknameField from "../components/NicknameField.vue";
import ParticipantLimitField from "../components/ParticipantLimitField.vue";
import PulseLine from "../components/PulseLine.vue";
import HomeLink from "../components/HomeLink.vue";
import HostPinForm from "../components/HostPinForm.vue";
import RecapEndCard from "../components/RecapEndCard.vue";
import JoinAtom from "../components/JoinAtom.vue";
import RecapPanel from "../components/RecapPanel.vue";
import ShapeIcon from "../components/ShapeIcon.vue";
import RoomConnecting from "../components/RoomConnecting.vue";
import SpectrumStage from "../components/SpectrumStage.vue";
import SurroundedStage from "../components/SurroundedStage.vue";
import WaitingRoomList from "../components/WaitingRoomList.vue";
import { floorFill } from "../design/floorAtom";
import { FORMAT_GLYPH, shapeFill } from "../design/shapes";
import { forgetHostSecret } from "../lib/device";
import { provideFloorRings } from "../lib/floorRings";
import { plural } from "../lib/plural";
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
/** Every place taken, for Participants and Spectators: the door waits for one to open. */
const roomFull = computed(() => participantsFull.value && spectatorsFull.value);
const joinAs = ref<JoinRole>("participant");
/** Who's inside, as counts: the door never names anyone but the Host. */
const whoIsIn = computed(() => {
  const joined = view.value?.capacity.joined ?? 0;
  const watching = view.value?.spectatorCapacity.joined ?? 0;
  if (joined === 0 && watching === 0) return "Nobody else has joined yet.";
  const parts = [
    joined > 0 ? plural(joined, "Participant", "Participants") : null,
    watching > 0 ? plural(watching, "Spectator", "Spectators") : null,
  ].filter(Boolean);
  return `${parts.join(" and ")} ${joined + watching === 1 ? "is" : "are"} in.`;
});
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

/** The full Room's wait, which takes focus if the form vanishes from under it. */
const waitHeading = ref<HTMLHeadingElement | null>(null);
/** Join's form, whose nickname field takes focus back from the wait when a place opens. */
const joinForm = ref<HTMLFormElement | null>(null);
/** How long a place has to stay open before the door says so. */
const PLACE_OPENED_DELAY_MS = 3_000;
let placeOpened: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(placeOpened));

// A full Room's door waits, and says so either way: when the last place goes, the form and
// its spark go (focus moves to the wait, if it was in the form), and when a place opens
// they come back (focus moves to the nickname, if it was on the wait). A place that opens
// and fills again within a few seconds goes unsaid both ways, so a busy door doesn't chatter.
// Null while this isn't a visitor at a Live Room's door, so arriving at a full Room is quiet.
const doorFull = computed(() =>
  you.value?.role === "visitor" && view.value?.phase === "live" ? roomFull.value : null,
);
watch(doorFull, async (full, was) => {
  if (full === null || was === null || full === was) return;
  if (full) {
    const focusInForm = Boolean(document.activeElement?.closest(".dr-join__act"));
    const flicker = placeOpened !== undefined;
    clearTimeout(placeOpened);
    placeOpened = undefined;
    if (!flicker) {
      announce("The Room just filled up. Keep this page open to join when a place opens.");
    }
    await nextTick();
    if (focusInForm) waitHeading.value?.focus();
  } else {
    const focusOnWait = document.activeElement === waitHeading.value;
    placeOpened = setTimeout(() => {
      placeOpened = undefined;
      announce("A place has opened. Pick a nickname to join.");
    }, PLACE_OPENED_DELAY_MS);
    await nextTick();
    if (focusOnWait) {
      joinForm.value?.querySelector<HTMLInputElement>('input[autocomplete="nickname"]')?.focus();
    }
  }
});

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

/**
 * The Floor, the same wherever it shows: on a Stage, as its strip under the Prompt (its kidney
 * stepping round the amoeba's fill, and the Middle Ground bowl's avocado); outside a Round, as
 * a card of its own.
 */
const floorProps = computed(() => {
  const v = view.value;
  const stage = v?.stage ?? null;
  const place = stage ? { roundId: stage.roundId, promptNumber: stage.promptNumber } : null;
  return {
    floor: v?.floor ?? { holders: [], raisedHands: [], timerSeconds: null },
    youId: personId.value,
    isHost: v?.you.role === "host" || Boolean(v?.runsRoom),
    isSpectator: v?.you.role === "spectator",
    moods: stage?.moods,
    fill: floorFill(place, { avoid: stage?.format === "middle-ground" ? ["avocado"] : [] }),
    onStage: stage !== null,
  };
});
/** Outside a Round the Floor shows only once someone has it or a hand is up. */
const floorBetweenRounds = computed(() => {
  const floor = view.value?.floor;
  return Boolean(!view.value?.stage && floor && (floor.holders.length || floor.raisedHands.length));
});
/**
 * Whether the Room's Stage zone has anything in it (#102): the Stage, the Host's Planning or
 * Up next card, a Co-Host's, or the Floor between Rounds. A Participant or Spectator between
 * Rounds has none of them, so their page is the side zone alone.
 */
const stageZone = computed(() => {
  const current = view.value;
  if (!current) return false;
  return (
    current.you.role === "host" ||
    Boolean(current.stage) ||
    (Boolean(current.coHost) && current.phase === "live") ||
    floorBetweenRounds.value
  );
});
/**
 * Between Rounds, with the Floor hidden: a Participant can still ask for it. Once their hand
 * is up (or they have it) the Floor card shows, with Lower your hand.
 */
const canRaiseBetweenRounds = computed(() => {
  const floor = view.value?.floor;
  const id = personId.value;
  return Boolean(
    floor &&
    !floor.holders.some((h) => h.personId === id) &&
    !floor.raisedHands.some((h) => h.personId === id),
  );
});
/** Whom the Floor's holders are, for the Give the Floor and Take it back items on their rows. */
const floorHolders = computed(() => view.value?.floor?.holders.map((h) => h.personId) ?? []);

function claimHostWithPin(pin: string) {
  send({ type: "claim-host-pin", pin });
}
</script>

<template>
  <!-- The front door: a card, and from 1024px how a night goes beside it (FrontDoor). -->
  <FrontDoor v-if="edge === 'missing'">
    <EdgeState motif="shell-empty" heading="Room not found">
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
  </FrontDoor>

  <FrontDoor v-else-if="edge === 'removed'">
    <EdgeState motif="outside" heading="You've been removed from this Room">
      <p>
        The Host took you out of this Room. You can still start your own and invite your friends.
      </p>
      <p class="dr-edge__actions"><HomeLink>Start your own Room</HomeLink></p>
    </EdgeState>
  </FrontDoor>

  <RoomConnecting v-else-if="!view" :status="status" @retry="reconnect" />

  <template v-else>
    <RoomConnecting :status="status" compact @retry="reconnect" />
    <!-- Ended: everyone, whatever their role, sees the Recap. There's no Host PIN form:
         an Ended Room is read-only and the Room refuses a PIN there, even the right one
         (only the Host link still gets the Host back in). -->
    <!-- From 1024px the Recap's end card and the Recap Prompt by Prompt are two zones. -->
    <div v-if="view.phase === 'ended'" class="dr-zones" :class="{ 'dr-zones--one': !recap }">
      <div class="dr-zones__stage">
        <RecapEndCard
          v-if="recap"
          :room-id="roomId"
          :events="recap"
          :you-id="personId"
          :is-host="view.you.role === 'host'"
          :expires-on="expiresOn"
        />
        <section v-else class="card">
          <p><span class="dr-tag">Ended</span></p>
          <h1>This Room has ended</h1>
          <p class="muted">Fetching the Recap…</p>
        </section>
      </div>
      <div v-if="recap" class="dr-zones__side">
        <RecapPanel :room-id="roomId" :events="recap" :you-id="personId" />
      </div>
    </div>

    <!-- Visitor: not in the Room yet. The front door, like Home. -->
    <FrontDoor v-else-if="view.you.role === 'visitor'">
      <section class="card">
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
          <LineupPreview :rounds="view.preview ?? []" :host="view.visitorHost" />
        </template>
        <div v-else-if="view.phase === 'live'" class="dr-join">
          <div class="dr-join__welcome">
            <JoinAtom
              :host="view.visitorHost ?? ''"
              :joined="view.capacity.joined"
              :nickname="roomFull ? '' : nickname"
              :open="!roomFull"
            >
              <h1 class="dr-join__title">You're invited to a Debate Room</h1>
            </JoinAtom>
            <p class="dr-join__lead">
              <template v-if="view.visitorHost">
                <strong class="dr-join__host">{{ view.visitorHost }}</strong> is hosting
              </template>
              <template v-else>This is</template>
              a discussion show for friends on a call. {{ whoIsIn }}
            </p>
            <p class="dr-join__round">
              <ShapeIcon
                v-if="view.roundUnderWay"
                :name="FORMAT_GLYPH[view.roundUnderWay.format]"
                :fill="shapeFill(view.roundUnderWay.number, { pinkOnScreen: true })"
                :size="32"
              />
              <span v-if="view.roundUnderWay">
                <strong>
                  Round {{ view.roundUnderWay.number }} ·
                  {{ FORMAT_NAMES[view.roundUnderWay.format] }}
                </strong>
                is under way.
                <template v-if="roomFull"><!-- The wait below says what's next. --></template>
                <template v-else-if="participantsFull"
                  >Join as a Spectator to watch it now.</template
                >
                <template v-else>
                  Watch it now, or join as a Participant and take part from the next Prompt.
                </template>
              </span>
              <span v-else>
                No Round is under way right now.
                <template v-if="!roomFull">
                  Join, and you'll wait for the next one in the Waiting Room.
                </template>
              </span>
            </p>
          </div>

          <div v-if="roomFull" class="dr-join__act dr-join__wait">
            <h2 ref="waitHeading" tabindex="-1">The Room is full right now</h2>
            <p>
              Every place is taken, for Participants and Spectators alike. Keep this page open: when
              someone leaves, you can join from here.
            </p>
            <PulseLine>Watching for a place to open…</PulseLine>
          </div>
          <form v-else ref="joinForm" class="dr-join__act stack" @submit.prevent="join">
            <Notice v-if="participantsFull" tone="warning">
              The Participant places are all taken, but you can watch as a Spectator.
            </Notice>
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
                    Take a position on each Prompt ·
                    <span class="dr-join__count">
                      {{ view.capacity.joined }} of {{ view.capacity.limit }} joined
                    </span>
                  </template>
                </ChoiceRadio>
                <ChoiceRadio value="spectator" :disabled="spectatorsFull">
                  Spectator
                  <template #hint>
                    Watch the Stage and share your Mood ·
                    <span class="dr-join__count">
                      {{ view.spectatorCapacity.joined }} of
                      {{ view.spectatorCapacity.limit }} watching
                    </span>
                  </template>
                </ChoiceRadio>
              </RadioGroup>
            </fieldset>
            <p v-if="rejection && fieldRejected !== 'nickname'" class="error" role="alert">
              {{ rejection.message }}
            </p>
            <BusyButton
              class="primary"
              type="submit"
              :busy="joining"
              busy-label="Joining the Room…"
            >
              Join
            </BusyButton>
          </form>
        </div>

        <p v-if="!hostFormOpen" class="dr-card__foot">
          <span class="muted">Created this Room?</span>
          <button ref="hostTrigger" type="button" class="link" @click="hostFormOpen = true">
            I'm the Host
          </button>
        </p>
      </section>
      <Notice v-if="rejection && !rejectionInline" tone="error" role="alert">
        {{ rejection.message }}
      </Notice>
    </FrontDoor>

    <!-- In the Room. From 1024px two zones (room-zones.css): the Stage zone (the Stage with
         the Floor, or between Rounds what's up next) and the side zone (the invite, the
         Waiting Room, the Lineup, settings). Under 1024px they are one column, Stage first. -->
    <div
      v-else
      class="dr-zones"
      :class="{ 'dr-zones--planning': view.phase === 'planning', 'dr-zones--one': !stageZone }"
    >
      <div v-if="stageZone" class="dr-zones__stage">
        <!-- Host -->
        <template v-if="view.you.role === 'host'">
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
            >
              <template #floor>
                <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
              </template>
            </SpectrumStage>
            <MiddleGroundStage
              v-else-if="view.stage?.format === 'middle-ground'"
              :stage="view.stage"
              is-host
              :person-id="personId"
              :floor="view.floor"
              @send="send"
            >
              <template #floor>
                <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
              </template>
            </MiddleGroundStage>
            <SurroundedStage
              v-else-if="view.stage?.format === 'surrounded'"
              :stage="view.stage"
              is-host
              :person-id="personId"
              :floor="view.floor"
              @send="send"
            >
              <template #floor>
                <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
              </template>
            </SurroundedStage>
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
                  <ChoiceCheckbox v-model:checked="hostPlaying"
                    >I'm Playing this Round</ChoiceCheckbox
                  >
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
              <SpeakingTimerField
                v-if="view.floor"
                class="dr-up-next__timer"
                :seconds="view.floor.timerSeconds"
                @send="send"
              />
            </section>
            <FloorPanel v-if="floorBetweenRounds" v-bind="floorProps" @send="send" />
          </template>
        </template>

        <!-- Participant or Spectator: the Stage, while a Round is being played, and the Floor -->
        <template v-else>
          <!-- A Co-Host gets the controls for running Rounds -->
          <SpectrumStage
            v-if="view.stage?.format === 'spectrum'"
            :stage="view.stage"
            :is-host="view.runsRoom"
            :person-id="personId"
            :floor="view.floor"
            :is-spectator="view.you.role === 'spectator'"
            @send="send"
          >
            <template #floor>
              <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
            </template>
          </SpectrumStage>
          <MiddleGroundStage
            v-else-if="view.stage?.format === 'middle-ground'"
            :stage="view.stage"
            :is-host="view.runsRoom"
            :person-id="personId"
            :floor="view.floor"
            :is-spectator="view.you.role === 'spectator'"
            @send="send"
          >
            <template #floor>
              <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
            </template>
          </MiddleGroundStage>
          <SurroundedStage
            v-else-if="view.stage?.format === 'surrounded'"
            :stage="view.stage"
            :is-host="view.runsRoom"
            :person-id="personId"
            :floor="view.floor"
            :is-spectator="view.you.role === 'spectator'"
            @send="send"
          >
            <template #floor>
              <FloorPanel v-if="view.floor" v-bind="floorProps" @send="send" />
            </template>
          </SurroundedStage>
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
            <SpeakingTimerField
              v-if="view.floor"
              class="dr-up-next__timer"
              :seconds="view.floor.timerSeconds"
              @send="send"
            />
          </section>
          <FloorPanel v-if="floorBetweenRounds" v-bind="floorProps" @send="send" />
        </template>
      </div>

      <div class="dr-zones__side">
        <Notice v-if="rejection && !rejectionInline" tone="error" role="alert">
          {{ rejection.message }}
        </Notice>

        <section v-if="view.you.role === 'host' && view.phase !== 'planning'" class="card">
          <p><span class="dr-tag dr-tag--live">Live</span></p>
          <h2>Invite your friends</h2>
          <InviteCard :url="inviteUrl(roomId)" />
        </section>

        <!-- While planning, the Lineup being built leads; once Live, who's here does. -->
        <LineupEditor
          v-if="view.lineup && view.phase === 'planning'"
          :rounds="view.lineup"
          :people="view.waitingRoom?.people ?? []"
          @send="send"
        />

        <!-- Waiting Room, for everyone in the Room -->
        <section v-if="view.waitingRoom" class="card">
          <h2>
            Waiting Room
            <span class="count"
              >{{ view.capacity.joined }} of {{ view.capacity.limit }} joined</span
            >
          </h2>
          <WaitingRoomList
            :people="view.waitingRoom.people"
            :you-id="personId"
            :can-manage="view.runsRoom"
            :is-host="view.you.role === 'host'"
            can-be-co-hosts
            :rename-error="renameError"
            :floor-holders="view.runsRoom && view.floor ? floorHolders : undefined"
            @rename="renamePerson"
            @remove="removePerson"
            @grant="(id) => send({ type: 'grant-co-host', personIds: [id] })"
            @revoke="(id) => send({ type: 'revoke-co-host', personId: id })"
            @give-floor="(id) => send({ type: 'give-floor', personId: id })"
            @take-floor="(id) => send({ type: 'take-floor', personId: id })"
          />
          <p
            v-if="view.you.role === 'participant' && !view.stage && !view.coHost"
            class="muted dr-youre-in"
          >
            You're in. The Host will start the first Round soon.
            <button
              v-if="canRaiseBetweenRounds"
              type="button"
              @click="send({ type: 'raise-hand' })"
            >
              Raise your hand
            </button>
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

        <LineupEditor
          v-if="view.lineup && view.phase !== 'planning'"
          :rounds="view.lineup"
          :people="view.waitingRoom?.people ?? []"
          @send="send"
        />

        <section v-if="view.you.role === 'host'" class="card">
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
        <p v-if="view.coHost">
          <button type="button" class="link" @click="send({ type: 'step-down' })">
            Step down as Co-Host
          </button>
        </p>

        <!-- The live Recap, for everyone in the Room -->
        <Disclosure v-if="view.phase === 'live' && recap" label="Recap so far">
          <RecapPanel :room-id="roomId" :events="recap" :you-id="personId" saveable />
        </Disclosure>
      </div>
    </div>
  </template>
</template>
