# Coding standards

Read at review time (the `code-review` skill picks this file up), not before every edit. **[checked]** means tooling catches it: `vp check`, `vp test` or `vp run evidence <N>`. Most mechanical rules are in `src/standards.test.ts`; where old code still breaks one, the test holds a per-file baseline that may only go down, so a raised baseline in a diff is the reviewer's cue. **[judgement]** means a reviewer has to look.

## Look

- **Tokens only.** Components use the custom properties in `src/styles/tokens.css`, never raw colours (hex, `rgb()`, `oklch()`) or one-off shadows. [checked for colours: `standards.test.ts`; judgement for shadows]
- **Component CSS** lives in `src/styles/components/<name>.css` with `.dr-*` BEM names (`.dr-toast__message`, `.dr-card--raised`). Plain `.card`, `.stack` and friends are legacy: don't add new ones, and move a rule to `.dr-*` when you rework it. [checked for `.card` and `.stack`: `standards.test.ts`; judgement for the rest]
- **A reduced-motion alternative for every animation**: a still or a 150ms fade under `prefers-reduced-motion: reduce`; no SMIL. [checked per file: `standards.test.ts` fails a file that animates with no `prefers-reduced-motion` block; judgement for whether the block covers every animation]
- `DESIGN.md` is the visual authority, `src/styles/tokens.css` and `.impeccable/design.json` move with it. Its full text is `.impeccable/design-full.md`, whose frontmatter matches `DESIGN.md`'s. [checked: `tokens.test.ts`]

## Behaviour

- **Every interactive control is built on UI SDK** (`@ui-sdk/vue`), per `docs/adr/0003-ui-sdk-for-interactive-components.md`. No hand-rolled menus, dialogs, fields, selects, checkboxes or radios; plain buttons stay native, as the ADR says. [checked for native `<select>`, `<input>`, `<textarea>`, `<dialog>`: `standards.test.ts`; judgement for menus and popovers built from divs]
- **Announcements go through UI SDK**: `FieldError` and the announcer (`announce` from `@ui-sdk/core`). Don't add `role="alert"` or a live region on top of them, or screen readers hear it twice. [checked: `standards.test.ts` baselines `role="alert"`, `role="status"` and `aria-live` per file; `TextField.test.ts` covers the field]
- **One helper per repeated pattern.** Reuse `BusyButton` (a button that waits on the Room), `useEditRow` (a row whose button swaps for a one-field form), `useDiagram` (what every Stage diagram shares: measured text sizes, the electron text unit, the you star), and add a helper the second time a pattern appears rather than copying it. [judgement]
- **Hidden information never leaks**: before a reveal, no position, choice or Surprise Prompt reaches a client that shouldn't see it, in the DOM, accessible names, ordering, counts or timing. The Room's view functions decide what each person sees (`docs/adr/0002-one-durable-object-per-room.md`, `PRODUCT.md`). [judgement; the view-function tests cover what they test]

## Words

- **GLOSSARY terms** in copy and test names, in the Host's voice; never an `_Avoid_` word. [checked: `vp run evidence <N>` on changed `src/` copy and test names, with the skip list in `tests/capture/evidence-checks.ts`]

## Evidence (design-pass tickets)

- `docs/redesign/<N>/` ≤ 8 MB, matching before/after captures, repo-relative critique snapshots. [checked: `vp run evidence <N>`] The rules are in `docs/agents/design-pass.md`.

## Pointers

`DESIGN.md` · `PRODUCT.md` · `GLOSSARY.md` · `docs/adr/0002-one-durable-object-per-room.md` · `docs/adr/0003-ui-sdk-for-interactive-components.md` · `docs/agents/design-pass.md`
