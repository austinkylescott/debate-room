// What everyone in the Room is told between Rounds: which Round is up next and its Format,
// and how many Rounds have been played, and nothing of the Round itself.
import { describe, expect, it } from "vite-plus/test";
import { CHECK_IN_MS } from "./mood";
import { apply, createRoom, type Actor, type Intent, type RoomState, tick, viewFor } from "./room";

const HOST_SECRET = "host-secret-123";
const host: Actor = { token: "host-device" };
const alex: Actor = { token: "alex-device" };
const sam: Actor = { token: "sam-device" };
const stranger: Actor = { token: "stranger-device" };

let clock = 10_000;
const waitOutCheckIn = "wait-out-check-in";
type Step = [Intent, Actor] | typeof waitOutCheckIn;

/** Applies intents in order, failing loudly if any is rejected. */
function run(state: RoomState, ...steps: Step[]): RoomState {
  return steps.reduce((current, step, i) => {
    if (step === waitOutCheckIn) {
      clock += CHECK_IN_MS;
      return tick(current, clock).state;
    }
    clock += 1;
    const [intent, actor] = step;
    const result = apply(current, intent, actor, clock);
    if (result.rejection) throw new Error(`step ${i} rejected: ${result.rejection.message}`);
    return result.state;
  }, state);
}

const startRound: Intent = { type: "start-round", hostPlaying: false };
const advance: Intent = { type: "advance" };

/**
 * Jordan's Room, open: a Spectrum Round, then a Middle Ground Round whose only Prompt is a
 * Surprise. Alex is a Participant and Sam a Spectator.
 */
function liveRoom(): RoomState {
  const created = createRoom({ hostSecret: HOST_SECRET, hostNickname: "Jordan", pin: "4821" }, 0);
  if ("rejection" in created) throw new Error(created.rejection.message);
  return run(
    created.state,
    [{ type: "claim-host", hostSecret: HOST_SECRET }, host],
    [
      {
        type: "add-round",
        setup: { format: "spectrum" },
        prompts: [{ text: "Cats beat dogs", surprise: false }],
      },
      host,
    ],
    [
      {
        type: "add-round",
        setup: { format: "middle-ground", sides: ["Tea", "Coffee"] },
        prompts: [{ text: "A twist kept back", surprise: true }],
      },
      host,
    ],
    [{ type: "open-room" }, host],
    [{ type: "join", nickname: "Alex" }, alex],
    [{ type: "join", nickname: "Sam", as: "spectator" }, sam],
  );
}

/** The first Round played through, back in the Waiting Room. */
function afterRoundOne(): RoomState {
  return run(
    liveRoom(),
    [startRound, host],
    [{ type: "lock-in", position: 4 }, alex],
    [advance, host],
    waitOutCheckIn,
    [advance, host],
  );
}

describe("the Waiting Room between Rounds", () => {
  it("tells every role which Round is up next, and its Format", () => {
    for (const person of [host, alex, sam]) {
      expect(viewFor(liveRoom(), person).upNext).toEqual({ number: 1, format: "spectrum" });
    }
  });

  it("moves on to the next Round once one has been played", () => {
    const between = afterRoundOne();
    expect(viewFor(between, alex).upNext).toEqual({ number: 2, format: "middle-ground" });
    expect(viewFor(between, alex).roundsPlayed).toBe(1);
  });

  it("counts no Rounds played before the first", () => {
    expect(viewFor(liveRoom(), sam).roundsPlayed).toBe(0);
  });

  it("says nothing is up next once every Round in the Lineup has been played", () => {
    const done = run(afterRoundOne(), [
      { type: "remove-round", roundId: viewFor(afterRoundOne(), host).nextRoundId ?? "" },
      host,
    ]);
    expect(viewFor(done, alex).upNext).toBeNull();
    expect(viewFor(done, alex).roundsPlayed).toBe(1);
  });

  it("tells nobody what's up next while a Round is being played: the Stage shows it", () => {
    const playing = run(liveRoom(), [startRound, host]);
    expect(viewFor(playing, alex).upNext).toBeNull();
  });

  it("numbers the next Round in the order Rounds are played, even after the Lineup is reordered", () => {
    const added = run(afterRoundOne(), [
      {
        type: "add-round",
        setup: { format: "surrounded", centerId: null, exchangeSeconds: 90 },
        prompts: [{ text: "Moved to the top", surprise: false }],
      },
      host,
    ]);
    const movedId = viewFor(added, host).lineup?.at(-1)?.id ?? "";
    const reordered = run(added, [{ type: "move-round", roundId: movedId, toIndex: 0 }, host]);
    for (const person of [host, alex, sam]) {
      expect(viewFor(reordered, person).upNext).toEqual({ number: 2, format: "surrounded" });
    }
  });

  it("gives away nothing of the next Round but its number and Format, to anyone not running the Room", () => {
    for (const person of [alex, sam, stranger]) {
      const seen = JSON.stringify(viewFor(afterRoundOne(), person));
      expect(seen).not.toContain("A twist kept back");
      expect(seen).not.toContain('"surprise"');
      expect(seen).not.toContain("Coffee");
      expect(seen).not.toContain('"Tea"');
    }
  });

  it("tells a visitor at the door nothing about what's up next", () => {
    expect(viewFor(liveRoom(), stranger).upNext).toBeNull();
    expect(viewFor(liveRoom(), stranger).roundsPlayed).toBe(0);
  });
});
