// @vitest-environment jsdom
// Each Floor ring is drawn once (DESIGN.md, the Spark Rule): a holder the orbit seats is ringed
// on the orbit and not again in the list below it; a holder bundled into the "+N" electron
// isn't drawn on the orbit, so the list rings them. Both still read "has the Floor".
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { floorMarks } from "../lib/electron";
import { provideFloorRings } from "../lib/floorRings";
import type { FloorView } from "../room/room";
import SpectrumOrbit from "./SpectrumOrbit.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

// Twenty people on Neutral: 13 seats on two rings, and a "+7" for the rest.
const people = Array.from({ length: 20 }, (_, i) => ({
  personId: `p${i + 1}`,
  nickname: `Person ${i + 1}`,
  position: 50,
}));
const SEATED = "p2";
const BUNDLED = "p20";

function stage() {
  const floor = {
    holders: [SEATED, BUNDLED].map((personId) => ({ personId })),
    raisedHands: [],
  } as unknown as FloorView;
  const Room = defineComponent({
    setup() {
      provideFloorRings();
      return () =>
        h(SpectrumOrbit, {
          people,
          youId: "p1",
          yourPosition: 50,
          moods: {},
          marks: floorMarks(floor),
          crossedNotch: null,
        });
    },
  });
  return mount(Room, { attachTo: document.body });
}

/** The list row for someone, by name. */
function row(wrapper: ReturnType<typeof stage>, nickname: string) {
  return wrapper
    .findAll(".dr-orbit__list .dr-electron")
    .find((e) => e.attributes("title") === nickname)!;
}

describe("the Floor's rings on a full Spectrum orbit", () => {
  it("rings a seated holder on the orbit only, and a holder in the +N in the list only", async () => {
    const wrapper = stage();
    await wrapper.vm.$nextTick();

    expect(wrapper.findAll(".dr-atom-electron__speaking")).toHaveLength(1);
    const ringedRows = wrapper.findAll(".dr-orbit__list .dr-electron.is-speaking");
    expect(ringedRows.map((e) => e.attributes("title"))).toEqual(["Person 20"]);

    expect(row(wrapper, "Person 2").classes()).not.toContain("is-speaking");
    expect(row(wrapper, "Person 2").text()).toContain("has the Floor");
    expect(row(wrapper, "Person 20").text()).toContain("has the Floor");
  });
});
