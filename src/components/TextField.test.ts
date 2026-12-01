// @vitest-environment jsdom
// The app's text fields check themselves in the page, in the host's voice, never with
// the browser's validation bubble.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { defineComponent, h, nextTick, ref } from "vue";
import NicknameField from "./NicknameField.vue";
import PinField from "./PinField.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

/** A form holding one field, as the pages use them. */
function formWith(field: typeof NicknameField) {
  const onSubmit = vi.fn();
  const value = ref("");
  const error = ref<string | null>(null);
  const Form = defineComponent(
    () => () =>
      h("form", { onSubmit: (e: Event) => (e.preventDefault(), onSubmit()) }, [
        h(field, {
          modelValue: value.value,
          "onUpdate:modelValue": (v: string) => (value.value = v),
          error: error.value,
        }),
        h("button", { type: "submit" }, "Go"),
      ]),
  );
  const wrapper = mount(Form, { attachTo: document.body });
  return { wrapper, onSubmit, error, input: () => wrapper.get("input") };
}

async function settle() {
  await nextTick();
  await new Promise((r) => setTimeout(r));
}

async function submit(wrapper: ReturnType<typeof mount>) {
  (wrapper.get("form").element as HTMLFormElement).requestSubmit();
  await settle();
}

/** What UI SDK's shared live regions hold. */
const liveText = () =>
  [...document.querySelectorAll("[aria-live]")].map((el) => el.textContent).join(" ");

/** What a screen reader reads as the field's description. */
const description = (input: Element) =>
  (input.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
    .join(" ");

describe("a nickname field", () => {
  it("submitted empty, says what to do in its own words and keeps the form from sending", async () => {
    const { wrapper, onSubmit, input } = formWith(NicknameField);
    await submit(wrapper);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input().attributes("aria-invalid")).toBe("true");
    expect(description(input().element)).toContain("Pick a nickname so people know who you are.");
    expect(document.activeElement).toBe(input().element);
  });

  it("treats a nickname of only spaces as empty", async () => {
    const { wrapper, onSubmit, input } = formWith(NicknameField);
    await input().setValue("   ");
    await submit(wrapper);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(description(input().element)).toContain("Pick a nickname");
  });

  it("drops the error as soon as it's fixed, and then sends", async () => {
    const { wrapper, onSubmit, input } = formWith(NicknameField);
    await submit(wrapper);
    await input().setValue("Ada");
    await settle();
    expect(input().attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.text()).not.toContain("Pick a nickname");
    await submit(wrapper);
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("shows a refusal from the Room on the field, takes focus back, and drops it once edited", async () => {
    const { wrapper, input, error } = formWith(NicknameField);
    await input().setValue("Ada");
    (input().element as HTMLInputElement).blur();
    error.value = 'Someone in this Room is already called "Ada". Pick another nickname.';
    await settle();
    expect(input().attributes("aria-invalid")).toBe("true");
    expect(description(input().element)).toContain("already called");
    expect(wrapper.find(".field__error").text()).toContain("already called");
    // Focus moving there reads it, so it isn't also said aloud (no role="alert" either).
    await new Promise((r) => setTimeout(r, 200));
    expect(liveText()).not.toContain("already called");
    expect(document.querySelectorAll('[role="alert"]')).toHaveLength(0);
    expect(document.activeElement).toBe(input().element);
    await input().setValue("Ada L");
    await settle();
    expect(input().attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.text()).not.toContain("already called");
  });
});

describe("a refusal while the field already has focus", () => {
  it("is said aloud, since focus doesn't move to read it", async () => {
    const { input, error } = formWith(NicknameField);
    await input().setValue("Ada");
    (input().element as HTMLInputElement).focus();
    error.value = 'Someone in this Room is already called "Ada". Pick another nickname.';
    await settle();
    await new Promise((r) => setTimeout(r, 200));
    expect(liveText()).toContain("already called");
  });
});

describe("a PIN field", () => {
  it("asks for a PIN when it's empty", async () => {
    const { wrapper, input } = formWith(PinField);
    await submit(wrapper);
    expect(description(input().element)).toContain(
      "Pick a PIN so you can always get back in as the Host.",
    );
  });

  it.each(["12", "12ab", "1234567"])("says how long a PIN is when given %s", async (pin) => {
    const { wrapper, onSubmit, input } = formWith(PinField);
    await input().setValue(pin);
    await submit(wrapper);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(description(input().element)).toContain("Your PIN needs 4 to 6 digits.");
  });

  it("sends a PIN of 4 to 6 digits", async () => {
    const { wrapper, onSubmit, input } = formWith(PinField);
    await input().setValue("4821");
    await submit(wrapper);
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
