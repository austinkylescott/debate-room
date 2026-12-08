// @vitest-environment jsdom
// Each Floor ring is drawn once, visibly (DESIGN.md, the Spark Rule). The Floor's nucleus
// leads: it rings the speaker, and the diagrams draw the speaker without one. A further holder
// is ringed where a diagram or seat draws them, or else on the Floor's strip beside the
// speaker; rows and lists drop the ring for anyone ringed above them. Everyone still reads
// "has the Floor" wherever the ring is dropped.
import { mount } from "@vue/test-utils";
import { defineComponent, h, type Component } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { floorMarks } from "../lib/electron";
import { provideFloorRings, useDiagramMarks, useRowMarks } from "../lib/floorRings";
import { settle } from "../lib/testing/jsdom";
import type { FloorView, StageView } from "../room/room";
import Electron from "./Electron.vue";
import FloorPanel from "./FloorPanel.vue";
import MiddleGroundAtoms from "./MiddleGroundAtoms.vue";
import SpectrumOrbit from "./SpectrumOrbit.vue";
import SurroundedStage from "./SurroundedStage.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const holder = (personId: string, nickname = personId) => ({
  personId,
  nickname,
  endsAt: null,
  durationSeconds: null,
  timeUp: false,
});
const floorOf = (...ids: string[]): FloorView => ({
  holders: ids.map((id) => holder(id)),
  raisedHands: [],
  timerSeconds: null,
});

/** Mounts a page that keeps one ring registry, as the Room page does. */
function page(render: () => ReturnType<typeof h>) {
  const Stage = defineComponent({ setup: () => render });
  const Room = defineComponent({
    setup() {
      provideFloorRings();
      return () => h(Stage);
    },
  });
  return mount(Room, { attachTo: document.body });
}

/** Every visible spark ring: the SVG ring and the row ring. */
const rings = () => [...document.querySelectorAll(".dr-atom-electron__speaking, .is-speaking")];
/** The rows ringed, by name. */
const ringedRows = (scope = "") =>
  [...document.querySelectorAll(`${scope} .dr-electron.is-speaking`)].map((e) =>
    e.getAttribute("title"),
  );

// Twenty people on Neutral: 13 seats on two rings, and a "+7" for the rest.
const people = Array.from({ length: 20 }, (_, i) => ({
  personId: `p${i + 1}`,
  nickname: `p${i + 1}`,
  position: 50,
}));
const orbit = (marks: (personId: string) => ReturnType<ReturnType<typeof floorMarks>>) =>
  h(SpectrumOrbit, {
    people,
    youId: "p1",
    yourPosition: 50,
    moods: {},
    marks,
    crossedNotch: null,
  });

describe("the Floor's rings on a full Spectrum orbit", () => {
  it("rings a seated holder on the orbit only, and a holder in the +N in the list only", async () => {
    const floor = floorOf("p2", "p20");
    page(() => orbit(floorMarks(floor)));
    await settle();

    expect(document.querySelectorAll(".dr-atom-electron__speaking")).toHaveLength(1);
    expect(ringedRows(".dr-orbit__list")).toEqual(["p20"]);
    const row = (name: string) =>
      [...document.querySelectorAll(".dr-orbit__list .dr-electron")].find(
        (e) => e.getAttribute("title") === name,
      )!;
    expect(row("p2").classList).not.toContain("is-speaking");
    expect(row("p2").textContent).toContain("has the Floor");
    expect(row("p20").textContent).toContain("has the Floor");
  });

  it("with the Floor's strip, rings a holder in the +N on the strip, not in the list", async () => {
    // p1 speaks at the nucleus, p2 is seated on the orbit, p20 is bundled into the "+7".
    const floor = floorOf("p1", "p2", "p20");
    page(() => {
      const marks = useDiagramMarks(() => floor);
      return h("div", [
        h(FloorPanel, { floor, youId: "p1", isHost: false, onStage: true }),
        orbit(marks.value),
      ]);
    });
    await settle();

    expect(rings()).toHaveLength(3);
    expect(document.querySelectorAll(".dr-floor__atom .dr-atom-electron__speaking")).toHaveLength(
      1,
    );
    expect(document.querySelectorAll(".dr-orbit .dr-atom-electron__speaking")).toHaveLength(1);
    expect(ringedRows(".dr-floor__also")).toEqual(["p20"]);
    expect(ringedRows(".dr-orbit__list")).toEqual([]);
  });
});

