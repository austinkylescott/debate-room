// @vitest-environment jsdom
// Getting into the Room: the wait says what it's doing, and after a while says it's still
// trying, with a way to try again now.
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { nextTick } from "vue";
import RoomConnecting from "./RoomConnecting.vue";

const STILL_TRYING_AFTER = 9000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

async function connecting(props: { reconnecting?: boolean; compact?: boolean } = {}) {
  const wrapper = mount(RoomConnecting, { props, attachTo: document.body });
  await nextTick();
  return wrapper;
}

const status = (wrapper: Awaited<ReturnType<typeof connecting>>) => wrapper.get('[role="status"]');
const tryAgain = (wrapper: Awaited<ReturnType<typeof connecting>>) =>
  wrapper.findAll("button").find((b) => b.text() === "Try again");

describe("connecting to the Room", () => {
  it("says it's connecting, as a status, with no button to press yet", async () => {
    const wrapper = await connecting();
    expect(wrapper.get("h1").text()).toBe("Connecting to the Room…");
    expect(status(wrapper).text()).toContain("Connecting to the Room…");
    expect(tryAgain(wrapper)).toBeUndefined();
  });

  it("says it's still trying after a while, and offers Try again", async () => {
    const wrapper = await connecting();
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER - 1);
    expect(status(wrapper).text()).not.toContain("Still trying");

    await vi.advanceTimersByTimeAsync(1);
    expect(status(wrapper).text()).toContain("Still trying… check your connection.");
    expect(tryAgain(wrapper)?.exists()).toBe(true);
  });

  it("tries again when asked, and waits the whole while again before saying so", async () => {
    const wrapper = await connecting();
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    await tryAgain(wrapper)!.trigger("click");

    expect(wrapper.emitted("retry")).toHaveLength(1);
    expect(status(wrapper).text()).not.toContain("Still trying");
    expect(tryAgain(wrapper)).toBeUndefined();

    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(status(wrapper).text()).toContain("Still trying");
  });

  it("stops counting once it's gone", async () => {
    const wrapper = await connecting();
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("reconnecting to the Room", () => {
  it("says it's reconnecting, then still trying, with Try again", async () => {
    const wrapper = await connecting({ reconnecting: true, compact: true });
    expect(status(wrapper).text()).toContain("Reconnecting to the Room…");
    expect(wrapper.find("h1").exists()).toBe(false);

    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(status(wrapper).text()).toContain("Still trying… check your connection.");
    await tryAgain(wrapper)!.trigger("click");
    expect(wrapper.emitted("retry")).toHaveLength(1);
  });
});
