// A Spectator's Mood, driven through the Room module's public seam: set during a Prompt,
// shown to nobody else, and recorded in the Recap once the Prompt ends.
import { describe, expect, it } from "vite-plus/test";
import type { Mood } from "./mood";
import { summarizeRecap } from "./recap";
import { endCard } from "./recap-card";
import {
  type Actor,
  apply,
  type ApplyResult,
  createRoom,
  type Intent,
  type RecapEvent,
  type RoomState,
  tick,
  upgradeState,
  viewFor,
} from "./room";

const HOST_SECRET = "host-secret-123";
const host: Actor = { token: "host-device" };
const alex: Actor = { token: "alex-device" };
const sam: Actor = { token: "sam-device" };
const casey: Actor = { token: "casey-device" };
const drew: Actor = { token: "drew-device" };

const start: Intent = { type: "start-round", hostPlaying: false };
const reveal: Intent = { type: "reveal-positions" };
const advance: Intent = { type: "advance" };
const endRoom: Intent = { type: "end-room" };
const setMood = (mood: Mood): Intent => ({ type: "set-mood", mood });

/** A Room and every Recap event it has recorded so far. */
interface Night {
  state: RoomState;
  events: RecapEvent[];
}

let clock = 10_000;

function attempt(night: Night, intent: Intent, actor: Actor): ApplyResult {
  clock += 1;
  return apply(night.state, intent, actor, clock);
}

/** Applies intents in order, failing loudly if any is rejected. */
function run(night: Night, ...steps: [Intent, Actor][]): Night {
  return steps.reduce((current, [intent, actor], i) => {
    const result = attempt(current, intent, actor);
    if (result.rejection) throw new Error(`step ${i} rejected: ${result.rejection.message}`);
    return { state: result.state, events: [...current.events, ...result.recapEvents] };
  }, night);
}

/** Alex and Sam are Participants, Casey and Drew Spectators; two Spectrum Prompts, not started. */
function room(): Night {
  const created = createRoom({ hostSecret: HOST_SECRET, hostNickname: "Jordan", pin: "4821" }, 0);
  if ("rejection" in created) throw new Error(created.rejection.message);
  return run(
    { state: created.state, events: [] },
    [{ type: "claim-host", hostSecret: HOST_SECRET }, host],
    [{ type: "open-room" }, host],
    [
      {
        type: "add-round",
        setup: { format: "spectrum" },
        prompts: [
          { text: "Cats beat dogs", surprise: false },
          { text: "Cereal is a soup", surprise: false },
        ],
      },
      host,
    ],
    [{ type: "join", nickname: "Alex" }, alex],
    [{ type: "join", nickname: "Sam" }, sam],
    [{ type: "join", nickname: "Casey", as: "spectator" }, casey],
    [{ type: "join", nickname: "Drew", as: "spectator" }, drew],
  );
}

const midPrompt = () => run(room(), [start, host]);

const personId = (night: Night, actor: Actor) => {
  const { you } = viewFor(night.state, actor);
  if (!("personId" in you)) throw new Error("not in the Room");
  return you.personId;
};

/** What a viewer sees, less the expiry every accepted intent pushes back. */
function seenBy(state: RoomState, viewer: Actor) {
  const { expiresAt: _, ...view } = viewFor(state, viewer);
  return view;
}

const spectatorEvents = (night: Night) => night.events.filter((e) => e.type === "spectator-moods");

const prompts = (night: Night) => summarizeRecap(night.events, clock).rounds[0]!.prompts;

