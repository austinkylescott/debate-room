<script setup lang="ts">
import { announce } from "@ui-sdk/core";
import { RadioGroup } from "@ui-sdk/vue/radio";
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from "vue";
import ArrowGlyph from "../components/ArrowGlyph.vue";
import BusyButton from "../components/BusyButton.vue";
import ChoiceCheckbox from "../components/ChoiceCheckbox.vue";
import ChoiceRadio from "../components/ChoiceRadio.vue";
import Disclosure from "../components/Disclosure.vue";
import EdgeState from "../components/EdgeState.vue";
import FloorPanel from "../components/FloorPanel.vue";
import FrontDoor from "../components/FrontDoor.vue";
import NightSteps from "../components/NightSteps.vue";
import SpeakingTimerField from "../components/SpeakingTimerField.vue";
import { ask } from "../lib/ask";
import InviteCard from "../components/InviteCard.vue";
import LineupEditor from "../components/LineupEditor.vue";
import LineupPreview from "../components/LineupPreview.vue";
import Notice from "../components/Notice.vue";
import MiddleGroundStage from "../components/MiddleGroundStage.vue";
import NicknameField from "../components/NicknameField.vue";
import HostUpNext from "../components/HostUpNext.vue";
import RoomSettings from "../components/RoomSettings.vue";
import WaitingRoomCard from "../components/WaitingRoomCard.vue";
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
import { floorFill } from "../design/floorAtom";
import { FORMAT_GLYPH, shapeFill } from "../design/shapes";
import { forgetHostSecret } from "../lib/device";
import { provideFloorRings } from "../lib/floorRings";
import { plural } from "../lib/plural";
import { rejectedField } from "../lib/rejectedField";
import { useMediaQuery } from "../lib/mediaQuery";
import { provideStageActions } from "../lib/stageActions";
import { provideMoveState } from "../lib/surviveMove";
import { inviteUrl, navigate } from "../lib/route";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { useRoom } from "../lib/useRoom";
import { useRoomToasts } from "../lib/useRoomToasts";
import { FORMAT_NAMES } from "../room/lineup";
import type { JoinRole } from "../room/room";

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
/** The "I'm the Host" button the PIN form swaps in for: focus goes back to it on Back. */
const hostTrigger = ref<HTMLButtonElement | null>(null);
/** Asked to join, and waiting on the Room to let this device in or refuse it. */
const joining = ref(false);
const hostPlaying = ref(false);
// What a card in the Room keeps while the window crosses 1024px and mounts it anew in the
// other zone: a rename in progress, the open menu, focus (lib/surviveMove.ts). The Host's work
// is moved rather than mounted anew, so it keeps its own (zoneAnchorId, below).
provideMoveState();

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
/** The view, narrowed for the Waiting Room card: only people in the Room have one. */
const inRoom = computed(() => {
  const v = view.value;
  return v?.waitingRoom ? { ...v, waitingRoom: v.waitingRoom } : null;
});
/** Live, between Rounds, before the first: the Host's page is ordered for getting people in. */
const firstRoundAhead = computed(
  () => view.value?.phase === "live" && !view.value.stage && view.value.roundsPlayed === 0,
);
/**
 * The end of the night, on the Host's page: a Round has been played and the Lineup has none
 * left, so End the Room leads, then the Recap. (Before any Round, getting people in leads.)
 */
const nightOver = computed(() => {
  const v = view.value;
  return Boolean(
    v &&
    v.you.role === "host" &&
    v.phase === "live" &&
    !v.stage &&
    !v.nextRoundId &&
    v.roundsPlayed,
  );
});
/** From 1024px the Room is two zones side by side (room-zones.css, DESIGN.md Layout). */
const laptop = useMediaQuery("(min-width: 1024px)");
/**
 * Before Round 1 on a phone, Start the Round sits under the whole roster (the order of #133),
 * so once 2 people are in, the top of the Host's page links down to it. A laptop has it on
 * the first screen already.
 */
const upNextId = useId();
const upNextCard = ref<InstanceType<typeof HostUpNext> | null>(null);
const jumpToStart = computed(
  () =>
    !laptop.value &&
    firstRoundAhead.value &&
    view.value?.you.role === "host" &&
    Boolean(view.value.nextRoundId) &&
    (view.value.waitingRoom?.people.length ?? 0) >= 2,
);
/**
 * On a laptop, a Participant or Spectator between Rounds (not a Co-Host, who has Up next):
 * the Waiting Room's green room is the show, so it takes the wide Stage zone.
 */
