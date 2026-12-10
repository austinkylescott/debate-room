// @vitest-environment jsdom
// Picking Prompts for a Round: focus stays in the step after adding, a Prompt already in
// the Round can't be written in again, and saved Prompts say when they're Added.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { customPrompts } from "../lib/customPrompts";
import PromptPicker from "./PromptPicker.vue";

beforeEach(() => {
  customPrompts.value = [];
});
afterEach(() => {
  document.body.innerHTML = "";
});

function picker(added: string[] = []) {
  return mount(PromptPicker, {
    props: { format: "spectrum", round: 1, added },
    attachTo: document.body,
  });
}
const button = (text: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.textContent?.replace(/\s+/g, " ").trim() === text,
  )!;

async function writeYourOwn(wrapper: ReturnType<typeof picker>) {
  const source = wrapper.findAllComponents({ name: "SelectField" })[0]!;
  source.vm.$emit("update:modelValue", "write");
  await settle();
}

describe("picking from a Pack", () => {
  it("keeps focus in the step after adding, on its title", async () => {
    const wrapper = picker();
    document.querySelector<HTMLElement>('.choice [role="checkbox"]')!.click();
    await settle();
    button("Add 1 Prompt").focus();
    button("Add 1 Prompt").click();
    await settle();
    expect(wrapper.emitted("add")).toHaveLength(1);
    expect(document.activeElement?.textContent).toContain("Add Prompts to Round 1");
  });
});

describe("writing your own", () => {
  it("won't add a Prompt that's already in the Round, and says so on the field", async () => {
    const wrapper = picker(["Cereal is a soup"]);
    await writeYourOwn(wrapper);
    const field = document.querySelector<HTMLInputElement>("input")!;
    field.value = "  Cereal is a soup ";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    button("Add Prompt").click();
    await settle();
    expect(wrapper.emitted("add")).toBeUndefined();
    expect(document.querySelector(".field__error")?.textContent).toContain("already in this Round");
    expect(document.activeElement).toBe(field);
  });

  it("makes Forget an ink link, so a field's error keeps the one pink", async () => {
    customPrompts.value = ["Cereal is a soup"];
    const wrapper = picker([]);
    await writeYourOwn(wrapper);
    const forget = document.querySelector('[aria-label="Forget “Cereal is a soup”"]')!;
    expect(forget.classList.contains("link")).toBe(true);
    expect(forget.classList.contains("danger")).toBe(false);
  });

  it("keeps a saved Prompt's hyphenated word whole, so a line never breaks at the hyphen", async () => {
    customPrompts.value = ["Group chats should have a mute-all button"];
    const wrapper = picker();
    await writeYourOwn(wrapper);
    const text = document.querySelector(".dr-saved__text")!;
    expect([...text.querySelectorAll(".dr-saved__word")].map((w) => w.textContent)).toEqual([
      "mute-all",
    ]);
    expect(text.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "Group chats should have a mute-all button",
    );
  });

  it("marks a saved Prompt already in the Round as Added, and can still forget it", async () => {
    customPrompts.value = ["Cereal is a soup", "Naps are a hobby"];
    const wrapper = picker(["Cereal is a soup"]);
    await writeYourOwn(wrapper);
    const rows = [...document.querySelectorAll<HTMLElement>(".dr-saved")];
    expect(rows[0]!.textContent).toContain("Added");
    expect(rows[0]!.querySelector('[aria-label="Add “Cereal is a soup”"]')).toBeNull();
    expect(rows[0]!.querySelector('[aria-label="Forget “Cereal is a soup”"]')).not.toBeNull();
    expect(rows[1]!.querySelector('[aria-label="Add “Naps are a hobby”"]')).not.toBeNull();
  });
});
