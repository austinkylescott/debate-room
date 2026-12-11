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
import tagCss from "../styles/components/tag.css?raw";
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

/** Where everyone else stands: Ada at Strongly Disagree, Linus at Strongly Agree, Grace deciding. */
const SPREAD = { ada: 0, linus: 100, grace: 75 };
/** The same people, locked in or not as before, somewhere else entirely. */
const OTHER_SPREAD = { ada: 100, linus: 25, grace: 0 };

/** Kiki is locked in at Neutral; the others stand where `spread` puts them. */
function prompt(step: SpectrumPrompt["step"], spread = SPREAD): SpectrumPrompt {
  return {
    step,
    playing: ["ada", "linus", "grace", "kiki"],
    positions: {
      ada: { current: spread.ada, locked: spread.ada },
      linus: { current: spread.linus, locked: spread.linus },
      grace: { current: spread.grace, locked: null },
      kiki: { current: step === "revealed" ? 25 : 50, locked: 50 },
    },
  };
}

/**
 * Who's looking, as the Room page mounts the Stage for them (`round.ts` builds their view):
 * their person id, whether they run the Room (Host or Co-Host, `isHost` on the page) and
 * whether they're Playing this Prompt.
 */
const VIEWERS = {
  participant: { personId: "kiki", runsRoom: false, playing: true, spectator: false },
  spectator: { personId: "sam", runsRoom: false, playing: false, spectator: true },
  /** Joined mid-Prompt: in the Room, not Playing this Prompt, so not in its positions. */
  joiner: { personId: "jo", runsRoom: false, playing: false, spectator: false },
  "host-playing": { personId: "kiki", runsRoom: true, playing: true, spectator: false },
  /** The Host, not Playing. */
  host: { personId: "robin", runsRoom: true, playing: false, spectator: false },
  "co-host": { personId: "cora", runsRoom: true, playing: false, spectator: false },
} as const;

type Viewer = keyof typeof VIEWERS;

/** The Stage as the Room page mounts it, from the Room's own view function. */
async function stageFor(
  step: SpectrumPrompt["step"],
  viewer: Viewer,
  floor: FloorView | null = null,
  spread = SPREAD,
) {
  const { personId, runsRoom, playing, spectator } = VIEWERS[viewer];
  const spectrum = viewSpectrum(
    prompt(step, spread),
    {
      personId: playing ? personId : null,
      seesHidden: !playing && runsRoom,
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
    hostPlaying: viewer === "host-playing",
    playing,
    moods: {},
    checkIn: null,
    spectator: null,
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
          isSpectator: spectator,
          floor,
          onSend: (intent: unknown) => sent.push(intent),
        });
    },
  });
  const wrapper = mount(Room, { attachTo: document.body });
  await settle();
  return { wrapper, sent };
}

/** Attributes that carry generated ids, which differ from one mount to the next. */
const GENERATED = /^(id|for|aria-describedby|aria-labelledby|aria-controls|aria-owns)$/;

/** The orbit as a reader could see it: its markup, with generated ids set aside. */
function orbitMarkup(): string {
  const orbit = document.querySelector(".dr-orbit")!.cloneNode(true) as Element;
  for (const el of [orbit, ...orbit.querySelectorAll("*")]) {
    for (const attr of el.attributes) {
      if (GENERATED.test(attr.name)) el.setAttribute(attr.name, "generated");
    }
  }
  return orbit.outerHTML;
}

/** Every attribute value on the page (accessible names included), generated ids set aside. */
function attributes(): string[] {
  return [...document.querySelectorAll("*")].flatMap((el) =>
    [...el.attributes].filter((a) => !GENERATED.test(a.name)).map((a) => `${a.name}=${a.value}`),
  );
}

