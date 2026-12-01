// jsdom gaps UI SDK's popups need (menus, selects), from the ui-sdk skill's testing notes.
// Import it first in a component test that opens one.
HTMLElement.prototype.showPopover = function () {};
HTMLElement.prototype.hidePopover = function () {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = function () {};
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  }),
);

/** Lets Vue render and UI SDK's deferred work run. */
export async function settle() {
  await new Promise((r) => setTimeout(r));
  await new Promise((r) => setTimeout(r));
}
