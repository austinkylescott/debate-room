// @vitest-environment jsdom
// Home, the front door (#104): it leads with the emblem and a promise, says what a Host and a
// Room are and what comes next before asking for a PIN, and once the Room is made it names
// the next step, keeps the Host link as a calm note and leaves one way on.
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import HomePage from "./HomePage.vue";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      json: async () => ({ ok: true, roomId: "abcde-fghij", hostSecret: "secret" }),
    })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("Home", () => {
  it("leads with the emblem as its one big shape and says what a Host and a Room are", () => {
    const page = mount(HomePage);
    expect(page.findAll(".dr-emblem--hero")).toHaveLength(1);
    expect(page.find("h1").text()).toBe("Debate Room");
    const terms = page.findAll(".dr-home__term dt").map((t) => t.text());
    expect(terms).toEqual(["Host", "Room", "Next"]);
    // The accents are decoration: hidden from screen readers.
    expect(page.find(".dr-home-hero__accents").attributes("aria-hidden")).toBe("true");
  });

  it("says what the PIN is for", () => {
    const page = mount(HomePage);
    expect(page.text()).toMatch(/Your Host PIN, 4 to \d+ digits/);
  });

  it("names the next step once the Room is made, with one primary and no warning", async () => {
    const page = mount(HomePage, { attachTo: document.body });
    await page.find("input[type=text], input:not([type])").setValue("Robin");
    await page.find("input[type=password]").setValue("4821");
    await page.find("form").trigger("submit");
    await flushPromises();

    expect(page.find("h1").text()).toBe("Your Room is ready");
    expect(page.text()).toContain("Next: invite people and build your Lineup.");
    expect(page.find(".dr-notice--warning").exists()).toBe(false);
    expect(page.find(".dr-emblem--hero").exists()).toBe(false);
    expect(page.findAll("button.primary")).toHaveLength(1);
    expect(page.find("button.primary").text()).toBe("I've saved it, go to my Room");
    expect(page.find("h1").element).toBe(document.activeElement);
    expect(page.find("input[readonly]").exists()).toBe(true);
    expect(document.title).toBe("Your Room is ready · Debate Room");
  });
});
