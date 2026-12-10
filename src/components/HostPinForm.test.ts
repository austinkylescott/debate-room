// @vitest-environment jsdom
// Taking back Host control: focus lands on the PIN as the form opens, comes back to it
// after a wrong PIN, and the button says it's checking while the Room answers.
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { nextTick } from "vue";
import type { Rejection } from "../room/room";
import HostPinForm from "./HostPinForm.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

async function settle() {
  await nextTick();
  await new Promise((r) => setTimeout(r));
}

function open() {
  return mount(HostPinForm, { props: { rejection: null }, attachTo: document.body });
}

/** The Room answers. (The .vue shim the type checker sees doesn't know the form's props.) */
const answer = (wrapper: ReturnType<typeof open>, rejection: Rejection | null) =>
  wrapper.setProps({ rejection } as never);

const pinInput = (wrapper: ReturnType<typeof open>) => wrapper.get("input").element;
const continueButton = (wrapper: ReturnType<typeof open>) =>
  wrapper
    .findAll("button")
    .find((b) => b.text().includes("Continue") || b.text().includes("Checking"))!;

const WRONG: Rejection = {
  code: "wrong-pin",
  message: "That PIN isn't right. 4 tries left.",
};

describe("the Host PIN form", () => {
  it("puts focus on the PIN as it opens", async () => {
    const wrapper = open();
    await settle();
    expect(document.activeElement).toBe(pinInput(wrapper));
  });

  it("asks for the PIN in its own words when sent empty, and sends nothing", async () => {
    const wrapper = open();
    await settle();
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    expect(wrapper.emitted("submit")).toBeUndefined();
    expect(wrapper.text()).toContain("Enter your Host PIN");
    expect(document.activeElement).toBe(pinInput(wrapper));
  });

  it("shows it's checking, then refocuses the cleared PIN when it's wrong", async () => {
    const wrapper = open();
    await settle();
    await wrapper.get("input").setValue("9999");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    expect(wrapper.emitted("submit")).toEqual([["9999"]]);
    expect(continueButton(wrapper).attributes("aria-busy")).toBe("true");
    expect(continueButton(wrapper).text()).toContain("Checking");

    continueButton(wrapper).element.focus();
    await answer(wrapper, WRONG);
    await settle();
    expect(continueButton(wrapper).attributes("aria-busy")).toBeUndefined();
    expect((pinInput(wrapper) as HTMLInputElement).value).toBe("");
    expect(pinInput(wrapper).getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(pinInput(wrapper));
    expect(pinInput(wrapper).getAttribute("aria-describedby")).toBeTruthy();
    expect(wrapper.find(".field__error").text()).toContain("That PIN isn't right");
  });

  it("refocuses the PIN after a second wrong PIN too", async () => {
    const wrapper = open();
    await settle();
    await wrapper.get("input").setValue("9999");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await answer(wrapper, WRONG);
    await settle();
    await wrapper.get("input").setValue("8888");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await answer(wrapper, null);
    continueButton(wrapper).element.focus();
    await answer(wrapper, { ...WRONG, message: "That PIN isn't right. 3 tries left." });
    await settle();
    expect(document.activeElement).toBe(pinInput(wrapper));
  });

  it("says politely that it's checking, for screen readers that skip a busy button's label", async () => {
    const wrapper = open();
    await settle();
    await wrapper.get("input").setValue("9999");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    await new Promise((r) => setTimeout(r, 200));
    const live = [...document.querySelectorAll('[aria-live="polite"], [role="status"]')];
    expect(live.map((el) => el.textContent).join(" ")).toContain("Checking your PIN…");
  });

  it("stops checking if the connection drops, so the PIN can be sent again", async () => {
    const wrapper = open();
    await settle();
    await wrapper.get("input").setValue("9999");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    await wrapper.setProps({ online: false } as never);
    await settle();
    expect(continueButton(wrapper).attributes("aria-busy")).toBeUndefined();
    await wrapper.setProps({ online: true } as never);
    await wrapper.get("input").setValue("1234");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await settle();
    expect(wrapper.emitted("submit")).toEqual([["9999"], ["1234"]]);
  });

  it("says where the PIN came from and what happens after the tries run out", () => {
    expect(open().get(".field__help").text()).toBe(
      "The PIN you chose when you created this Room. After 5 wrong tries, PIN entry pauses for 10 minutes.",
    );
  });

  const LOCKED = "PIN entry is paused for 10 more minutes. Your Host link still gets you in.";

  /** Sends a PIN, and the Room answers that entry is locked, lifting after `liftsIn` ms. */
  async function lockOut(wrapper: ReturnType<typeof open>, liftsIn = 10 * 60_000) {
    await wrapper.get("input").setValue("9999");
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await answer(wrapper, {
      code: "pin-locked",
      message: LOCKED,
      retryAt: Date.now() + liftsIn,
    });
    await nextTick();
  }

  const send = async (wrapper: ReturnType<typeof open>) => {
    (wrapper.get("form").element as HTMLFormElement).requestSubmit();
    await nextTick();
  };

  it("pauses Continue while PIN entry is locked: off the spark, unavailable, sending nothing", async () => {
    const wrapper = open();
    await nextTick();
    expect(continueButton(wrapper).classes()).toContain("primary");
    await lockOut(wrapper);

    const button = continueButton(wrapper);
    expect(button.classes()).not.toContain("primary");
    // Unavailable but still reachable, so a screen reader hears that it is.
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(wrapper.find(".field__error").text()).toContain("Your Host link still gets you in.");

    await send(wrapper);
    expect(wrapper.emitted("submit")).toEqual([["9999"]]);
    expect(continueButton(wrapper).attributes("aria-busy")).toBeUndefined();
  });

  it("tells a screen reader why Continue is paused", async () => {
    const wrapper = open();
    await lockOut(wrapper);
    const why = continueButton(wrapper).attributes("aria-describedby");
    expect(document.getElementById(why!)?.textContent).toBe(LOCKED);
  });

  it("says how long is left of the pause, not how long there was", async () => {
    const wrapper = open();
    await lockOut(wrapper, 3 * 60_000);
    expect(wrapper.find(".field__error").text()).toContain("paused for 3 more minutes");
  });

  it("keeps saying why while it's paused, whatever is typed", async () => {
    const wrapper = open();
    await lockOut(wrapper);
    await wrapper.get("input").setValue("1234");
    expect(wrapper.find(".field__error").text()).toContain(LOCKED);
  });

  it("opens Continue again when the lock lifts, and drops the pause's message", async () => {
    const wrapper = open();
    await lockOut(wrapper, 200);
    expect(continueButton(wrapper).attributes("aria-disabled")).toBe("true");

    // Real time: the countdown reads the Room's clock, and redraws every quarter second.
    await new Promise((r) => setTimeout(r, 600));
    expect(continueButton(wrapper).attributes("aria-disabled")).toBeUndefined();
    expect(continueButton(wrapper).classes()).toContain("primary");
    expect(wrapper.text()).not.toContain(LOCKED);
    await wrapper.get("input").setValue("4821");
    await send(wrapper);
    expect(wrapper.emitted("submit")).toEqual([["9999"], ["4821"]]);
  });

  it("keeps Back a quiet link, so Continue is the one weighty action", () => {
    const back = open()
      .findAll("button")
      .find((b) => b.text() === "Back")!;
    expect(back.classes()).toContain("link");
  });

  it("goes back without sending", async () => {
    const wrapper = open();
    await wrapper
      .findAll("button")
      .find((b) => b.text() === "Back")!
      .trigger("click");
    expect(wrapper.emitted("back")).toHaveLength(1);
    expect(wrapper.emitted("submit")).toBeUndefined();
  });
});
