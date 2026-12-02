// @vitest-environment jsdom
// A Round in the Lineup editor: each Prompt's actions sit in a menu that names the Prompt;
// editing swaps its row for a field and hands focus back to the menu; picking Prompts marks
// the ones already added; Sides and the Exchange timer check themselves before saving.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { Round, RoundSetup } from "../room/lineup";
import RoundCard from "./RoundCard.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const PROMPTS = ["Pineapple belongs on pizza", "Cats are better than dogs"];

function card(setup: RoundSetup = { format: "spectrum" }, surprise = false) {
  const round: Round = {
    id: "r1",
    setup,
    prompts: [
      { id: "a", text: PROMPTS[0]!, surprise },
      { id: "b", text: PROMPTS[1]!, surprise: false },
    ],
  };
  return mount(RoundCard, {
    props: { round, index: 0, count: 1, people: [] },
    attachTo: document.body,
  });
}

const editButton = (n: number) =>
  document.querySelector<HTMLElement>(`[aria-label="Actions for “${PROMPTS[n]}”"]`)!;
const ITEMS = '[role="menuitem"], [role="menuitemcheckbox"]';
const menuItems = () =>
  [...document.querySelectorAll<HTMLElement>(ITEMS)].map((item) => item.getAttribute("aria-label"));
async function choose(n: number, action: string) {
  editButton(n).click();
  await settle();
  const item = [...document.querySelectorAll<HTMLElement>(ITEMS)].find((i) =>
    i.getAttribute("aria-label")?.startsWith(action),
  )!;
  item.click();
  await settle();
  await settle();
}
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

describe("a Prompt's actions", () => {
  it("name the Prompt they act on, and offer only the moves it can make", async () => {
    card();
    editButton(0).click();
    await settle();
    expect(menuItems()).toEqual([
      `Move down “${PROMPTS[0]}”`,
      `Edit “${PROMPTS[0]}”`,
      `Surprise Prompt “${PROMPTS[0]}”`,
      `Remove “${PROMPTS[0]}”`,
    ]);
  });

  it("moves a Prompt up", async () => {
    const wrapper = card();
    await choose(1, "Move up");
    expect(wrapper.emitted("send")).toEqual([
      [{ type: "move-prompt", roundId: "r1", promptId: "b", toIndex: 0 }],
    ]);
  });

  it("marks a Prompt as a Surprise, and says so on its row", async () => {
    const wrapper = card();
    expect(document.querySelector('[data-prompt-id="a"]')?.textContent).not.toContain("Surprise");
    await choose(0, "Surprise Prompt");
    expect(wrapper.emitted("send")?.[0]?.[0]).toEqual({
      type: "edit-prompt",
      roundId: "r1",
      promptId: "a",
      text: PROMPTS[0],
      surprise: true,
    });
    document.body.innerHTML = "";
    card(undefined, true);
    expect(document.querySelector('[data-prompt-id="a"]')?.textContent).toContain("Surprise");
  });
});

describe("a Round's actions", () => {
  it("offer to remove the Round, named by its number", async () => {
    card();
    document.querySelector<HTMLElement>('[aria-label="Actions for Round 1"]')!.click();
    await settle();
    expect(menuItems()).toEqual(["Remove Round 1…"]);
  });
});

describe("picking Prompts", () => {
  it("is its own step, marking the Prompts already in the Round as Added", async () => {
    card();
    [...document.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent?.trim() === "Pick Prompts")!
      .click();
    await settle();
    expect(document.activeElement?.textContent).toContain("Add Prompts to Round 1");
    const row = [...document.querySelectorAll<HTMLElement>(".choice")].find((r) =>
      r.textContent?.includes(PROMPTS[0]!),
    )!;
    expect(row.textContent).toContain("Added");
    expect(row.querySelector('[role="checkbox"]')?.hasAttribute("data-disabled")).toBe(true);
  });

  it("hands focus back to Pick Prompts on Done", async () => {
    card();
    const pick = () =>
      [...document.querySelectorAll<HTMLButtonElement>("button")].find(
        (b) => b.textContent?.trim() === "Pick Prompts",
      );
    pick()!.click();
    await settle();
    [...document.querySelectorAll<HTMLButtonElement>(".dr-add-bar button")]
      .find((b) => b.textContent?.trim() === "Done")!
      .click();
    await settle();
    expect(document.querySelector(".dr-picker")).toBeNull();
    expect(document.activeElement).toBe(pick());
  });

  it("keeps the add button in a bar that counts what's picked", async () => {
    const wrapper = card();
    [...document.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent?.trim() === "Pick Prompts")!
      .click();
    await settle();
    const bar = () => document.querySelector<HTMLElement>(".dr-add-bar")!;
    const add = () => bar().querySelector<HTMLButtonElement>("button[type=submit]")!;
    expect(add().disabled).toBe(true);
    expect(add().textContent?.replace(/\s+/g, " ").trim()).toBe("Add Prompts");
    const open = [...document.querySelectorAll<HTMLElement>(".choice")].filter(
      (r) => !r.textContent?.includes("Added"),
    );
    open[0]!.querySelector<HTMLElement>('[role="checkbox"]')!.click();
    await settle();
    open[1]!.querySelector<HTMLElement>('[role="checkbox"]')!.click();
    await settle();
    expect(add().textContent?.replace(/\s+/g, " ").trim()).toBe("Add 2 Prompts");
    add().click();
    await settle();
    expect(wrapper.emitted("send")?.[0]?.[0]).toMatchObject({ type: "add-prompts", roundId: "r1" });
  });
});

describe("editing a Prompt", () => {
  it("puts focus on the Prompt's field, and back on its actions on Cancel", async () => {
    card();
    await choose(1, "Edit");
    expect(document.activeElement).toBe(rowField());
    expect(rowField().value).toBe("Cats are better than dogs");

    rowButton("Cancel").click();
    await settle();
    expect(document.activeElement).toBe(editButton(1));
  });

  it("goes back to its actions on Escape", async () => {
    card();
    await choose(0, "Edit");
    rowField().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(document.querySelector(".rename-row")).toBeNull();
    expect(document.activeElement).toBe(editButton(0));
  });

  it("saves the new text and goes back to its actions", async () => {
    const wrapper = card();
    await choose(0, "Edit");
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
    await choose(0, "Edit");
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
