// @vitest-environment jsdom
// The Preview, the night's poster: it says what a Debate Room is and who's hosting, that
// the page opens by itself, and bills each Round with its Format explained, while
// Surprise Prompts are only counted, never shown.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { PreviewRound } from "../room/lineup";
import LineupPreview from "./LineupPreview.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const tonight: PreviewRound[] = [
  {
    id: "r1",
    setup: { format: "spectrum" },
    prompts: [
      { id: "a", surprise: false, text: "Pineapple belongs on pizza" },
      { id: "b", surprise: true },
    ],
  },
  {
    id: "r2",
    setup: { format: "middle-ground", sides: ["Cat people", "Dog people"] },
    prompts: [{ id: "c", surprise: true }],
  },
  { id: "r3", setup: { format: "surrounded" }, prompts: [] },
];

function poster(rounds: PreviewRound[] = tonight, host: string | null = "Robin") {
  return mount(LineupPreview, { props: { rounds, host }, attachTo: document.body });
}

/** What a screen reader would name an element: its text, minus anything hidden from it. */
function accessibleText(el: Element) {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll("[aria-hidden=true]").forEach((n) => n.remove());
  return copy.textContent?.replace(/\s+/g, " ").trim();
}

describe("the Preview", () => {
  it("says the Room isn't open yet, and that the page watches for the Host to open it", () => {
    const wrapper = poster();
    expect(wrapper.get("h1").text()).toBe("This Room isn't open yet");
    expect(wrapper.text()).toContain("Watching for the Host to open the Room…");
    expect(wrapper.text()).toContain(
      "It lets you in by itself: pick a nickname when the Room opens.",
    );
    expect(wrapper.text()).not.toContain("Planning");
  });

  it("names Debate Room and the Host", () => {
    const text = poster().text();
    expect(text).toContain("Robin is hosting a Debate Room");
  });

  it("still explains the night when it can't name the Host", () => {
    const text = poster(tonight, null).text();
    expect(text).toContain("This is a Debate Room");
    expect(text).not.toContain("null");
  });

  it("gives the Lineup's heading a clean name, with the count beside it", () => {
    const wrapper = poster();
    const heading = wrapper.findAll("h2").find((h) => h.text().startsWith("The Lineup"))!;
    expect(accessibleText(heading.element)).toBe("The Lineup");
    expect(wrapper.get(".dr-bill__count").text()).toBe("3 Rounds");
    expect(wrapper.get(".dr-bill__surprises").text()).toBe("2 Surprises tonight");
  });

  it("bills each Round with its number, its Format and what the Format is", () => {
    const wrapper = poster();
    const titles = wrapper.findAll("h3").map((h) => accessibleText(h.element));
    expect(titles).toEqual(["Round 1: Spectrum", "Round 2: Middle Ground", "Round 3: Surrounded"]);
    expect(wrapper.text()).toContain("from Strongly Disagree to Strongly Agree");
    expect(wrapper.text()).toContain("step into the middle");
    expect(wrapper.text()).toContain("Challengers take the Chair");
  });

  it("pairs Middle Ground's Sides", () => {
    const sides = poster().get(".dr-bill__sides");
    expect(accessibleText(sides.element)).toBe("Cat people vs Dog people");
  });

  it("shows open Prompts and veils Surprise Prompts without a word of them", () => {
    const wrapper = poster();
    expect(wrapper.text()).toContain("Pineapple belongs on pizza");
    const sealed = wrapper.findAll(".dr-bill__prompt.is-surprise");
    expect(sealed).toHaveLength(2);
    for (const row of [...sealed, wrapper.get(".dr-bill__surprises")]) {
      expect(row.find(".dr-glyph--veiled").exists()).toBe(true);
    }
    for (const row of sealed) {
      expect(accessibleText(row.element)).toBe("Surprise Prompt, revealed when it's played");
    }
  });

  it("counts one Round and one Surprise in the singular, and leaves out no Surprises", () => {
    const one: PreviewRound[] = [
      { id: "r1", setup: { format: "spectrum" }, prompts: [{ id: "a", surprise: true }] },
    ];
    expect(poster(one).get(".dr-bill__count").text()).toBe("1 Round");
    expect(poster(one).get(".dr-bill__surprises").text()).toBe("1 Surprise tonight");
    const none: PreviewRound[] = [
      {
        id: "r1",
        setup: { format: "spectrum" },
        prompts: [{ id: "a", surprise: false, text: "A" }],
      },
    ];
    expect(poster(none).text()).not.toContain("Surprise");
  });

  it("says the Host hasn't planned any Rounds, without counting zero", () => {
    const text = poster([]).text();
    expect(text).toContain("The Host hasn't planned any Rounds yet.");
    expect(text).not.toContain("0 Rounds");
  });
});
