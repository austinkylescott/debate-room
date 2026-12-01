// @vitest-environment jsdom
// A Round in the Lineup editor: editing a Prompt swaps its row for a field and hands
// focus back to Edit; Sides and the Exchange timer check themselves before saving.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { Round, RoundSetup } from "../room/lineup";
import RoundCard from "./RoundCard.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function card(setup: RoundSetup = { format: "spectrum" }) {
  const round: Round = {
    id: "r1",
    setup,
    prompts: [
      { id: "a", text: "Pineapple belongs on pizza", surprise: false },
      { id: "b", text: "Cats are better than dogs", surprise: false },
    ],
  };
  return mount(RoundCard, {
    props: { round, index: 0, count: 1, people: [] },
    attachTo: document.body,
  });
}

const editButton = (n: number) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].filter(
    (b) => b.textContent?.trim() === "Edit",
  )[n]!;
const rowField = () => document.querySelector<HTMLInputElement>(".rename-row input")!;
const rowButton = (text: string) =>
  [...document.querySelectorAll<HTMLButtonElement>(".rename-row button")].find(
    (b) => b.textContent?.trim() === text,
  )!;
const labelled = (label: string) => {
  const el = [...document.querySelectorAll("label")].find((l) => l.textContent?.trim() === label);
  return document.getElementById(el!.getAttribute("for")!) as HTMLInputElement;
};
function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
const change = (input: HTMLInputElement) =>
  input.dispatchEvent(new Event("change", { bubbles: true }));

describe("editing a Prompt", () => {
  it("puts focus on the Prompt's field, and back on its Edit on Cancel", async () => {
    card();
    editButton(1).click();
    await settle();
    expect(document.activeElement).toBe(rowField());
    expect(rowField().value).toBe("Cats are better than dogs");

    rowButton("Cancel").click();
    await settle();
    expect(document.activeElement).toBe(editButton(1));
  });

  it("goes back to Edit on Escape", async () => {
    card();
    editButton(0).click();
    await settle();
    rowField().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(document.querySelector(".rename-row")).toBeNull();
    expect(document.activeElement).toBe(editButton(0));
  });

  it("saves the new text and goes back to Edit", async () => {
    const wrapper = card();
    editButton(0).click();
    await settle();
    type(rowField(), "Pineapple is fine");
    rowButton("Save").click();
    await settle();
    expect(wrapper.emitted("send")).toEqual([
      [
        {
          type: "edit-prompt",
          roundId: "r1",
          promptId: "a",
          text: "Pineapple is fine",
          surprise: false,
        },
      ],
    ]);
    expect(document.activeElement).toBe(editButton(0));
  });

  it("keeps a blank Prompt open with its own words, on the focused field", async () => {
    const wrapper = card();
    editButton(0).click();
    await settle();
    type(rowField(), " ");
    rowButton("Save").click();
    await settle();
    expect(wrapper.emitted("send")).toBeUndefined();
    expect(rowField().getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelector(".field__error")?.textContent).toContain("Write the Prompt");
    expect(document.activeElement).toBe(rowField());
  });
});

describe("a Round's own settings", () => {
  it("doesn't save a blank Side, and says so on it", async () => {
    const wrapper = card({ format: "middle-ground", sides: ["Yes", "No"] });
    const side = labelled("Side 2");
    type(side, "");
    change(side);
    await settle();
    expect(wrapper.emitted("send")).toBeUndefined();
    expect(side.getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelector(".field__error")?.textContent).toContain("Give this Side a name");
  });

  it("saves a renamed Side", async () => {
    const wrapper = card({ format: "middle-ground", sides: ["Yes", "No"] });
    const side = labelled("Side 2");
    type(side, "Never");
    change(side);
    await settle();
    expect(wrapper.emitted("send")).toEqual([
      [
        {
          type: "set-round-setup",
          roundId: "r1",
          setup: { format: "middle-ground", sides: ["Yes", "Never"] },
        },
      ],
    ]);
  });

  it.each(["", "5", "601", "17"])("doesn't save an Exchange timer of %s seconds", async (s) => {
    const wrapper = card({ format: "surrounded", centerId: null, exchangeSeconds: 120 });
    const timer = labelled("Exchange timer (seconds)");
    type(timer, s);
    change(timer);
    await settle();
    expect(wrapper.emitted("send")).toBeUndefined();
    expect(document.querySelector(".field__error")?.textContent).toContain(
      "Pick 15 to 600 seconds, in steps of 5.",
    );
  });

  it("saves an Exchange timer in range", async () => {
    const wrapper = card({ format: "surrounded", centerId: null, exchangeSeconds: 120 });
    const timer = labelled("Exchange timer (seconds)");
    type(timer, "90");
    change(timer);
    await settle();
    expect(wrapper.emitted("send")?.[0]?.[0]).toMatchObject({
      setup: { format: "surrounded", exchangeSeconds: 90 },
    });
  });
});