// Twelve on the first Side: nine seats round its atom, and a "+3" for p9, p10 and p11.
const sideOf12 = (marks: (personId: string) => ReturnType<ReturnType<typeof floorMarks>>) =>
  h(MiddleGroundAtoms, {
    middle: {
      sides: ["Cat people", "Dog people"],
      step: "choosing",
      choicesVisible: false,
      people: Array.from({ length: 12 }, (_, i) => ({
        personId: `p${i}`,
        nickname: `p${i}`,
        side: 0 as const,
        playing: true,
        chosen: false,
        inMiddle: null,
      })),
      yours: { side: 0, playing: true, inMiddle: null },
      summary: null,
    },
    moods: {},
    marks,
    peeking: false,
    youId: "p0",
  });

describe("the Floor's rings on Middle Ground's atoms", () => {
  it("rings a seated holder on the atom only, and a holder in the +N in the names only", async () => {
    // Someone Playing, not the Host: the names under the drawing are the only list they see.
    const floor = floorOf("p1", "p11");
    page(() => sideOf12(floorMarks(floor)));
    await settle();

    expect(document.querySelectorAll(".dr-atoms .dr-atom-electron__speaking")).toHaveLength(1);
    expect(ringedRows(".dr-mg__names")).toEqual(["p11"]);
    const name = (title: string) =>
      [...document.querySelectorAll(".dr-mg__names .dr-electron")].find(
        (e) => e.getAttribute("title") === title,
      )!;
    expect(name("p1").textContent).toContain("has the Floor");
  });
});

describe("the Floor's strip", () => {
  it("rings a second holder no diagram draws (a Host who isn't Playing) on the strip", async () => {
    const floor = floorOf("p1", "host");
    page(() => {
      const marks = useDiagramMarks(() => floor);
      const rowMarks = useRowMarks(() => marks.value);
      return h("div", [
        h(FloorPanel, { floor, youId: "p3", isHost: false, onStage: true }),
        orbit(marks.value),
        h(Electron, { class: "host-row", name: "host", layout: "row", ...rowMarks.value("host") }),
      ]);
    });
    await settle();

    expect(rings()).toHaveLength(2);
    expect(ringedRows(".dr-floor__also")).toEqual(["host"]);
    // The Host's row in the Room's list drops the ring, and still says so in words.
    const row = document.querySelector(".host-row")!;
    expect(row.classList).not.toContain("is-speaking");
    expect(row.textContent).toContain("has the Floor");
  });

  it("rings everyone between Rounds, where no diagram is drawn: the speaker and the rest", async () => {
    const floor = floorOf("p1", "p2", "p3");
    page(() => h(FloorPanel, { floor, youId: "p1", isHost: false }));
    await settle();

    expect(rings()).toHaveLength(3);
    expect(ringedRows(".dr-floor__also")).toEqual(["p2", "p3"]);
  });
});

describe("the nucleus leads", () => {
  it("useDiagramMarks drops the ring for the speaker the nucleus rings, and the hand for all", async () => {
    const floor: FloorView = {
      ...floorOf("p1", "p2"),
      raisedHands: [{ personId: "p3", nickname: "p3" }],
    };
    let marks!: ReturnType<typeof useDiagramMarks>;
    page(() => {
      marks = useDiagramMarks(() => floor);
      return h(FloorPanel, { floor, youId: "p9", isHost: false, onStage: true });
    });
    await settle();

    expect(marks.value("p1")).toMatchObject({ speaking: true, ringless: true, hand: null });
    expect(marks.value("p2").speaking).toBe(true);
    expect(marks.value("p2").ringless).toBeFalsy();
    expect(marks.value("p3").hand).toBeNull();
  });
});

