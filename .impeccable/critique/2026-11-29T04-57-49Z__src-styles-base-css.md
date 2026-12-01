---
target: Print layer and base controls
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 27
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 0
p2_count: 3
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
target_fingerprint: "sha256:a42b6cc9dbac538ed030089f8f98d20824d8895199e419ddff64cd2b8bbfb072"
target_path: /home/user/debate-room/.claude/worktrees/agent-a8037828477dba2e4/src/styles/base.css
timestamp: 2026-11-29T04-57-49Z
slug: src-styles-base-css
---

⚠️ DEGRADED: single-context (delegated read-only run: implementer subagent, no sub-agent tool)

# Critique: print layer and base controls, `src/styles/base.css` (cross-cutting, ticket #95)

Surfaces: 01, 02, 02b, 05, 11, 13, 19, 71 · 390 and 1280 · dark and light · Mode: Operate. Compared with the first-pass snapshots the ticket links (Host planning 24/40, Home 25/36).

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                                                                           |
| --------- | ------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Disclosures show open/closed (plus folds to minus, aria-expanded); the dialog scrim makes the question the only lit thing           |
| 2         | Match System / Real World       | 3         | Glossary copy unchanged and right                                                                                                   |
| 3         | User Control and Freedom        | 3         | Destructive links still confirmed; Prompt Remove still has no undo                                                                  |
| 4         | Consistency and Standards       | 3         | Disabled links now quieter than enabled; one destructive-link look; one disclosure look; links and link buttons share the text edge |
| 5         | Error Prevention                | 2         | "Cancel the Room" still sits right under the primary (now quiet text, less of a target to hit by accident)                          |
| 6         | Recognition Rather Than Recall  | 3         | Unchanged                                                                                                                           |
| 7         | Flexibility and Efficiency      | 2         | Unchanged (no bulk actions)                                                                                                         |
| 8         | Aesthetic and Minimalist Design | 3         | Remove pills gone; the muted 1.5px edges on wells add some line density                                                             |
| 9         | Error Recovery                  | 3         | Unchanged                                                                                                                           |
| 10        | Help and Documentation          | 2         | Formats still unexplained (out of scope here)                                                                                       |
| **Total** |                                 | **27/40** | **Acceptable (68%)**, up from 24/40 on Host planning                                                                                |

## Mood scorecard

1. Atomic in a second: 1 (unchanged; the world arrives with #97/#98) · 2. Shapes doing work: 0 (out of scope) · 3. Spark / Two Big Shapes: 4 (spicy pills no longer compete as a second accent) · 4. Legible / cream paper: 4 (lift reads in both themes; tags, wells and status shapes hold 3:1) · 5. Motifs: 1 (the round-tipped disclosure plus and the lean).

## Design Specificity Verdict

**LLM assessment:** The shared layer now behaves like one print system: a deep-teal under-print on the night sky and a toasted-tan one on cream make every card a laid-down layer; ink outlines on the status shapes match the atomic drawing language. The surfaces themselves are still forms with atomic paint, which the surface tickets address.
**Deterministic scan:** CLI on 7 Vue sources: 0 findings. CDP on held states (13 light 390, 19 dark 390, 71 light 1280, 02b dark 390): `hard-offset-shadow` on cards and the primary (intentional: the Print Layer Rule); `nested-cards` on `article.dr-card--raised` and `div.invite.dr-card--raised` (the sanctioned raised inner card, no shadow; the lifted pack card the first pass found is gone); `low-contrast` #10181c on #1b2f38 for the Floor kidney's text (false positive: the detector can't see the SVG teal fill behind it); `kicker-above-heading` (owner decision to keep the eyebrow). Every link, link button and disclosure measured ≥44×44 on all four states; only the 22px checkbox boxes measure smaller, inside 48px whole-row labels.
**Visual overlays:** none (headless, read-only run).

## Overall Impression

The base controls now carry the hierarchy the screens need: one spark, quiet underlined actions on the text edge, and destructive links as spicy text rather than pills. The biggest remaining opportunity is atomic identity on the surfaces themselves.

## What's Working

- The lift is visible in both themes (≥1.5:1 between offset and ground, tested in `tokens.test.ts`).
- The confirm dialog darkens the page in both themes through `--scrim`.
- Row actions read as one quiet line: ↑ ↓ fade when unavailable, Edit in ink, Remove in spicy, all 44px targets.

## Priority Issues

- **[P2] "Cancel the Room" sits directly under "Open the Room"** · 13 · both · both · H5. **Fix:** space-6 above it, or move it to the Room settings card. **Command:** /impeccable layout.
- **[P2] Muted edges on every well and inner card add line density in long lists** · 13, 19 · both · both · H8. **Fix:** when the Lineup and Waiting Room are redesigned, prefer spacing and the orbit spine over boxed rows; keep the edge where a well must stand alone. **Command:** /impeccable distill.
- **[P2] The whole-night disclosure wraps to two lines at 390** · 13 · 390 · both · H8. **Fix:** shorter copy ("Plan a whole night") in the Lineup ticket (#109). **Command:** /impeccable clarify.

## Persona Red Flags

- **Sam (screen reader):** the disclosures are now real buttons with aria-expanded; reorder buttons still say "Move Prompt up" without naming the Prompt.
- **Casey (distracted, mobile):** Cancel the Room is quieter now but still adjacent to the primary.
- **Stranger on an invite link:** "Create a Room" on not-found is a 44px target with the focus ring.

## Minor Observations

- ↑ and ↓ are Unicode glyphs, not drawn icons (Lineup ticket).
- The disabled "Save" in Room settings keeps the dashed ring (correct for a secondary; dashed also means "people waiting" in the orbit language, worth revisiting).

## Questions to Consider

- Should row actions collapse into a ⋯ menu on the Lineup so each row shows only its Prompt?
- Is the muted edge the right long-term answer for wells, or should wells go once rows become electrons on a spine?

Run Notes: delegated run; Assessment A inline. Questions skipped: delegated run.
