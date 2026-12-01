---
target: Print layer and base controls
p3_count: 0
url:
pr: 117
title: "Debate Room"
total_score: 27
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 0
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 3 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 3 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/.claude/worktrees/agent-a8037828477dba2e4/src/styles/base.css"
target_fingerprint: "sha256:3bb4f6dca09fe5de5be53b447a05248a689a4bbdae670a96d58a88e2782eaa71"
target_path: /home/user/debate-room/.claude/worktrees/agent-a8037828477dba2e4/src/styles/base.css
timestamp: 2026-12-01T03-07-09Z
slug: src-styles-base-css
---

⚠️ DEGRADED: single-context (delegated read-only run: implementer subagent, no sub-agent tool)

# Critique: print layer and base controls, `src/styles/base.css` (cross-cutting, ticket #95, after review)

Surfaces: every capture surface (390 dark and light, 1280 dark), with the targeted ones (01, 02, 02b, 05, 11, 13, 13b, 19, 71) inspected closely. Mode: Operate. Second run on this target, after the PR #117 review fixes.

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                                                 |
| --------- | ------------------------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Disclosures show open and closed (plus folds to minus, aria-expanded); the scrim lights only the question |
| 2         | Match System / Real World       | 3         | Glossary copy; "Plan a whole night" is shorter and still clear beside its Format select                   |
| 3         | User Control and Freedom        | 3         | Destructive links still confirmed; Prompt Remove still has no undo                                        |
| 4         | Consistency and Standards       | 3         | One quiet link, one destructive link, one disclosure, one reorder arrow; wells no longer look like fields |
| 5         | Error Prevention                | 2         | "Cancel the Room" still sits right under the primary (quiet text now)                                     |
| 6         | Recognition Rather Than Recall  | 3         | Unchanged                                                                                                 |
| 7         | Flexibility and Efficiency      | 2         | Unchanged (no bulk actions)                                                                               |
| 8         | Aesthetic and Minimalist Design | 3         | Rows quieter (1px line edge, one layer up); a list of one shows no arrows                                 |
| 9         | Error Recovery                  | 3         | Unchanged                                                                                                 |
| 10        | Help and Documentation          | 2         | Formats still unexplained (out of scope)                                                                  |
| **Total** |                                 | **27/40** | **Acceptable (68%)**                                                                                      |

## Against each snapshot the ticket links

Re-scored only on the heuristics this layer moves; the rest carry over from each snapshot.

| Surface (snapshot) | Before | Now   | What moved                                                                       |
| ------------------ | ------ | ----- | -------------------------------------------------------------------------------- |
| Home               | 25/36  | 25/36 | Lift now reads; no heuristic change                                              |
| Edge states        | 13/32  | 13/32 | "Create a Room" is a 44px target with the ring; the dead ends are #101's         |
| Lineup Preview     | 15/28  | 15/28 | Tags and wells hold their edges in light; no heuristic change                    |
| Join               | 26/40  | 26/40 | No heuristic change                                                              |
| Host PIN           | 23/40  | 24/40 | H8 2→3: Back is no longer as heavy as the primary                                |
| Host Waiting Room  | 24/40  | 24/40 | The confirm dialog now dims the page; long-page issues remain                    |
| Lineup editor      | 24/40  | 26/40 | H4 2→3 (disabled arrows quieter, one destructive look), H8 2→3 (no Remove pills) |
| Spectrum Stage     | 22/36  | 22/36 | No heuristic change                                                              |
| Recap              | 16/32  | 16/32 | "Recap so far" is a 44px pill; no heuristic change                               |
| Floor              | 25/40  | 25/40 | Give-the-Floor rows read as rows, not fields; no heuristic change                |

No surface regresses.

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 (out of scope) · 3. Spark / Two Big Shapes: 4 · 4. Legible / cream paper: 4 (the deep-teal lift reads as its own ink; tags, nested cards and status shapes hold 3:1) · 5. Motifs: 1 (the disclosure plus and the drawn arrows share one stroke).

## Design Specificity Verdict

**LLM assessment:** The print layer now has two distinct inks: a chromatic deep atomic teal under each card on the night sky, toasted tan on cream. Rows step one layer up with a hairline, so they read as content, and fields keep the ground fill and muted edge alone. The reorder arrows and the disclosure marker share one drawn stroke. The surfaces themselves are still forms with atomic paint, which the surface tickets address.
**Deterministic scan:** CLI on 7 Vue sources: 0 findings. CDP on 13b light 390 and 19 dark 390: `hard-offset-shadow` on cards and the primary (intentional: the Print Layer Rule); `nested-cards` on the raised Round card and invite card (the sanctioned raised inner card, no lift); `low-contrast` on the Floor kidney text (false positive: the SVG teal fill behind it is invisible to the detector); `kicker-above-heading` (the owner kept the eyebrow). Every link, link button, arrow and disclosure measured ≥44×44; only the 22px checkbox boxes are smaller, inside 48px whole-row labels.
**Visual overlays:** none (headless, read-only run).

## Overall Impression

The shared layer is settled: one spark, quiet text actions, drawn arrows, rows that never pose as inputs, a lift you can see in both themes. The biggest remaining opportunity is atomic identity on the surfaces.

## What's Working

- Lift: 1.84:1 dark, 1.74:1 light against the ground, tested in `tokens.test.ts`.
- Two shared edge tokens (`--edge`, `--edge-quiet`) instead of five pasted shadows.
- 13b shows enabled and disabled arrows side by side: disabled ones fade without a ring.

## Priority Issues

- **[P2] "Cancel the Room" sits directly under "Open the Room"** · 13 · both · both · H5. **Fix:** space-6 above it, or move it to Room settings. **Command:** /impeccable layout.
- **[P2] ↑/↓ in each Prompt row don't name the Prompt for screen readers** · 13, 13b · both · both · H4. **Fix:** "Move 'Pineapple belongs on pizza' up". **Command:** /impeccable harden (Lineup ticket #109).

## Persona Red Flags

- **Sam (screen reader):** disclosures are buttons with aria-expanded; reorder labels still don't name the Prompt.
- **Casey (mobile):** Cancel the Room is quieter but still adjacent to the primary.

## Minor Observations

- The disabled "Save" in Room settings keeps the dashed ring (correct for a secondary; dashed also means "people waiting" in the orbit language).

## Questions to Consider

- Should the Lineup's row actions move into a ⋯ menu once Rounds become a rundown?

Run Notes: delegated run; Assessment A inline. Questions skipped: delegated run.
