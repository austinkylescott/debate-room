// @vitest-environment jsdom
// The show-and-hide section: its trigger opens and closes the panel, says which with
// aria-expanded, and is a 44px target.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { h } from "vue";
import buttonCss from "../styles/components/button.css?raw";
import disclosureCss from "../styles/components/disclosure.css?raw";
import Disclosure from "./Disclosure.vue";

const css = (name: "button" | "disclosure") => (name === "button" ? buttonCss : disclosureCss);

afterEach(() => {
  document.body.innerHTML = "";
});

function disclosure() {
  return mount(Disclosure, {
    props: { label: "Or plan a whole night of one Format" },
    slots: { default: () => h("p", "The whole night, one Format") },
    attachTo: document.body,
  });
}

const trigger = () =>
  [...document.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("Or plan a whole night"),
  )!;
const panelShown = () => {
  const text = [...document.querySelectorAll("p")].find((p) =>
    p.textContent?.includes("The whole night, one Format"),
  );
  return Boolean(text && !text.closest("[hidden]"));
};

/** The declarations of the first rule whose selector is exactly `selector`. */
const rule = (css: string, selector: string) =>
  css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.[\]]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ??
  "";

describe("a disclosure", () => {
  it("starts closed, named by its label", () => {
    disclosure();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().textContent?.trim()).toBe("Or plan a whole night of one Format");
    expect(panelShown()).toBe(false);
  });

  it("opens and closes from its trigger, saying so with aria-expanded", async () => {
    disclosure();
    trigger().click();
    await settle();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(panelShown()).toBe(true);

    trigger().click();
    await settle();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(panelShown()).toBe(false);
  });

  it("is a 44px target: a real button, at the button's 44px, not made smaller", () => {
    disclosure();
    expect(trigger().tagName).toBe("BUTTON");
    // Buttons share their base rule with pill links (button.css).
    expect(rule(css("button"), "button,\na.dr-pill")).toMatch(/min-height:\s*44px/);
    expect(rule(css("disclosure"), ".dr-disclosure__trigger")).not.toMatch(/min-height|height:/);
  });
});
