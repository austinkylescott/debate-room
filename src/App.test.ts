// @vitest-environment jsdom
// The app bar on every screen: the Debate Room wordmark leads it and takes you Home, and
// the theme toggle waits until after the page's own content in the Tab order.
import { settle } from "./lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import App from "./App.vue";
import { navigate, route } from "./lib/route";
import AtomEmblem from "./components/AtomEmblem.vue";

const FOCUSABLE = "a[href], button:not([disabled]), input, select, textarea, [tabindex='0']";

beforeEach(() => navigate("/no-such-page"));
afterEach(() => {
  document.body.innerHTML = "";
});

async function app() {
  const wrapper = mount(App, { attachTo: document.body });
  await settle();
  return wrapper;
}

const tabOrder = () => [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
const wordmark = () => document.querySelector<HTMLAnchorElement>("header a")!;

describe("the app bar", () => {
  it("leads with the Debate Room wordmark, a link Home", async () => {
    await app();
    expect(wordmark().getAttribute("href")).toBe("/");
    expect(wordmark().textContent?.trim()).toBe("Debate Room");
    expect(wordmark().querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("takes you Home from any page", async () => {
    await app();
    wordmark().click();
    expect(route.value.name).toBe("home");
  });

  it.each(["ctrlKey", "metaKey"] as const)(
    "leaves a %s click to the browser, for a new tab",
    async (key) => {
      await app();
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, [key]: true });
      wordmark().dispatchEvent(click);
      expect(click.defaultPrevented).toBe(false);
      expect(route.value.name).toBe("not-found");
    },
  );

  it("marks the wordmark as the current page on Home", async () => {
    navigate("/");
    await app();
    expect(wordmark().getAttribute("aria-current")).toBe("page");
  });

  it("reaches the page's own content before the theme toggle", async () => {
    await app();
    const order = tabOrder();
    const content = order.findIndex((el) => el.closest("main"));
    const toggle = order.findIndex((el) => el.closest(".theme-toggle"));
    expect(content).toBeGreaterThanOrEqual(0);
    expect(toggle).toBeGreaterThan(content);
    expect(order.slice(0, content).every((el) => el === wordmark())).toBe(true);
  });

  it("keeps the theme toggle named, for people who reach it", async () => {
    await app();
    expect(document.querySelector(".theme-toggle")?.getAttribute("aria-label")).toBe("Theme");
  });
});

describe("the atom emblem", () => {
  it("is decorative by default", () => {
    const svg = mount(AtomEmblem).find("svg");
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.attributes("role")).toBeUndefined();
  });

  it("names itself when given a label, at hero size", () => {
    const svg = mount(AtomEmblem, { props: { size: "hero", label: "Debate Room" } }).find("svg");
    expect(svg.attributes("role")).toBe("img");
    expect(svg.attributes("aria-label")).toBe("Debate Room");
  });

  it("draws three electrons, each in its own fill", () => {
    const fills = mount(AtomEmblem)
      .findAll('[data-paint="fill"]')
      .map((electron) => electron.attributes("data-fill"));
    expect(fills).toHaveLength(3);
    expect(new Set(fills).size).toBe(3);
  });
});

describe("a page that isn't there", () => {
  it("says so in a sentence, names itself in the title, and has a way home", async () => {
    const wrapper = await app();
    const main = wrapper.get("main");
    expect(main.get("h1").text()).toBe("Page not found");
    expect(main.get("p").text()).toMatch(/\.$/);
    expect(document.title).toBe("Page not found · Debate Room");
    const home = main.findAll("a").find((a) => a.text() === "Go home")!;
    await home.trigger("click");
    expect(route.value.name).toBe("home");
    expect(document.title).toBe("Debate Room");
  });
});