const greenRoomLeads = computed(() => {
  const v = view.value;
  if (!laptop.value || !v || !inRoom.value || v.stage) return false;
  if (v.you.role !== "participant" && v.you.role !== "spectator") return false;
  return !(v.coHost && v.phase === "live");
});
/**
 * On a laptop, the work of running the Room (the Lineup, Room settings and the live Recap)
 * sits in the wide Stage zone under Up next or the Stage, rather than as folded pills at the
 * foot of the people. One placement for the whole night, Planning included, so the Lineup
 * stays the same instance from Planning into Live.
 */
const workInStage = computed(() => laptop.value && Boolean(view.value?.runsRoom));
/**
 * That work is rendered once and teleported to an empty anchor in whichever zone it sits in,
 * so crossing 1024px moves the same elements rather than mounting new ones: a half-typed
 * Prompt or timer, an open picker and a half-typed limit all survive. Each anchor has its own
 * id per zone, so the Teleport's target changes, and it moves, whenever the zone does.
 */
const anchorBase = useId();
const zoneAnchorId = (block: "lineup" | "settings" | "recap") => {
  // At the end of the night the Recap follows End the Room, at any width.
  if (block === "recap" && nightOver.value) return `${anchorBase}-recap-lead`;
  return `${anchorBase}-${block}-${workInStage.value ? "stage" : "side"}`;
};
// A browser drops focus from an element moved in the DOM: put it back once the move is done.
const anchorKey = () => `${zoneAnchorId("lineup")} ${zoneAnchorId("recap")}`;
let focusBeforeMove: Element | null = null;
watch(anchorKey, () => (focusBeforeMove = document.activeElement), { flush: "pre" });
watch(
  anchorKey,
  () => {
    const was = focusBeforeMove;
    focusBeforeMove = null;
    const lost = !document.activeElement || document.activeElement === document.body;
    if (lost && was instanceof HTMLElement && was.isConnected) was.focus();
  },
  { flush: "post" },
);
/**
 * The Stage zone stays in view while the side zone scrolls, when it holds a card to act on
 * rather than the Stage: the Host's or a Co-Host's Up next between Rounds.
 */
const stickyStageZone = computed(() => {
  const v = view.value;
  return Boolean(v && (v.you.role === "host" || v.coHost) && v.phase === "live" && !v.stage);
});
/** Live, between Rounds, with no Round left: the Lineup holds the next thing to do. */
const lineupNeeded = computed(
  () => view.value?.phase === "live" && !view.value.stage && !view.value.nextRoundId,
);
/**
 * The live Recap has something to read once a Prompt has been revealed or has ended: before
 * that it's only who joined, so "Recap so far" stays out of the Waiting Room.
 */
