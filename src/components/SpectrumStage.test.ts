// @vitest-environment jsdom
// The Spectrum Stage, the same picture before and after the reveal: the orbit with your
// position control right under it. Before the reveal someone Playing, a Spectator or someone
// who joined mid-Prompt sees only their own electron and who has locked in, never where; a
// Host or Co-Host who isn't Playing sees everyone dimmed on the orbit. After it, the Host
// gives the Floor from "Who to call on" in one tap, and those people are ringed on the orbit.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { provideFloorRings } from "../lib/floorRings";
import type { FloorView, StageView } from "../room/room";
import { type SpectrumPrompt, viewSpectrum } from "../room/spectrum";
import SpectrumStage from "./SpectrumStage.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const nicknames = new Map([
  ["ada", "Ada Lovelace"],
  ["linus", "Linus Torvalds"],
  ["grace", "Grace Hopper"],
  ["kiki", "Kiki Smith"],
]);

/** Ada at Strongly Disagree, Linus at Strongly Agree and Kiki (you) at Neutral locked in; Grace still deciding. */
function prompt(step: SpectrumPrompt["step"]): SpectrumPrompt {
  return {
    step,
    playing: ["ada", "linus", "grace", "kiki"],
    positions: {
      ada: { current: 0, locked: 0 },
      linus: { current: 100, locked: 100 },
      grace: { current: 75, locked: null },
      kiki: { current: step === "revealed" ? 25 : 50, locked: 50 },
    },
  };
}

type Viewer = "participant" | "spectator" | "host";

/** The Stage as the Room page mounts it, from the Room's own view function. */
async function stageFor(
  step: SpectrumPrompt["step"],
  viewer: Viewer,
  floor: FloorView | null = null,
) {
  const personId = viewer === "participant" ? "kiki" : viewer === "host" ? "robin" : "sam";
  const runsRoom = viewer === "host";
  const spectrum = viewSpectrum(
    prompt(step),
    {
      personId: viewer === "participant" ? personId : null,
      seesHidden: runsRoom,
      seesCallingAids: runsRoom,
    },
    nicknames,
  );
  const stage: StageView = {
    format: "spectrum",
    spectrum,
    roundId: "r1",
    prompt: { id: "p1", text: "Pineapple belongs on pizza", spicy: false },
    promptNumber: 1,
    promptCount: 2,
    hostPlaying: false,
    playing: viewer === "participant",
    moods: {},
    checkIn: null,
  };
  const sent: unknown[] = [];
  const Room = defineComponent({
    setup() {
      provideFloorRings();
      return () =>
        h(SpectrumStage, {
          stage: stage as Extract<StageView, { format: "spectrum" }>,
          isHost: runsRoom,
          personId,
          isSpectator: viewer === "spectator",
          floor,
          onSend: (intent: unknown) => sent.push(intent),
        });
    },
  });
  const wrapper = mount(Room, { attachTo: document.body });
  await settle();
  return { wrapper, sent };
}

/** Everything a screen reader or a curious DOM reader could find: text and every attribute. */
function everything(): string {
  const attributes = [...document.querySelectorAll("*")].flatMap((el) =>
    [...el.attributes].map((a) => a.value),
  );
  return [document.body.textContent ?? "", ...attributes].join("\n");
}

describe("before the reveal", () => {
  for (const viewer of ["participant", "spectator"] as const) {
    it(`shows a ${viewer} the orbit with no one else's position, count or order on it`, async () => {
      await stageFor("positioning", viewer);
      const orbit = document.querySelector(".dr-orbit")!;
      expect(orbit).not.toBeNull();
      // Only your own electron, and no counts beside the notch labels.
      const drawn = orbit.querySelectorAll(".dr-atom-electron");
      expect(drawn).toHaveLength(viewer === "participant" ? 1 : 0);
      expect(orbit.querySelectorAll(".dr-orbit__count")).toHaveLength(0);
      // No orbit buttons naming who's where.
      expect(orbit.querySelectorAll("button")).toHaveLength(0);
      const all = everything();
      for (const notch of ["Strongly Disagree", "Strongly Agree"]) {
        expect(all).not.toMatch(new RegExp(`\\d+ ${notch}`));
      }
      expect(all).not.toMatch(/Ada Lovelace[^\n]*(Disagree|Agree|Neutral)/);
      expect(all).not.toMatch(/Linus Torvalds[^\n]*(Disagree|Agree|Neutral)/);
      expect(document.body.textContent).toMatch(/(shows at|until) the reveal/);
      // Who has locked in, in Waiting Room order.
      expect(document.body.textContent).toContain("3 of 4");
    });
  }

  it("tells someone Playing that only they can see where they are, right under the control", async () => {
    await stageFor("positioning", "participant");
    const control = document.querySelector(".dr-orbit .spectrum")!;
    expect(control.textContent).toContain("Only you can see where you are");
    const thumb = control.querySelector('input[type="range"]')!;
    const described = thumb.getAttribute("aria-describedby") ?? "";
    expect(described).not.toBe("");
  });

  it("shows a Host who isn't Playing everyone dimmed on the orbit, not a staircase of names", async () => {
    await stageFor("positioning", "host");
    const orbit = document.querySelector(".dr-orbit")!;
    expect(orbit.querySelectorAll(".dr-atom-electron")).toHaveLength(4);
    expect(orbit.querySelectorAll(".dr-atom-electron__disc.is-peek")).toHaveLength(4);
    expect(document.querySelector(".track-labels")).toBeNull();
    expect(document.body.textContent).toContain("Only you can see this.");
  });
});

describe("after the reveal", () => {
  it("puts the move control right under the orbit, before its hint", async () => {
    await stageFor("revealed", "participant");
    const orbit = document.querySelector(".dr-orbit")!;
    const children = [...orbit.children];
    const drawing = children.findIndex((el) => el.matches(".dr-orbit__stage"));
    const control = children.findIndex((el) => el.matches(".spectrum"));
    const hint = children.findIndex((el) => el.matches(".dr-orbit__hint"));
    expect(control).toBe(drawing + 1);
    expect(hint).toBeGreaterThan(control);
  });

  it("lets the Host give the Floor from Who to call on in one tap", async () => {
    const { wrapper, sent } = await stageFor("revealed", "host");
    // Kiki changed her mind (Neutral to Disagree); Ada and Linus are furthest apart.
    const give = wrapper.find('button[aria-label="Give the Floor to Kiki Smith"]');
    expect(give.exists()).toBe(true);
    await give.trigger("click");
    expect(sent).toEqual([{ type: "give-floor", personId: "kiki" }]);
  });

  it("rings the people to call on, in ink, on the orbit", async () => {
    await stageFor("revealed", "host");
    expect(document.querySelectorAll(".dr-orbit .dr-atom-electron__called")).toHaveLength(3);
  });

  it("says who already has the Floor instead of offering it again", async () => {
    const floor: FloorView = {
      holders: [
        {
          personId: "ada",
          nickname: "Ada Lovelace",
          endsAt: null,
          durationSeconds: null,
          timeUp: false,
        },
      ],
      raisedHands: [],
      timerSeconds: null,
    };
    const { wrapper } = await stageFor("revealed", "host", floor);
    expect(wrapper.find('button[aria-label="Give the Floor to Ada Lovelace"]').exists()).toBe(
      false,
    );
    expect(wrapper.find(".dr-call-on").text()).toContain("Has the Floor");
  });
});
