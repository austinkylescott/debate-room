// @vitest-environment jsdom
// A select whose list says what it's for: three Rounds each have a "Format" select, so
// the open list (a bottom sheet on a phone) names its Round, and items can carry a glyph.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import SelectField from "./SelectField.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function select(listTitle?: string) {
  return mount(SelectField, {
    props: {
      label: "Format",
      listTitle,
      modelValue: "spectrum",
      options: [
        { value: "spectrum", label: "Spectrum", glyph: "spectrum" as const },
        { value: "middle-ground", label: "Middle Ground", glyph: "middle-ground" as const },
      ],
    },
    attachTo: document.body,
  });
}

const listName = () => {
  const list = document.querySelector('[role="listbox"]')!;
  const ids = list.getAttribute("aria-labelledby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent?.trim()).join(" ");
};

describe("a select's list", () => {
  it("names the field it's for, as its title", async () => {
    select("Round 2 · Format");
    document.querySelector<HTMLElement>('[role="combobox"]')!.click();
    await settle();
    expect(listName()).toBe("Round 2 · Format");
    expect(document.querySelector(".dr-menu__title")?.textContent?.trim()).toBe("Round 2 · Format");
  });

  it("shows each option's glyph beside its label, and the chosen one's on the trigger", async () => {
    select("Round 1 · Format");
    expect(document.querySelector('[role="combobox"] .dr-shape-icon')).not.toBeNull();
    document.querySelector<HTMLElement>('[role="combobox"]')!.click();
    await settle();
    const items = [...document.querySelectorAll('[role="option"]')];
    expect(items.map((item) => item.querySelector(".dr-shape-icon") !== null)).toEqual([
      true,
      true,
    ]);
    expect(items.map((item) => item.textContent?.trim())).toEqual(["Spectrum", "Middle Ground"]);
  });
});
