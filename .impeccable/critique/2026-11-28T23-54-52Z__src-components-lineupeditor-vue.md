---
target: Host planning
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 24
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 3
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 2 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 2 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/LineupEditor.vue"
target_fingerprint: "sha256:0c90f7e06aa42083d9a1c4224212361d902eb4bd885db33509b2166857a3e710"
target_path: /home/user/debate-room/src/components/LineupEditor.vue
timestamp: 2026-11-28T23-54-52Z
slug: src-components-lineupeditor-vue
---

Method: dual-agent (A: T6 design review · B: T6 detector + CDP browser evidence)

# Critique: Host planning (Lineup editor, Prompt picker, selects, Planning card, Room settings), `src/components/LineupEditor.vue`

Surfaces: 13-host-planning-lineup, 14-…prompt-picker, 15-…picking-prompts, 16-…select-open · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                       |
| --------- | ------------------------------- | --------- | --------------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Toast is generic; added Prompts land off-screen, unmarked       |
| 2         | Match System / Real World       | 3         | Glossary right; Formats and Surprise unexplained in place       |
| 3         | User Control and Freedom        | 3         | Round/Lineup removals confirmed; Prompt Remove has no undo      |
| 4         | Consistency and Standards       | 2         | Disabled links outshine enabled; "Add Prompts" means two things |
| 5         | Error Prevention                | 2         | Duplicate Prompts possible; Cancel right under the primary      |
| 6         | Recognition Rather Than Recall  | 3         | Three "Spectrum" selects; the sheet doesn't name its field      |
| 7         | Flexibility and Efficiency      | 2         | No select-all or drag; arrows move one step                     |
| 8         | Aesthetic and Minimalist Design | 2         | Wall of identical rows; Remove pills dominate                   |
| 9         | Error Recovery                  | 3         | Inline limit error with ▲; rejections in a Notice               |
| 10        | Help and Documentation          | 2         | Nothing explains the Formats                                    |
| **Total** |                                 | **24/40** | **Acceptable**                                                  |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (spicy Remove pills compete like a second accent) · 4. Legible / cream paper: 3 (13px muted hints small in dark) · 5. Motifs: 1 (one menu sparkle and the lean).

## Design Specificity Verdict

**LLM assessment:** A generic form builder with atomic paint. The Lineup, where "Run it like a show" should live, reads as a settings page; Formats and Rounds are anonymous boxes.
**Deterministic scan:** CLI on 7 files: 0. CDP (16 scans): **one real finding, which A also caught independently:** `div.dr-card.pack` (14, 15) is a surface-coloured card with full lift nested inside a raised RoundCard, breaking DESIGN.md's "a card inside a card drops to raised with no shadow" on both counts. The rest is FP: lift on cards and the primary, the select bottom sheet's lift (fits the Print Layer Rule; the sheet correctly docks to the bottom under 420px), and the harness script-error.
**Visual overlays:** console evidence only, headless.

## Overall Impression

The bones are sound; the expression is a spreadsheet. The biggest opportunity: Format glyphs and a running-order spine that make the Lineup read as a TV rundown.

## What's Working

- The Spark Rule holds: one orange "Open the Room", ink selection, danger as an outline.
- The light theme has equal standing (toasted-cream Round cards, warm-white pack card).
- 48px whole-row targets, a real opaque bottom sheet with a scrim, confirmations on Remove Round and Replace Lineup.

## Priority Issues

- **[P1] Disabled reorder arrows outshine enabled ones; Remove pills dominate every row** · 13–16 · both · both · Buttons ("Link = quiet"), Mood 3. **Fix:** quiet, borderless disabled links; `.link.danger` as underlined text, or Prompt actions in a ⋯ menu. The dashed disabled ring also clashes with "dashed shell = people waiting". **Command:** /impeccable polish. _Cross-cutting (button.css)._
- **[P1] On a phone the picker's submit is ~880px below the first checkbox; nothing confirms what was added** · 14, 15 · 390 · both · Talk over tap, H1. **Fix:** a sticky "Add N Prompts" bar with a mustard count pill; "Added ✓" on picked rows; toast "Added 2 Prompts to Round 1". **Command:** /impeccable layout → polish.
- **[P1] The Lineup has no atomic identity** · 13–15 · both · both · Shapes, Mood 1/2/5. **Fix:** Format glyphs (leaf poles on a notched line / avocado bowl / ring and dot) on RoundCards, select items and the Preview; a dashed-hairline orbit spine with ball-starburst Round markers. **Command:** /impeccable bolder. _Glyph component is cross-cutting (shared with T3, T8)._
- **[P2] Nested pack card with lift; the picker mixes Round setup with Prompt choosing** · 14, 15 · both · both · Elevation. **Fix:** a flat panel for the pack header; picking Prompts as its own step (sheet on phone, second column on laptop). **Command:** /impeccable layout. _Cross-cutting (card.css nesting rule)._
- **[P2] "Cancel the Room" sits 4px under the primary as a spicy pill; three identical "Spectrum" selects open an untitled sheet** · 13, 16 · 390 · both · H5, H6. **Fix:** a quiet Cancel with space-6 above; sheet title ("Round 1 · Format") and Done. **Command:** /impeccable polish. _Sheet title cross-cutting (SelectField)._

## Persona Red Flags

- **Alex (power user):** no select-all or drag; the whole-night shortcut hides behind a default `<details>` triangle; the laptop view is the centred phone column.
- **Sam:** "Move Prompt up" / "Remove" don't name the Prompt, so a screen reader hears "Remove, Remove, Remove".
- **Casey:** submit off-screen; Open and Cancel 4px apart; the page jumps after Add.
- **Stranger-Host who found the app publicly:** no explanation of Spectrum, Middle Ground, Surrounded or Surprise.
- **Host producing the episode:** sees forms, not a rundown; Surprise Prompts look like every other Prompt.

## Minor Observations

- The default ▶ disclosure marker (cross-cutting; Recap too).
- The disabled submit label renders "Add Prompts" (double space).
- "Suits …" repeats on every row; show it only on a mismatch.
- Middle Ground Sides stack at 390; set them side by side with "vs".
- Side edits commit on blur with no feedback.

## Questions to Consider

- If the Lineup were a TV rundown sheet, would every row need Edit/↑/↓/Remove?
- Should picking Prompts be its own focused step?
- What does "the night is ready" look like before Open the Room?
