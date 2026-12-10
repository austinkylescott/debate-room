// @vitest-environment jsdom
// Renaming someone from the Waiting Room: the row swaps its actions button for a field,
// and focus goes to the field, back to the button, or back to the field when refused.
import { settle } from "../lib/testing/jsdom";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vite-plus/test";
import type { WaitingRoomPerson } from "../room/room";
import { createMoveState, MOVE_STATE } from "../lib/surviveMove";
import WaitingRoomList from "./WaitingRoomList.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const person = (id: string, nickname: string): WaitingRoomPerson =>
  ({ id, nickname, isHost: false, isCoHost: false }) as WaitingRoomPerson;

function list(renameError: string | null = null) {
  return mount(WaitingRoomList, {
    props: {
      people: [person("p1", "Ada"), person("p2", "Linus")],
      youId: "host",
      canManage: true,
      isHost: true,
      renameError,
    },
    attachTo: document.body,
  });
}
type List = ReturnType<typeof list>;

const trigger = (name: string) =>
  document.querySelector<HTMLElement>(`[aria-label="Actions for ${name}"]`)!;
const field = () => document.querySelector<HTMLInputElement>(".rename-row input")!;
const buttonNamed = (text: string) =>
  [...document.querySelectorAll<HTMLButtonElement>(".rename-row button")].find(
    (b) => b.textContent?.trim() === text,
  )!;
const update = (wrapper: List, props: Record<string, unknown>) => wrapper.setProps(props as never);

async function openRename(name: string) {
  trigger(name).click();
  await settle();
  const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((i) =>
    i.textContent?.includes("Rename"),
  )!;
  item.click();
  await settle();
  await settle();
}

describe("renaming someone", () => {
  it("puts focus on the nickname field as the row opens", async () => {
    list();
    await openRename("Ada");
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe("Ada");
  });

  it("sends nothing for a blank nickname and says so on the field", async () => {
    const wrapper = list();
    await openRename("Ada");
    field().value = "  ";
    field().dispatchEvent(new Event("input", { bubbles: true }));
    buttonNamed("Save").click();
    await settle();
    expect(wrapper.emitted("rename")).toBeUndefined();
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelector(".field__error")?.textContent).toContain("Give them a nickname");
    expect(document.activeElement).toBe(field());
  });

  it("goes back to the actions button on Cancel and on Escape", async () => {
    list();
    await openRename("Ada");
    buttonNamed("Cancel").click();
    await settle();
    expect(document.activeElement).toBe(trigger("Ada"));

    await openRename("Linus");
    field().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(document.querySelector(".rename-row")).toBeNull();
    expect(document.activeElement).toBe(trigger("Linus"));
  });

  it("stays open while the Room saves it, then goes back to the actions button", async () => {
    const wrapper = list();
    await openRename("Ada");
    field().value = "Ada L";
    field().dispatchEvent(new Event("input", { bubbles: true }));
    buttonNamed("Save").click();
    await settle();
    expect(wrapper.emitted("rename")).toEqual([["p1", "Ada L"]]);
    expect(buttonNamed("Saving…").getAttribute("aria-busy")).toBe("true");

    await update(wrapper, { people: [person("p1", "Ada L"), person("p2", "Linus")] });
    await settle();
    expect(document.querySelector(".rename-row")).toBeNull();
    expect(document.activeElement).toBe(trigger("Ada L"));
  });

  it("keeps the row open with the Room's refusal on the field, focused", async () => {
    const wrapper = list();
    await openRename("Ada");
    field().value = "Linus";
    field().dispatchEvent(new Event("input", { bubbles: true }));
    buttonNamed("Save").click();
    await settle();
    buttonNamed("Saving…").focus();

    await update(wrapper, {
      renameError: 'Someone in this Room is already called "Linus". Pick another nickname.',
    });
    await settle();
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelector(".field__error")?.textContent).toContain("already called");
    expect(document.activeElement).toBe(field());
    expect(buttonNamed("Save").getAttribute("aria-busy")).toBeNull();
  });

  it("doesn't show an old refusal on a row opened later", async () => {
    list('Someone in this Room is already called "Linus". Pick another nickname.');
    await openRename("Ada");
    expect(field().getAttribute("aria-invalid")).toBeNull();
  });
});

// The page keeps the open row and its draft (lib/surviveMove.ts), so a list mounted anew in the
// other zone, when the window crosses 1024px, picks up where the one it replaces left off.
describe("a list mounted anew while someone is renaming", () => {
  const mountWith = (state: ReturnType<typeof createMoveState>) =>
    mount(WaitingRoomList, {
      props: {
        people: [person("p1", "Ada"), person("p2", "Linus")],
        youId: "host",
        canManage: true,
        isHost: true,
      },
      global: { provide: { [MOVE_STATE as symbol]: state } },
      attachTo: document.body,
    });

  it("keeps the open row and what was typed in it", async () => {
    const state = createMoveState();
    const first = mountWith(state);
    await openRename("Ada");
    field().value = "Ada Lovelace";
    field().dispatchEvent(new Event("input"));
    await settle();
    first.unmount();

    mountWith(state);
    await settle();
    expect(field()).not.toBeNull();
    expect(field().value).toBe("Ada Lovelace");
    expect(trigger("Linus")).not.toBeNull();
  });
});

// The row cuts a long name with an ellipsis (electron.css), so the whole name has to be
// there to hover over and to read.
describe("a long nickname in the list", () => {
  it("is held whole in the row, for a pointer and for a screen reader", () => {
    const name = "W".repeat(20);
    const wrapper = mount(WaitingRoomList, {
      props: { people: [person("p1", name)], youId: "host" },
    });
    expect(wrapper.get(".dr-electron").attributes("title")).toBe(name);
    expect(wrapper.get(".dr-electron__name").text()).toBe(name);
  });
});