describe("the Floor's rings on Surrounded", () => {
  const ref = (i: number) => ({ personId: `p${i}`, nickname: `p${i}` });
  const surrounded = {
    format: "surrounded",
    prompt: "Pineapple belongs on pizza",
    roundId: "r1",
    promptNumber: 1,
    promptCount: 3,
    playing: true,
    moods: {},
    checkIn: null,
    surrounded: {
      step: "exchange",
      center: ref(1),
      exchangeSeconds: 60,
      challengers: [2, 3, 4].map(ref),
      chair: { challenger: ref(2), startedAt: 0, endsAt: 60_000, votes: [], votesNeeded: 2 },
      cooldown: null,
      exchanges: [],
      summary: null,
    },
  } as unknown as Extract<StageView, { format: "surrounded" }>;

  /** Mounts the Stage with the Floor's strip in its slot, as the Room page does. */
  async function stageWith(floor: FloorView) {
    page(() =>
      h(
        SurroundedStage as Component,
        { stage: surrounded, isHost: false, personId: "p4", floor },
        {
          floor: ({ chairId }: { chairId: string | null }) =>
            h(FloorPanel, { floor, youId: "p4", isHost: false, onStage: true, chairId }),
        },
      ),
    );
    await settle();
  }
  /** Who the atom rings, by person. */
  const ringedOnAtom = () =>
    [...document.querySelectorAll(".dr-atoms [data-person-id]")]
      .filter((g) => g.querySelector(":scope > .dr-atom-electron__speaking"))
      .map((g) => g.getAttribute("data-person-id"));
  const nucleusRings = () =>
    document.querySelectorAll(".dr-floor__atom .dr-atom-electron__speaking").length;

  it("rings the Center at the Floor's nucleus and the Chair on the atom, once each", async () => {
    await stageWith(floorOf("p1", "p2"));

    expect(rings()).toHaveLength(2);
    expect(nucleusRings()).toBe(1);
    expect(ringedOnAtom()).toEqual(["p2"]);
    expect(ringedRows(".dr-floor__also")).toEqual([]);
  });

  it("names no second chip for the Chair on the strip, which the atom shows ringed once", async () => {
    await stageWith(floorOf("p1", "p2", "host"));

    expect(ringedOnAtom()).toEqual(["p2"]);
    expect(ringedRows(".dr-floor__also")).toEqual(["host"]);
    expect(document.querySelectorAll(".dr-floor__also li")).toHaveLength(1);
    expect(rings()).toHaveLength(3);
  });

  it("rings the Center on the atom when the Challenger in the Chair is the speaker", async () => {
    await stageWith(floorOf("p2", "p1"));

    expect(rings()).toHaveLength(2);
    expect(nucleusRings()).toBe(1);
    expect(ringedOnAtom()).toEqual(["p1"]);
    expect(ringedRows(".dr-floor__also")).toEqual([]);
  });

  it("rings a waiting Challenger who has the Floor on the shell, not on the strip", async () => {
    await stageWith(floorOf("p1", "p3"));

    expect(rings()).toHaveLength(2);
    expect(ringedOnAtom()).toEqual(["p3"]);
    expect(ringedRows(".dr-floor__also")).toEqual([]);
  });

  it("rings a holder the atom doesn't draw on the Floor's strip", async () => {
    // A Host who isn't Playing: neither the Center, the Chair nor a Challenger.
    await stageWith(floorOf("p1", "host"));

    expect(rings()).toHaveLength(2);
    expect(ringedOnAtom()).toEqual([]);
    expect(ringedRows(".dr-floor__also")).toEqual(["host"]);
  });
});
