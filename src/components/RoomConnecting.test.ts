// @vitest-environment jsdom
// Getting into the Room: the wait says what it's doing, and after a while says it's still
// trying, with a way to try again now. A dropped connection is announced only once it has
// lasted a moment, and getting the Room back is announced too.
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { h, nextTick, ref } from "vue";
import type { ConnectionStatus } from "../lib/useRoom";

const { announce } = vi.hoisted(() => ({ announce: vi.fn() }));
vi.mock("@ui-sdk/core", async (original) => ({
  ...(await original<typeof import("@ui-sdk/core")>()),
  announce,
}));

const { default: RoomConnecting } = await import("./RoomConnecting.vue");

const STILL_TRYING_AFTER = 9000;
const ANNOUNCE_DROP_AFTER = 1500;
const STILL_TRYING = "Still trying. Check your connection, then try again.";

beforeEach(() => {
  vi.useFakeTimers();
  announce.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

/** Mounts it the way RoomPage does, with the Room's connection status passed in. */
async function connecting(initial: ConnectionStatus, { compact = false } = {}) {
  const status = ref<ConnectionStatus>(initial);
  const retry = vi.fn();
  const wrapper = mount(
    () => h(RoomConnecting, { status: status.value, compact, onRetry: retry }),
    {
      attachTo: document.body,
    },
  );
  await nextTick();
  const setStatus = async (next: ConnectionStatus) => {
    status.value = next;
    await nextTick();
  };
  return Object.assign(wrapper, { setStatus, retry });
}

type Wrapper = Awaited<ReturnType<typeof connecting>>;
const tryAgain = (wrapper: Wrapper) =>
  wrapper.findAll("button").find((b) => b.text() === "Try again");
const bar = (wrapper: Wrapper) => wrapper.find(".dr-reconnecting");

describe("connecting to the Room", () => {
  it("says it's connecting, and announces it, with no button to press yet", async () => {
    const wrapper = await connecting("connecting");
    expect(wrapper.get("h1").text()).toBe("Connecting to the Room…");
    expect(announce).toHaveBeenCalledWith("Connecting to the Room…");
    expect(tryAgain(wrapper)).toBeUndefined();
  });

  it("says it's still trying after a while, and offers Try again", async () => {
    const wrapper = await connecting("connecting");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER - 1);
    expect(wrapper.text()).not.toContain("Still trying");

    await vi.advanceTimersByTimeAsync(1);
    expect(wrapper.text()).toContain(STILL_TRYING);
    expect(announce).toHaveBeenLastCalledWith(STILL_TRYING);
    expect(tryAgain(wrapper)?.exists()).toBe(true);
  });

  it("tries again when asked, and waits the whole while again before saying so", async () => {
    const wrapper = await connecting("connecting");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    await tryAgain(wrapper)!.trigger("click");

    expect(wrapper.retry).toHaveBeenCalledOnce();
    expect(wrapper.text()).not.toContain("Still trying");
    expect(tryAgain(wrapper)).toBeUndefined();

    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(wrapper.text()).toContain("Still trying");
  });

  it("says reconnecting once the first connection drops before the Room shows", async () => {
    const wrapper = await connecting("connecting");
    await wrapper.setStatus("reconnecting");
    expect(wrapper.get("h1").text()).toBe("Reconnecting to the Room…");
    await vi.advanceTimersByTimeAsync(ANNOUNCE_DROP_AFTER);
    expect(announce).toHaveBeenLastCalledWith("Reconnecting to the Room…");
  });

  it("stops counting once it's gone", async () => {
    const wrapper = await connecting("connecting");
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("reconnecting to a Room on show", () => {
  it("shows nothing while the connection is open", async () => {
    const wrapper = await connecting("open", { compact: true });
    expect(bar(wrapper).exists()).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it("shows the drop at once, but announces it only once it has lasted a moment", async () => {
    const wrapper = await connecting("open", { compact: true });
    await wrapper.setStatus("reconnecting");
    expect(bar(wrapper).text()).toContain("Reconnecting to the Room…");
    expect(wrapper.find("h1").exists()).toBe(false);

    await vi.advanceTimersByTimeAsync(ANNOUNCE_DROP_AFTER - 1);
    expect(announce).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(announce).toHaveBeenCalledWith("Reconnecting to the Room…");
  });

  it("says nothing at all about a drop that's over in a moment", async () => {
    const wrapper = await connecting("open", { compact: true });
    await wrapper.setStatus("reconnecting");
    await vi.advanceTimersByTimeAsync(ANNOUNCE_DROP_AFTER - 500);
    await wrapper.setStatus("open");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(announce).not.toHaveBeenCalled();
    expect(bar(wrapper).exists()).toBe(false);
  });

  it("says it's still trying, with Try again", async () => {
    const wrapper = await connecting("open", { compact: true });
    await wrapper.setStatus("reconnecting");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(bar(wrapper).text()).toContain(STILL_TRYING);
    await tryAgain(wrapper)!.trigger("click");
    expect(wrapper.retry).toHaveBeenCalledOnce();
  });

  it("goes away and announces Back in the Room when the Room comes back while still trying", async () => {
    const wrapper = await connecting("open", { compact: true });
    await wrapper.setStatus("reconnecting");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(bar(wrapper).text()).toContain(STILL_TRYING);

    await wrapper.setStatus("open");
    expect(bar(wrapper).exists()).toBe(false);
    expect(announce).toHaveBeenLastCalledWith("Back in the Room");
  });
});

describe("before the Room shows", () => {
  it("keeps waiting on an open connection that hasn't brought the Room yet", async () => {
    const wrapper = await connecting("connecting");
    await wrapper.setStatus("open");
    await vi.advanceTimersByTimeAsync(STILL_TRYING_AFTER);
    expect(wrapper.text()).toContain(STILL_TRYING);
  });
});
