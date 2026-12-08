// What a visitor sees at the door of a Room, before joining: whose Room it is and whether a
// Round is under way, and nothing of what's happening inside it.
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

const addSpectrumRound = (texts: string[], surprise = false): Intent => ({
  type: "add-round",
  setup: { format: "spectrum" },
  prompts: texts.map((text) => ({ text, surprise })),
});
const startRound: Intent = { type: "start-round", hostPlaying: false };
const advance: Intent = { type: "advance" };

/** Jordan's Room in Planning: two Spectrum Rounds of one Prompt each, the second a Surprise. */
function plannedRoom(): RoomState {
  const created = createRoom({ hostSecret: HOST_SECRET, hostNickname: "Jordan", pin: "4821" }, 0);
  if ("rejection" in created) throw new Error(created.rejection.message);
  return run(
    created.state,
    [{ type: "claim-host", hostSecret: HOST_SECRET }, host],
    [addSpectrumRound(["Cats beat dogs"]), host],
    [addSpectrumRound(["A twist kept back"], true), host],
  );
}

/** The Room open, with Alex in as a Participant. */
function liveRoom(): RoomState {
  return run(
    plannedRoom(),
    [{ type: "open-room" }, host],
    [{ type: "join", nickname: "Alex" }, alex],
  );
}

describe("a visitor at the door of a Live Room", () => {
  it("is told whose Room it is", () => {
    expect(viewFor(liveRoom(), stranger).visitorHost).toBe("Jordan");
  });

  it("is told the Host's name from the Preview onwards, as on the poster", () => {
    expect(viewFor(plannedRoom(), stranger).visitorHost).toBe("Jordan");
  });

  it("isn't told the Host's name once in the Room, where the Waiting Room says it", () => {
    expect(viewFor(liveRoom(), alex).visitorHost).toBeNull();
    expect(viewFor(liveRoom(), host).visitorHost).toBeNull();
  });

  it("sees no Round under way before the Host starts one", () => {
    expect(viewFor(liveRoom(), stranger).roundUnderWay).toBeNull();
  });

  it("sees which Round is under way, and its Format", () => {
    const playing = run(liveRoom(), [startRound, host]);
    expect(viewFor(playing, stranger).roundUnderWay).toEqual({ number: 1, format: "spectrum" });
  });

  it("numbers the Round under way in the order the Rounds are played", () => {
    const between = run(
      liveRoom(),
      [startRound, host],
      [{ type: "lock-in", position: 4 }, alex],
      [advance, host],
      waitOutCheckIn,
      [advance, host],
    );
    expect(viewFor(between, stranger).roundUnderWay).toBeNull();
    const second = run(between, [startRound, host]);
    expect(viewFor(second, stranger).roundUnderWay).toEqual({ number: 2, format: "spectrum" });
  });

  it("is the only one told about the Round this way: people in the Room see the Stage", () => {
    const playing = run(liveRoom(), [startRound, host]);
    expect(viewFor(playing, alex).roundUnderWay).toBeNull();
    expect(viewFor(playing, host).roundUnderWay).toBeNull();
  });

  it("learns nothing of the Round itself: no Prompt, position or name reaches the door", () => {
    const playing = run(liveRoom(), [startRound, host], [{ type: "lock-in", position: 4 }, alex]);
    const view = viewFor(playing, stranger);
    const seen = JSON.stringify(view);
    expect(seen).not.toContain("Cats beat dogs");
    expect(seen).not.toContain("A twist kept back");
    expect(seen).not.toContain("Alex");
    expect(view.stage).toBeNull();
    expect(view.floor).toBeNull();
  });

  it("is sent exactly these fields, so nothing new reaches the door unnoticed", () => {
    const playing = run(liveRoom(), [startRound, host]);
    expect(Object.keys(viewFor(playing, stranger)).sort()).toEqual(
      [
        "phase",
        "you",
        "runsRoom",
        "coHost",
        "capacity",
        "spectatorCapacity",
        "waitingRoom",
        "lineup",
        "preview",
        "visitorHost",
        "roundUnderWay",
        "stage",
        "nextRoundId",
        "upNext",
        "roundsPlayed",
        "floor",
        "seesRecap",
        "expiresAt",
      ].sort(),
    );
  });

  it("only counts the people inside, never naming a Spectator", () => {
    const watched = run(liveRoom(), [{ type: "join", nickname: "Sam", as: "spectator" }, sam]);
    const view = viewFor(watched, stranger);
    expect(JSON.stringify(view)).not.toContain("Sam");
    expect(view.capacity.joined).toBe(1);
    expect(view.spectatorCapacity.joined).toBe(1);
    expect(view.waitingRoom).toBeNull();
  });
});