describe("before the reveal", () => {
  const hidden: Viewer[] = ["participant", "spectator", "joiner", "host-playing"];

  for (const viewer of hidden) {
    it(`shows a ${viewer} the orbit with only their own electron, no counts and no orbits to open`, async () => {
      await stageFor("positioning", viewer);
      const orbit = document.querySelector(".dr-orbit")!;
      const own = VIEWERS[viewer].playing ? 1 : 0;
      expect(orbit.querySelectorAll(".dr-atom-electron")).toHaveLength(own);
      expect(orbit.querySelectorAll(".dr-orbit__count")).toHaveLength(0);
      expect(orbit.querySelectorAll("button")).toHaveLength(0);
      // No one else is named anywhere in the drawing, its text or its attributes.
      const inOrbit = [
        orbit.textContent ?? "",
        ...[orbit, ...orbit.querySelectorAll("*")].flatMap((el) =>
          [...el.attributes].map((a) => a.value),
        ),
      ].join("\n");
      for (const name of ["Ada Lovelace", "Linus Torvalds", "Grace Hopper", "AL", "LT", "GH"]) {
        expect(inOrbit).not.toContain(name);
      }
      // Who has locked in, never where.
      expect(document.body.textContent).toContain("3 of 4");
    });

    it(`gives a ${viewer} the same page wherever everyone else stands`, async () => {
      const { wrapper } = await stageFor("positioning", viewer);
      const markup = orbitMarkup();
      const attrs = attributes();
      const text = document.body.textContent;
      wrapper.unmount();
      document.body.innerHTML = "";

      await stageFor("positioning", viewer, null, OTHER_SPREAD);
      expect(orbitMarkup()).toBe(markup);
      expect(attributes()).toEqual(attrs);
      expect(document.body.textContent).toBe(text);
    });
  }

  it("opens with its Format and place as a sentence-case line, not an eyebrow", async () => {
    await stageFor("positioning", "participant");
    expect(document.querySelector(".eyebrow")).toBeNull();
    expect(document.querySelector(".dr-stage-meta")?.textContent?.trim()).toMatch(
      /^Spectrum · Prompt \d+ of \d+$/,
    );
  });

  it("marks who has locked in with a neutral pill, never the Agree pole's gold", async () => {
    await stageFor("positioning", "participant");
    const pill = [...document.querySelectorAll(".tag")].find((t) => t.textContent === "Locked in");
    expect(pill).toBeDefined();
    expect(tagCss).toMatch(/\n\.tag \{[^}]*background: transparent;[^}]*color: var\(--ink\)/);
    expect(tagCss.match(/\n\.tag \{[^}]*\}/)?.[0]).not.toMatch(/mustard|agree/);
  });

  it("tells someone Playing their place stays hidden, as the control's description", async () => {
    await stageFor("positioning", "participant");
    const thumb = document.querySelector('.dr-orbit .spectrum input[type="range"]')!;
    const ids = (thumb.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    const described = ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
    expect(described).toContain("Your place stays hidden until the reveal.");
  });

  for (const viewer of ["host", "co-host"] as const) {
    it(`shows a ${viewer} who isn't Playing everyone dimmed on the orbit, not a staircase of names`, async () => {
      await stageFor("positioning", viewer);
      const orbit = document.querySelector(".dr-orbit")!;
      expect(orbit.querySelectorAll(".dr-atom-electron")).toHaveLength(4);
      expect(orbit.querySelectorAll(".dr-atom-electron__disc.is-peek")).toHaveLength(4);
      expect(document.querySelector(".track-labels")).toBeNull();
      expect(document.body.textContent).toContain("Only you can see this.");
    });
  }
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

  it("reads your position one way, in ink, once revealed: the notch's star and the thumb", async () => {
    await stageFor("positioning", "participant");
    // While you place it, your notch's star is the spark.
    expect(document.querySelectorAll(".dr-orbit__star")).toHaveLength(1);
    expect(document.querySelectorAll(".dr-orbit__star.is-revealed")).toHaveLength(0);
    expect(document.querySelector(".spectrum.is-revealed")).toBeNull();
    document.body.innerHTML = "";
    await stageFor("revealed", "participant");
    expect(document.querySelectorAll(".dr-orbit__star.is-revealed")).toHaveLength(1);
    expect(document.querySelector(".spectrum.is-revealed")).not.toBeNull();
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
