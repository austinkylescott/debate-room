---
target: Ended visitor and Host PIN form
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
    { "n": 9, "score": 3 },
    { "n": 10, "score": 1 },
  ]
target_identity: "file:/home/user/debate-room/src/components/HostPinForm.vue"
target_fingerprint: "sha256:db83543da56e48547bf5aaf139ad27e9bf51447c9e9c203bca2e7cff974c9a2c"
target_path: /home/user/debate-room/src/components/HostPinForm.vue
timestamp: 2026-11-28T23-53-42Z
slug: src-components-hostpinform-vue
---

Method: dual-agent (A: T5 design review · B: T5 detector + CDP browser evidence)

# Critique: Visitor after the Room ended + taking back Host control, `src/components/HostPinForm.vue`

Surfaces: 10-visitor-host-pin-wrong, 11-ended-visitor, 12-ended-visitor-host-pin · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                  |
| --------- | ------------------------------- | --------- | ---------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | No success state on Ended; focus vanishes on open and Back |
| 2         | Match System / Real World       | 3         | "Download JSON" and "R1·P1" are jargon for strangers       |
| 3         | User Control and Freedom        | 3         | Back exists; no forgot-PIN or lockout route                |
| 4         | Consistency and Standards       | 2         | Same form has a heading when Live, none when Ended         |
| 5         | Error Prevention                | 3         | Digit pattern good; browser bubble off-voice               |
| 6         | Recognition Rather Than Recall  | 2         | No hint where the PIN came from, or which Room this is     |
| 7         | Flexibility and Efficiency      | 2         | No autofocus; cleared field not refocused after an error   |
| 8         | Aesthetic and Minimalist Design | 2         | Generic; Back as heavy as the primary; Recap dense         |
| 9         | Error Recovery                  | 3         | Specific, with tries left; nothing after lockout           |
| 10        | Help and Documentation          | 1         | No inline help on what a Host PIN is                       |
| **Total** |                                 | **23/40** | **Acceptable**                                             |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (empty) · 4. Legible / cream paper: 3 (the dark "Ended" pill nearly vanishes; the error is the smallest text) · 5. Motifs: 1.

## Design Specificity Verdict

**LLM assessment:** Generic: a card, a password field, an orange button, an outline button and a table. The Ended screen is the last thing a group sees after its night, and it reads as a form letter, not an episode's closing card.
**Deterministic scan:** CLI: 0. CDP (12 states): two real but minor advisory findings, both stragglers: "locked." alone on line 2 of the PIN error (10, 390) and "closes." alone on the ended card (11/12, 1280); fix with `text-wrap: pretty`. The rest are FP: lift on cards and the primary, and the harness script-error. A caught the focus loss live; the detector can't.
**Visual overlays:** console evidence only, headless ("3 anti-patterns found").

## Overall Impression

A correct but contextless door and a flat sign-off. The biggest opportunity: the Ended card as a "that's the show" end card (see T13 Recap).

## What's Working

- The wrong-PIN error is specific and warm ("4 tries left"), tied to the field, and marked with ▲.
- The Spark Rule holds: one orange action, a neutral Ended tag, errors as spicy text and outline.
- The light theme is genuine cream paper.

## Priority Issues

- **[P1] Taking back Host control on an Ended Room gives nothing back** (a correct PIN just hides the link) · 11, 12 · both · both · H1. **Fix:** remove the link on Ended, or confirm "You're the Host again" with a Host-only action; at minimum say what it gives you. **Command:** /impeccable clarify → onboard. _Product question; see synthesis._
- **[P1] Focus is lost when the form opens and closes** (verified live) · 10–12 · both · both · PRODUCT a11y. **Fix:** focus the PIN field on open and after a rejection; return focus to the trigger on Back. **Command:** /impeccable harden. _Cross-cutting pattern in RoomPage._
- **[P1] The Ended screen is a form letter at the moment that ends the night** · 11, 12 · both · both · Mood 1/2/5, "Run it like a show". **Fix:** a closing title card with one atomic motif and "N took part · N Prompts"; expiry and download become a quiet second line. **Command:** /impeccable delight → layout. _Shared with T13._
- **[P2] The PIN form has no context** · 10, 12 · both · both · H4/H6/H10. **Fix:** one heading on both, help text ("The PIN you chose when you created this Room"), lockout copy, and the app's own error in place of the bubble. **Command:** /impeccable clarify.
- **[P2] Back is nearly as heavy as the primary** · 10, 12 · both · both · DESIGN.md Buttons. **Fix:** Back as a link or auto-width; align link buttons to the text edge. **Command:** /impeccable polish. _Cross-cutting (button.css)._

## Persona Red Flags

- **Stranger, phone in a dim room:** no Room or app name; "I'm the Host" leads nowhere; "Download JSON" means nothing.
- **Jordan:** "Your Host PIN": what PIN? Guesses and burns tries.
- **Sam:** focus lands at the top of the page after open and Back.
- **Casey:** after a wrong PIN the field empties and needs another tap to bring the keypad back.
- **Host who lost their device:** nothing on lockout length, or that the Host link still works.

## Minor Observations

- The Recap puts a space before each comma ("Ada (Disagree) , Linus") because of template whitespace (shared with T13).
- In dark, the plain "Ended" tag barely reads as a pill (cross-cutting, tag.css).
- The Moods-by-Prompt emoji headers are explained only by hover text.
- `autocomplete="off"` blocks password managers; no show-digits toggle.

## Questions to Consider

- If claiming Host on an Ended Room unlocks nothing, should the door be there at all?
- What would a 1958 TV end card look like here?
- Should PIN entry be ball tumblers, so tries left are countable rather than a sentence?