const RECAP_WORTH_READING = new Set([
  "positions-revealed",
  "choices-revealed",
  "prompt-ended",
  "round-ended",
]);
const recapHasPlay = computed(() =>
  Boolean(recap.value?.some((event) => RECAP_WORTH_READING.has(event.type))),
);
/** "Recap so far" shows, for everyone in a Live Room. */
const recapSoFar = computed(() => view.value?.phase === "live" && recapHasPlay.value);
const nextRound = computed(() => {
  const id = view.value?.nextRoundId;
  if (!id) return null;
  const round = view.value?.lineup?.find((r) => r.id === id);
  // Numbered as everyone else sees it: in the order Rounds are played.
  const number = view.value?.upNext?.number ?? (view.value?.roundsPlayed ?? 0) + 1;
  return round ? { round, number } : null;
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

// The orbit menu (#88): the Host and Co-Hosts act on people from the Stage's diagrams. Null for
// everyone else, so they get no tap targets.
provideStageActions(() => {
  const v = view.value;
  if (!v?.runsRoom || !v.waitingRoom || !v.floor) return null;
  return {
    people: v.waitingRoom.people,
    holders: v.floor.holders.map((h) => h.personId),
    isHost: v.you.role === "host",
    renameError: renameError.value,
    send,
  };
});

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
    <!-- From 1024px the Recap's end card stays in view on the left while Prompt by Prompt
         reads beside it. -->
    <div
      v-if="view.phase === 'ended'"
      class="dr-zones dr-zones--recap"
      :class="{ 'dr-zones--one': !recap }"
    >
      <div class="dr-zones__stage dr-zones__stage--sticky">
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
                <template v-else>Watch now, take part next Prompt.</template>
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
          <button ref="hostTrigger" type="button" @click="hostFormOpen = true">I'm the Host</button>
        </p>
      </section>
      <Notice v-if="rejection && !rejectionInline" tone="error" role="alert">
        {{ rejection.message }}
      </Notice>
    </FrontDoor>

    <!-- In the Room. From 1024px two zones (room-zones.css): the Stage zone, wide on the left,
         and the side zone beside it. Under 1024px they are one column, Stage zone first. A few
         things sit in a different zone on a laptop (useMediaQuery), so the page is never
         reordered by CSS: the DOM order is the reading order at every width. -->
    <div v-else class="dr-zones" :class="{ 'dr-zones--on-stage': Boolean(view.stage) }">
      <!-- A refusal that belongs to no field. On a laptop it spans both zones, above them; on a
           phone it follows the page, as it always has. -->
      <Notice
        v-if="laptop && rejection && !rejectionInline"
        class="dr-zones__notice"
        tone="error"
        role="alert"
      >
        {{ rejection.message }}
      </Notice>
      <div class="dr-zones__stage" :class="{ 'dr-zones__stage--sticky': stickyStageZone }">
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
              <button type="button" class="link" @click="cancelRoom">Cancel the Room</button>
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
              <template #floor="{ chairId, exchange }">
                <FloorPanel
                  v-if="view.floor"
                  v-bind="floorProps"
                  :chair-id="chairId"
                  :exchange="exchange"
                  @send="send"
                />
              </template>
            </SurroundedStage>
            <HostUpNext
              v-else-if="view.phase === 'live' && (laptop || !firstRoundAhead)"
              v-model:playing="hostPlaying"
              :view="view"
              :next="nextRound"
              :person-id="personId"
              :heading-level="firstRoundAhead && !laptop ? 'h2' : 'h1'"
              @send="send"
              @end-room="endRoom"
            />
            <div
              v-if="nightOver && recapSoFar"
              :id="zoneAnchorId('recap')"
              class="dr-zones__anchor"
            />
          </template>
        </template>

        <!-- Participant or Spectator: the Stage, while a Round is being played -->
        <template v-else>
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
            <template #floor="{ chairId, exchange }">
              <FloorPanel
                v-if="view.floor"
                v-bind="floorProps"
                :chair-id="chairId"
                :exchange="exchange"
                @send="send"
              />
            </template>
          </SurroundedStage>
          <section v-else-if="view.coHost && view.phase === 'live'" class="dr-card dr-up-next">
            <h1 v-if="nextRound">Up next: Round {{ nextRound.number }}</h1>
            <h1 v-else>No Rounds left to play</h1>
            <p v-if="nextRound">
              {{ FORMAT_NAMES[nextRound.round.setup.format] }} · You're a Co-Host: the Host starts
              the Round.
            </p>
            <p v-else>You're a Co-Host: add a Round in the Lineup below to keep going.</p>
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
            <p class="dr-card__foot">
              <button type="button" class="link" @click="send({ type: 'step-down' })">
                Step down as Co-Host
              </button>
            </p>
          </section>
          <!-- Between Rounds the Waiting Room's green room is the show: on a laptop it takes the
               wide zone. -->
          <WaitingRoomCard
            v-else-if="inRoom && laptop"
            :view="inRoom"
            :person-id="personId"
            :heading-level="'h1'"
            :rename-error="renameError"
            @send="send"
          />
        </template>
        <!-- On a laptop the Floor between Rounds sits under the card it belongs with; on a
             phone it follows the people (below). -->
        <FloorPanel v-if="floorBetweenRounds && laptop" v-bind="floorProps" @send="send" />

        <!-- The work of running the Room, on a laptop (the same things sit in the side zone on a
             phone, below). Each is teleported here (the Teleports at the end), so it moves
             between zones as the same instance. -->
        <template v-if="workInStage">
          <div v-if="view.lineup" :id="zoneAnchorId('lineup')" class="dr-zones__anchor" />
          <div
            v-if="view.you.role === 'host'"
            :id="zoneAnchorId('settings')"
            class="dr-zones__anchor"
            :class="{ 'dr-zones__anchor--leans': view.phase === 'planning' }"
          />
          <div
            v-if="recapSoFar && !nightOver"
            :id="zoneAnchorId('recap')"
            class="dr-zones__anchor"
          />
        </template>
      </div>

      <div class="dr-zones__side">
        <!-- Host, Live, before the first Round: the page is ordered for getting people in. -->
        <section v-if="view.you.role === 'host' && firstRoundAhead" class="dr-card">
          <p class="dr-invite-top">
            <span class="dr-tag dr-tag--live">Live</span>
            <a
              v-if="jumpToStart"
              class="dr-pill"
              :href="`#${upNextId}`"
              @click.prevent="upNextCard?.jumpTo()"
            >
              Jump to Start the Round
              <ArrowGlyph direction="down" />
            </a>
          </p>
          <component :is="laptop ? 'h2' : 'h1'">Invite your friends</component>
          <InviteCard :room-id="roomId" :url="inviteUrl(roomId)" />
        </section>
        <WaitingRoomCard
          v-if="inRoom && view.phase !== 'planning' && !greenRoomLeads"
          :view="inRoom"
          :person-id="personId"
          :heading-level="
            view.you.role === 'host' || view.stage || (view.coHost && view.phase === 'live')
              ? 'h2'
              : 'h1'
          "
          :rename-error="renameError"
          @send="send"
        />
        <FloorPanel v-if="floorBetweenRounds && !laptop" v-bind="floorProps" @send="send" />
        <HostUpNext
          v-if="view.you.role === 'host' && firstRoundAhead && !laptop"
          ref="upNextCard"
          :heading-id="upNextId"
          v-model:playing="hostPlaying"
          :view="view"
          :next="nextRound"
          :person-id="personId"
          heading-level="h2"
          @send="send"
        />
        <Disclosure
          v-if="view.you.role === 'host' && view.phase === 'live' && !firstRoundAhead"
          label="Invite your friends"
        >
          <InviteCard :room-id="roomId" :url="inviteUrl(roomId)" />
        </Disclosure>

        <!-- The Lineup and Room settings, on a phone (teleported here from the end). -->
        <template v-if="!workInStage">
          <div v-if="view.lineup" :id="zoneAnchorId('lineup')" class="dr-zones__anchor" />
          <div
            v-if="view.you.role === 'host'"
            :id="zoneAnchorId('settings')"
            class="dr-zones__anchor"
            :class="{ 'dr-zones__anchor--leans': view.phase === 'planning' }"
          />
        </template>
        <!-- While Planning the Waiting Room comes last: the Lineup is the job. -->
        <WaitingRoomCard
          v-if="view.phase === 'planning' && inRoom"
          :view="inRoom"
          :person-id="personId"
          :heading-level="'h2'"
          :rename-error="renameError"
          @send="send"
        />
        <p v-if="view.coHost && view.stage">
          <button type="button" class="link" @click="send({ type: 'step-down' })">
            Step down as Co-Host
          </button>
        </p>
        <!-- Beside the green room, for someone waiting on the Host: how the night goes. -->
        <NightSteps v-if="greenRoomLeads" />
        <Notice v-if="!laptop && rejection && !rejectionInline" tone="error" role="alert">
          {{ rejection.message }}
        </Notice>
        <!-- The live Recap, for everyone in the Room (after how the night goes, which it follows) -->
        <div
          v-if="recapSoFar && !workInStage && !nightOver"
          :id="zoneAnchorId('recap')"
          class="dr-zones__anchor"
        />
      </div>

      <!-- The work of running the Room, rendered once and teleported to its anchor in the zone it
           sits in (zoneAnchorId(), above), so crossing 1024px never remounts it. Each Teleport comes
           after both zones, so its anchor is in the page by the time it moves. -->
      <!-- One Lineup for the whole night, so a half-made draft survives Open the Room: while
           Planning it's the job, shown open with no trigger; once Live it folds away, open only
           when no Round is left. -->
      <Teleport v-if="view.lineup" defer :to="`#${zoneAnchorId('lineup')}`">
        <Disclosure
          label="Lineup"
          :open-when="lineupNeeded"
          :pinned-open="view.phase === 'planning'"
          keep-mounted
        >
          <LineupEditor
            :rounds="view.lineup"
            :people="view.waitingRoom?.people ?? []"
            @send="send"
          />
        </Disclosure>
      </Teleport>
      <Teleport v-if="view.you.role === 'host'" defer :to="`#${zoneAnchorId('settings')}`">
        <RoomSettings
          v-if="view.phase === 'planning'"
          titled
          :capacity="view.capacity"
          :spectator-capacity="view.spectatorCapacity"
          :error="fieldError('limit')"
          :offer-end="false"
          @set-limit="(limit) => send({ type: 'set-participant-limit', limit })"
        />
        <Disclosure v-else label="Room settings" keep-mounted>
          <RoomSettings
            :capacity="view.capacity"
            :spectator-capacity="view.spectatorCapacity"
            :error="fieldError('limit')"
            :offer-end="!nightOver"
            @set-limit="(limit) => send({ type: 'set-participant-limit', limit })"
            @end-room="endRoom"
          />
        </Disclosure>
      </Teleport>
      <Teleport v-if="recapSoFar && recap" defer :to="`#${zoneAnchorId('recap')}`">
        <Disclosure label="Recap so far">
          <RecapPanel :room-id="roomId" :events="recap" :you-id="personId" saveable />
        </Disclosure>
      </Teleport>
    </div>
  </template>
</template>
