---
target: The Floor, Timer, Moods, toasts, confirm
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 25
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 3
p2_count: 3
heuristics:
  [
    { "n": 1, "score": 2 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 2 },
    { "n": 5, "score": 3 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/FloorPanel.vue"
target_fingerprint: "sha256:58f2cc022e80f8b43c1c0a29d2d2a9312a2c5ea4d818f78dc999a70df22455d6"
target_path: /home/user/debate-room/src/components/FloorPanel.vue
timestamp: 2026-11-29T00-00-46Z
slug: src-components-floorpanel-vue
---

Method: dual-agent (A: T12 design review · B: T12 detector + CDP browser evidence)

# Critique: The Floor, Timer, Moods (incl. Mood Check-in), toasts and confirm dialogs, `src/components/FloorPanel.vue`

Surfaces: 60-floor-timer, 61-mood-check-in; Floor inside 22, 33, 35, 40; toasts 20; confirm 19 · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                            |
| --------- | ------------------------------- | --------- | -------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Floor holder off-screen; idle atom looks like speaking-without-timer |
| 2         | Match System / Real World       | 3         | Glossary right; strangers won't know what "Raise" does               |
| 3         | User Control and Freedom        | 3         | Lower hand, Take back, Cancel all present                            |
| 4         | Consistency and Standards       | 2         | Queue shown 4 ways; "has the Floor" ring missing in the kidney       |
| 5         | Error Prevention                | 3         | Removal confirmed; giving the Floor undoable                         |
| 6         | Recognition Rather Than Recall  | 3         | Raised hands sort first; names cut off                               |
| 7         | Flexibility and Efficiency      | 2         | No "give to next hand"; 15-row scroll                                |
| 8         | Aesthetic and Minimalist Design | 2         | Repeated queue text; a drifting starburst under the queue chips      |
| 9         | Error Recovery                  | 3         | Reconnecting toast has Retry and warm copy                           |
| 10        | Help and Documentation          | 2         | Nothing explains the Floor to a stranger                             |
| **Total** |                                 | **25/40** | **Acceptable**                                                       |

## Mood scorecard

1. Atomic in a second: 3 (kidney, atom, surfboard, hanging toasts; not the Host list or dialog) · 2. Shapes doing work: 2 (the atom's centre is empty decoration) · 3. Spark / Two Big Shapes: 2 (timer arc + primary Raise = two oranges in one kidney; the Check-in stripe stays orange after you answer) · 4. Legible / cream paper: 2 (dark: idle atom 1.29:1, ink orbits 2.17:1 on teal, orange arc 1.19:1, 18px timer digits, 9px queue chips, the dialog backdrop lightens) · 5. Motifs: 3.

## Design Specificity Verdict

**LLM assessment:** This part looks like nothing else: a teal kidney around an atom timer whose orange arc drains, a surfboard Check-in countdown, toasts hanging on strings. It falls apart at the joins: the atom's centre is empty when DESIGN.md says the nucleus is whoever has the Floor; the Host's Give list and the confirm dialog are generic; and the Floor card sits so low on a phone that the 3-second glance test fails.
**Deterministic scan:** CLI on 6 files: 0. CDP (12 states, toasts and dialog confirmed open): FP: lift on cards, toasts, dialog panel, primary; low-contrast on `.dr-floor__who small` in dark (it's on the teal kidney: 7.4:1 dark, 4.63:1 light; the light pair only just passes at 13px); "No one yet" at 3.0:1 under the open dialog's backdrop (corroborates A's backdrop finding). Real, minor: straggler "Prompts." (Waiting Room copy, 1280). `kicker-above-heading` is the eyebrow pattern. Note: B's computed-style check could not see A's graphic-contrast failures (orbit strokes and arc on teal), which A measured.
**Visual overlays:** console evidence only, headless ("5 anti-patterns found", matching the scan).

## Overall Impression

The most characterful component system in the app, with the atom misused. The biggest opportunity: the speaker as the nucleus with the timer arc around them, and the Floor visible on the first screen of every Round.

## What's Working

- Toasts hang on strings with the lean, the print shadow, status shapes, a spicy (not orange) error ring and Retry.
- The surfboard Check-in countdown; a Timer that is `role="timer"` and announces only at 30/10/0.
- Raise correctly steps down to an on-teal outline when the Stage awaits your move; the confirm dialog focuses Cancel and says exactly what happens.

## Priority Issues

- **[P1] Who has the Floor isn't on the first screen of a Round** (the card starts ~y 1280 of 2813 on 33) · 33, 35, 40, 60 · 390 · both · PRODUCT glance test. **Fix:** a compact Floor strip on the Stage, or the Floor card directly under the Prompt. **Command:** /impeccable layout. _Owner decision on the Stage's two big shapes (see synthesis)._
- **[P1] The atom's centre is empty; the speaker never appears inside the kidney** · 22, 33, 35, 60 · both · both · DESIGN.md "a nucleus is … whoever has the Floor". **Fix:** the speaker's large electron with the 3px primary ring at the centre, ringed by the timer arc; a dashed empty centre when no one has the Floor. **Command:** /impeccable bolder.
- **[P1] Floor graphics fail 3:1 in dark** · 22, 33, 40, 60, 61 · both · dark · PRODUCT a11y, Calm Centre. **Fix:** the dial fully inside the kidney's centre on one ground; strokes that pass on teal; a keyline on the arc. **Command:** /impeccable audit → polish.
- **[P2] The queue shown four ways; chips at 9px under a drifting starburst** · 33, 35 · 390 · both · 12px Floor, Calm Centre. **Fix:** one queue: small electrons with sky-diamond numbers on the outer orbit, clear of the drift shapes. **Command:** /impeccable distill.
- **[P2] Host Give-the-Floor is a wall of up to 15 identical rows** · 35, 19, 20 · 390 · both · cognitive load, H7. **Fix:** one "Give it to <next hand>" in the Raise slot; fold people without raised hands; Speaking timer above the list. **Command:** /impeccable layout. _Shared with T7/T8 (the duplicated roster)._
- **[P2] The dialog backdrop (ink at 35%) washes the dark page cream** · 19 · both · dark · theme parity. **Fix:** a ground-based scrim token. **Command:** /impeccable polish. _Cross-cutting (also T7)._

## Persona Red Flags

- **Stranger, phone in a dim room:** doesn't know what Raise does; never sees who's talking without scrolling past 15 people; half the atom vanishes in dark.
- **Casey:** the only feedback after raising a hand is grey text; the Floor is below the fold.
- **Sam:** 9px chips and 18px digits; orbits and arc fail 3:1 on teal.
- **Alex:** 15 "Give the Floor" links, no next-hand shortcut.
- **Host running a show:** scrolls between the Stage's calling aids and the Floor card.

## Minor Observations

- Timer digits are 18px; DESIGN.md's Count is 40px; aim for ≥24–28px.
- The Check-in stripe should step down from orange once you've answered.
- The Mood buttons touch inside the Check-in card at 390.
- At 1280 the kidney stays 420px and the Raise pill crosses its right edge.
- "Your hand is up" is muted; it's your own state and could be ink.
- The "Next: …" line overruns the kidney (T9 B).

## Questions to Consider

- If the speaker were the atom's centre, is the "On the Floor" text column needed at all?
- Should the kidney join the Stage (amoeba and kidney as the screen's two big shapes) instead of being a separate card?
- With built-in voice, the Floor will change on its own: what does the kidney do that a glance would catch?
