---
target: Live Middle Ground Stage
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 23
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
    { "n": 5, "score": 3 },
    { "n": 6, "score": 2 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 2 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/MiddleGroundStage.vue"
target_fingerprint: "sha256:8903eec4ccdf1b292735bfa0caab4fba7dee88b184ea95919b5cb7955fcca54a"
target_path: /home/user/debate-room/src/components/MiddleGroundStage.vue
timestamp: 2026-11-28T23-57-22Z
slug: src-components-middlegroundstage-vue
---

Method: dual-agent (A: T10 design review · B: T10 detector + CDP browser evidence)

# Critique: Live Middle Ground Stage (Participant choosing / revealed, Host peek in a crowd, Spectator), `src/components/MiddleGroundStage.vue`

Surfaces: 40–43 · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                     |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Chosen count buried; the reveal has no moment; "you" unmarked |
| 2         | Match System / Real World       | 3         | Bowl clear once filled; the empty drawing reads as a smiley   |
| 3         | User Control and Freedom        | 3         | Can step back after the reveal; Side pick warned as final     |
| 4         | Consistency and Standards       | 2         | Prompt not in the amoeba, unlike Spectrum                     |
| 5         | Error Prevention                | 3         | Host "Move" has no confirm or undo                            |
| 6         | Recognition Rather Than Recall  | 2         | Own electron unmarked; names truncated                        |
| 7         | Flexibility and Efficiency      | 2         | Per-row Move only; no compact crowd view                      |
| 8         | Aesthetic and Minimalist Design | 2         | Drawing and columns duplicate; Side names shown 3 times       |
| 9         | Error Recovery                  | 2         | Generic refusals                                              |
| 10        | Help and Documentation          | 2         | Nothing explains Middle Ground                                |
| **Total** |                                 | **23/40** | **Acceptable**                                                |

## Mood scorecard

1. Atomic in a second: 3 · 2. Shapes doing work: 2 (atoms and bowl hold people; no amoeba holds the Prompt) · 3. Spark / Two Big Shapes: 2 (orange `--primary-text` outline on the host Notice) · 4. Legible / cream paper: 2 (Prompt undersized, 11px SVG initials, crowd names cut to one letter) · 5. Motifs: 2.

## Design Specificity Verdict

**LLM assessment:** The atoms-and-bowl drawing is authored and specific: two Side atoms hold people as electrons, the avocado bowl takes those who step in. Everything under it is a generic three-column roster. Most importantly the Prompt is a bare 25.6px h1 with no amoeba, though DESIGN.md requires it and SpectrumStage already does it.
**Deterministic scan:** CLI on 6 files: 0. CDP (16 scans): FP: lift on cards and the Raise button; low-contrast on Floor `small` labels in dark (text on the teal kidney SVG); "Move" ×15 repeated-container-text (one per person, each titled); `kicker-above-heading` (eyebrow); `nested-cards` on the dashed host notice (not a card; but it echoes A's Spark-Rule point about its orange outline). No real detector findings.
**Visual overlays:** not run (dev server down at that step); the CDP scans ran in full. A also couldn't inspect live and worked from the captures and source; the "Step into the middle / Stay" choosing state has no capture and was judged from source.

## Overall Impression

A strong diagram dressed in a roster. The biggest opportunity: the amoeba holds the Prompt, and the drawing becomes the list (names on tap, as Spectrum's orbits do).

## What's Working

- The bowl keeps each person's Side colour, so "who crossed over" reads at a glance.
- Hidden choices are enforced server-side (`inMiddle: null`); your own electron doesn't move; the aria-label stays count-only.
- Warm copy at the decision ("Nobody sees your choice until the reveal"); `is-your-move` handles the Spark Rule deliberately.

## Priority Issues

- **[P1] The Prompt isn't held by the amoeba and isn't the largest thing on the Stage** · 40–43 · both · both · DESIGN.md Shapes + Do's. **Fix:** `ShapeZone variant="prompt"` at 30/34 with the Spicy Jost-700 switch. **Command:** /impeccable layout → bolder. _Cross-cutting with T11 (a shared Prompt component for all three Formats)._
- **[P1] Your own electron is unmarked on the Stage** · 42 · both · both · glance test; compass star = yours. **Fix:** a compass star / YOU marker in the drawing and the column. **Command:** /impeccable polish.
- **[P1, owner decision] Per-person "Chosen / Deciding" tags go to Playing people** (`middle-ground.ts:227`; Spectrum does the same with `lockedIn`, `spectrum.ts:187`). They reveal who has decided and the order, never what. Deliberate, but it conflicts with DESIGN.md's Don't ("only N of M locked in"). Bundled with the late-joiner question from T9 (`round.ts:645`).
- **[P2] The crowd layout collapses** (names cut to 1–4 characters, Side pill wraps, ~1,100px of columns, Reveal now ~1,650px down) · 41 · 390 · both · Whole-Name Rule, Talk over tap. **Fix:** the drawing plus one compact full-width list; count and Reveal now under the drawing. **Command:** /impeccable layout.
- **[P2] The reveal has no moment; the empty drawing reads as a smiley face** · 40, 42, 43 · both · both · "Run it like a show". **Fix:** a dashed shell over the bowl while hidden; at the reveal a one-shot starburst and headline count (reduced-motion fade). **Command:** /impeccable animate / delight.

## Persona Red Flags

- **Stranger, phone in a dim room:** lands on empty circles that look like a face; three lines of text to learn they must pick a Side; can't find themselves after the reveal.
- **Casey:** the Mood row touches the action buttons; Reveal now is a long scroll.
- **Sam:** 11px SVG initials; full names only in `title`, unreachable on touch.
- **Jordan:** five state words in one view (Staying, Deciding, Chosen, Stepping in, The middle).
- **Host with 15 people:** the drawing is tiny next to the list; Reveal now is a secondary button at the bottom.

## Minor Observations

- No gap between the Mood row and the buttons (cross-cutting, MoodPanel).
- "Hidden until the reveal" appears 2–3 times.
- Side colours borrow the Agree/Disagree pole fills; document whether intended.
- Bowl electrons sit across the bowl's top edge (Calm Centre).
- The host Notice's orange outline (cross-cutting, notice.css).

## Questions to Consider

- If the drawing shows everyone, why keep the three-column roster?
- What makes the reveal feel like the camera cutting to who walked forward?
- Should a late joiner on the same call see every choice that Spectators can't?