describe("a Spectator's Mood", () => {
  it("can be set and changed during a Prompt, and shows to that Spectator alone", () => {
    const night = run(midPrompt(), [setMood("amused"), casey]);
    expect(viewFor(night.state, casey).stage?.spectator).toEqual({ mood: "amused" });
    const changed = run(night, [setMood("thinking"), casey]);
    expect(viewFor(changed.state, casey).stage?.spectator).toEqual({ mood: "thinking" });
    expect(viewFor(changed.state, drew).stage?.spectator).toEqual({ mood: null });
    expect(viewFor(changed.state, alex).stage?.spectator).toBeNull();
    expect(viewFor(changed.state, host).stage?.spectator).toBeNull();
  });

  it("can be set after the reveal, while the Prompt is still on", () => {
    const night = run(midPrompt(), [reveal, host], [setMood("angry"), casey]);
    expect(viewFor(night.state, casey).stage?.spectator).toEqual({ mood: "angry" });
  });

  it("changes nothing anyone else sees, and records nothing while the Prompt is on", () => {
    const before = run(midPrompt(), [setMood("sad"), alex]);
    const result = attempt(before, setMood("love"), casey);
    expect(result.rejection).toBeUndefined();
    expect(result.recapEvents).toEqual([]);
    for (const viewer of [host, alex, sam, drew]) {
      expect(seenBy(result.state, viewer)).toEqual(seenBy(before.state, viewer));
    }
  });

  it("refuses a Mood outside the fixed set", () => {
    const bogus = { type: "set-mood", mood: "smug" } as unknown as Intent;
    expect(attempt(midPrompt(), bogus, casey).rejection?.code).toBe("mood-invalid");
  });

  it("refuses a Mood between Rounds", () => {
    expect(attempt(room(), setMood("happy"), casey).rejection?.code).toBe("no-round");
  });

  it("is final once the Prompt ends: refused in the Mood Check-in and after it", () => {
    const checkingIn = run(midPrompt(), [setMood("happy"), casey], [reveal, host], [advance, host]);
    expect(viewFor(checkingIn.state, casey).stage?.checkIn?.status).toBe("open");
    const during = attempt(checkingIn, setMood("sad"), casey);
    expect(during.rejection?.code).toBe("prompt-over");
    expect(during.state).toBe(checkingIn.state);
    expect(attempt(checkingIn, setMood("sad"), drew).rejection?.code).toBe("prompt-over");
    const closed = run(checkingIn, [setMood("sad"), alex], [setMood("sad"), sam]);
    expect(attempt(closed, setMood("sad"), casey).rejection?.code).toBe("prompt-over");
    expect(viewFor(closed.state, casey).stage?.spectator).toEqual({ mood: "happy" });
  });

  it("isn't asked for by the Mood Check-in, and isn't in its tally", () => {
    const night = run(
      midPrompt(),
      [setMood("angry"), casey],
      [reveal, host],
      [advance, host],
      [setMood("happy"), alex],
      [setMood("happy"), sam],
    );
    const checkIn = viewFor(night.state, casey).stage!.checkIn!;
    if (checkIn.status !== "closed") throw new Error("the Check-in should have closed");
    expect(checkIn.tally.moods.angry).toBe(0);
    expect(checkIn.tally.noMood).toBe(0);
    expect(night.events.find((e) => e.type === "mood-check-in-closed")).toMatchObject({
      moods: { p1: "happy", p2: "happy" },
    });
  });

  it("starts each Prompt unset", () => {
    const first = run(midPrompt(), [setMood("angry"), casey], [reveal, host], [advance, host]);
    const closed = { ...first, state: tick(first.state, clock + 15_000).state };
    const next = run(closed, [advance, host]);
    expect(viewFor(next.state, casey).stage?.spectator).toEqual({ mood: null });
  });
});

