---
target: Room edge states
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 13
max_score: 32
na_heuristics: 5,7
p0_count: 0
p1_count: 3
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 1 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 1 },
    { "n": 4, "score": 2 },
    { "n": 6, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 1 },
    { "n": 10, "score": 1 },
  ]
target_identity: "file:/home/user/debate-room/src/pages/RoomPage.vue#edge-states"
timestamp: 2026-11-28T23-53-42Z
slug: src-pages-roompage-vue-edge-states
---

Method: dual-agent (A: T2 design review · B: T2 detector + CDP browser evidence)

# Critique: Room edge states (Room not found, page not found, removed, connecting), `src/pages/RoomPage.vue#edge-states`

Surfaces: 02-room-not-found, 02b-page-not-found, 03-room-connecting, 04-room-removed · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                      |
| --------- | ------------------------------- | --------- | -------------------------------------------------------------- |
| 1         | Visibility of System Status     | 1         | Connecting: static muted text, no timeout, not announced       |
| 2         | Match System / Real World       | 3         | Glossary words; "try again", but nothing to retry              |
| 3         | User Control and Freedom        | 1         | Removed has no exit; connecting has no escape                  |
| 4         | Consistency and Standards       | 2         | Removed lacks the exit others have; connecting lacks a heading |
| 5         | Error Prevention                | n/a       | No input                                                       |
| 6         | Recognition Rather Than Recall  | 2         | Doesn't show the code tried or say who to ask                  |
| 7         | Flexibility and Efficiency      | n/a       | Single-step dead ends                                          |
| 8         | Aesthetic and Minimalist Design | 2         | Minimal but empty and generic; phone is 75% blank              |
| 9         | Error Recovery                  | 1         | Can't tell a typo from an expired Room; wrong next step        |
| 10        | Help and Documentation          | 1         | A stranger never learns what Debate Room is                    |
| **Total** |                                 | **13/32** | **Poor (41%)**                                                 |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (empty) · 4. Legible / cream paper: 3 (the 23px link and dim connecting text cost a point) · 5. Motifs: 0.

## Design Specificity Verdict

**LLM assessment:** These could be any app's error screens. The only Atomic signs are the Righteous headline, the card lean and the print shadow, on the exact screens a stranger with a stale invite link sees first. The atom picture fits "connecting", "not here" and "outside the Room" almost literally, and none of it is used.
**Deterministic scan:** CLI on 3 files: 0. CDP scans (16 states): hard-offset-shadow on `section.card` (FP, lift) and script-error (FP, harness; fixed in f7ca754). No real detector findings. The detector can't see the missing exits, the never-ending wait, or the 104×23px link, all of which A measured live.
**Visual overlays:** console evidence only, headless.

## Overall Impression

Dead ends that stay dead. The biggest opportunity: each edge state gets one atom-grammar picture with a job, and a real next step.

## What's Working

- Colours are right in both themes; light reads as cream paper.
- Short glossary copy; the 7-day expiry line in 02 is the most useful sentence of the four.
- Safe branch order (missing → removed → connecting) before any Room data shows.

## Priority Issues

- **[P1] Removed is a trap with cold copy** · 04 · both · both · H3, PRODUCT voice. **Fix:** a secondary pill "Start your own Room"; warm copy ("The Host took you out of this Room. You can still start your own."); drop "from this device". **Command:** /impeccable clarify → harden.
- **[P1] Connecting is a silent wait that never ends** · 03 · both · both · H1, PRODUCT a11y. **Fix:** a headed state with a large atom loader (static under reduced motion), announced as status; after ~8–10s "Still trying… check your connection" plus Try again wired to the existing `reconnect`; show "reconnecting" the same way. **Command:** /impeccable harden + animate.
- **[P1] Room not found sends strangers the wrong way** · 02 · both · both · H9, H6, "Strangers in a minute". **Fix:** lead with "Ask whoever sent the link for a fresh one", show the code tried, and make "Create a Room" a secondary pill with one line on what Debate Room is. **Command:** /impeccable clarify + onboard.
- **[P2] No Atomic character on any edge state** · all · both · both · Mood 1/2/5. **Fix:** 03 the atom assembling; 02 an empty dashed shell; 04 a lone neutral electron outside a shell; 02b an ink compass star pointing home. **Command:** /impeccable bolder / delight.
- **[P2] Action links are 104×23px** · 02, 02b · both · both · PRODUCT 44px. **Fix:** a secondary pill or a 44px link minimum. **Command:** /impeccable polish. _Cross-cutting (base.css links)._

## Persona Red Flags

- **Stranger, phone in a dim room:** a grey card and a 23px link to make a Room they didn't come for; on bad wifi they wait forever with nothing moving.
- **Jordan:** "Check the link and try again", with nothing to try. 02b has no sentence at all.
- **Sam:** connecting is never announced; the page title never changes.
- **Removed Participant:** a flat enforcement line after an awkward moment on the call, with no exit.
- **Host returning after 7+ days:** the copy calls their Host link an "invite link" and never says "expired".

## Minor Observations

- Connecting text is muted although it's the screen's whole message.
- The theme toggle is the loudest control on every dead end (cross-cutting).
- These still use the old `.card` (25.6px headline) rather than `.dr-card` (cross-cutting).
- The page title doesn't follow state (cross-cutting).

## Questions to Consider

- If the atom is the grammar, why isn't connecting an atom assembling as you join?
- Should a dead link win the stranger over, or get them back to their friend fast? Today it does neither.
- Is "can't rejoin from this device" for the person, or a server rule leaking into copy?