describe("a Spectator's Mood in the Recap", () => {
  it("is recorded as a Spectator's once the Prompt ends, the last one each picked", () => {
    const night = run(
      midPrompt(),
      [setMood("amused"), casey],
      [setMood("thinking"), casey],
      [reveal, host],
      [advance, host],
    );
    expect(spectatorEvents(night)).toMatchObject([
      { promptId: expect.any(String), moods: { [personId(night, casey)]: "thinking" } },
    ]);
    expect(night.events.filter((e) => e.type === "mood-changed")).toEqual([]);
    expect(prompts(night)[0]!.spectatorMoods).toEqual([
      { personId: personId(night, casey), nickname: "Casey", mood: "thinking" },
    ]);
  });

  it("stays apart from the Moods of people Playing, in the Recap's Moods and end card", () => {
    const playingOnly: [Intent, Actor][] = [
      [setMood("sad"), alex],
      [reveal, host],
      [advance, host],
      [setMood("happy"), alex],
      [setMood("happy"), sam],
      [endRoom, host],
    ];
    const without = run(midPrompt(), ...playingOnly);
    const withSpectator = run(midPrompt(), [setMood("angry"), casey], ...playingOnly);
    const [a, b] = [without, withSpectator].map((n) => summarizeRecap(n.events, clock));
    const moodsOf = (s: typeof a) =>
      s!.rounds[0]!.prompts.map((p) => ({
        timelines: p.moods.timelines.map((t) => [t.nickname, t.changes.map((c) => c.mood)]),
        tally: p.moods.checkIn?.tally,
      }));
    expect(moodsOf(b)).toEqual(moodsOf(a));
    expect(b!.moodOverview.map((m) => m.moodChanges)).toEqual(
      a!.moodOverview.map((m) => m.moodChanges),
    );
    expect(endCard(b!).standout?.moods).toBe(endCard(a!).standout?.moods);
    expect(endCard(b!).cast.find((p) => p.nickname === "Casey")?.mood).toBeNull();
  });

  it("leaves a Playing person's Mood timeline as it was", () => {
    const night = run(
      midPrompt(),
      [setMood("amused"), alex],
      [setMood("angry"), casey],
      [setMood("thinking"), alex],
      [setMood("love"), casey],
    );
    const alexOnly = [["Alex", ["amused", "thinking"]]];
    const timelines = (n: Night) =>
      prompts(n)[0]!.moods.timelines.map((t) => [t.nickname, t.changes.map((c) => c.mood)]);
    expect(timelines(night)).toEqual(alexOnly);
    expect(timelines(run(night, [reveal, host], [advance, host]))).toEqual(alexOnly);
  });

  it("is left out of a Prompt no Spectator set one on", () => {
    const night = run(midPrompt(), [reveal, host], [advance, host]);
    expect(spectatorEvents(night)).toEqual([]);
    expect(prompts(night)[0]!.spectatorMoods).toEqual([]);
  });

  it("is kept when the Host ends the Room before the reveal", () => {
    const night = run(midPrompt(), [setMood("surprised"), casey], [endRoom, host]);
    expect(prompts(night)[0]!.spectatorMoods.map((m) => m.mood)).toEqual(["surprised"]);
  });

  it.each<[string, [Intent, Actor][]]>([
    ["after the reveal", [[reveal, host]]],
    [
      "in the Mood Check-in",
      [
        [reveal, host],
        [advance, host],
      ],
    ],
  ])("is recorded once when the Host ends the Room %s", (_when, steps) => {
    const night = run(midPrompt(), [setMood("love"), casey], ...steps, [endRoom, host]);
    expect(spectatorEvents(night)).toHaveLength(1);
  });

  it("is kept for a Spectator who is removed before the Prompt ends", () => {
    const night = midPrompt();
    const set = run(night, [setMood("amused"), casey]);
    const removed = run(
      set,
      [{ type: "remove-person", personId: personId(set, casey) }, host],
      [reveal, host],
      [advance, host],
    );
    expect(prompts(removed)[0]!.spectatorMoods.map((m) => m.nickname)).toEqual(["Casey"]);
  });

  it("starts empty for a Round stored before Spectators had Moods", () => {
    const night = midPrompt();
    const { spectatorMoods: _, ...round } = night.state.round!;
    const upgraded = { ...night, state: upgradeState({ ...night.state, round } as RoomState, 0) };
    const set = run(upgraded, [setMood("happy"), casey], [reveal, host], [advance, host]);
    expect(prompts(set)[0]!.spectatorMoods.map((m) => m.mood)).toEqual(["happy"]);
  });
});
