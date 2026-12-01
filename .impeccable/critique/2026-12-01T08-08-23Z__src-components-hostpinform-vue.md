---
target: Taking back Host control (Live) and the Ended visitor
p3_count: 1
url:
pr:
title: "Debate Room"
total_score: 30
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
    { "n": 5, "score": 3 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 3 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 4 },
    { "n": 10, "score": 3 },
  ]
target_identity: "file:/home/user/debate-room/.claude/worktrees/agent-108-host-pin/src/components/HostPinForm.vue"
target_fingerprint: "sha256:2897240e41204802ddcbd576b7962cbbfbd1ae56b74be6cb7ca0888283739c08"
target_path: /home/user/debate-room/.claude/worktrees/agent-108-host-pin/src/components/HostPinForm.vue
timestamp: 2026-12-01T08-08-23Z
slug: src-components-hostpinform-vue
---

⚠️ DEGRADED: single-context (delegated implementer run: no sub-agent tool exposed; A scored inline before detector output was read)

# Critique: Taking back Host control (Live) and the Ended Room as a visitor, `src/components/HostPinForm.vue`

Surfaces: 10-visitor-host-pin-wrong, 10b-visitor-host-pin-checking, 11-ended-visitor, 12-visitor-host-pin-locked (new: the Live lockout; the Ended PIN form is gone), plus 06-visitor-join for the "I'm the Host" foot · 390 and 1280 · dark and light · Mode: Operate. Re-critique after #108; previous snapshot 2026-11-28T23-53-42Z scored 23/40.

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                      |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------------------------ |
| 1         | Visibility of System Status     | 3         | Checking state, focus on open, refocus after a refusal; no Room name shown     |
| 2         | Match System / Real World       | 3         | Host's voice throughout; "Download JSON" still jargon on Ended (T13)           |
| 3         | User Control and Freedom        | 3         | Quiet Back; lockout names its way out (the Host link)                          |
| 4         | Consistency and Standards       | 3         | One PIN form, Live only, always under its heading; links on the text edge      |
| 5         | Error Prevention                | 3         | Digit field, in-page check, tries and pause stated before the first guess      |
| 6         | Recognition Rather Than Recall  | 3         | Help says where the PIN came from                                              |
| 7         | Flexibility and Efficiency      | 3         | Autofocus and refocus; autocomplete off still blocks password managers         |
| 8         | Aesthetic and Minimalist Design | 2         | Back now quiet, but the screens are still a generic form and a form-letter end |
| 9         | Error Recovery                  | 4         | Names the problem, tries left, the pause length and the Host link              |
| 10        | Help and Documentation          | 3         | Inline help covers the PIN and the lockout; three sentences is the ceiling     |
| **Total** |                                 | **30/40** | **Good** (was 23/40)                                                           |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (one orange action per screen; Back no longer a second pill) · 4. Legible / cream paper: 3 · 5. Motifs: 1. Unchanged except 3: this ticket was copy, hierarchy and a removed door, not the end card.

## Design Specificity Verdict

**LLM assessment:** Still generic in form (a card, a field, an orange pill), but now specific in voice: the help and refusals are this product's rule told by its host. The Ended card is shorter and honest, though still a form letter, not an episode's end card (T13's job).
**Deterministic scan:** CLI on HostPinForm.vue, RoomPage.vue, PinField.vue, BusyButton.vue: 0 findings. CDP on 10 (390 dark), 11 (390 light), 12 (390 light, 1280 dark) and 06 (390 dark): only hard-offset-shadow on `section.card` and `button.primary`, FP (DESIGN.md's lift and button offset). The two text stragglers from the last run ("locked." and "closes." alone on a line) are gone.

## Overall Impression

The door is honest now: it's only where it opens something, it says what the PIN is and what happens if you guess wrong, and it steps aside for strangers ("Created this Room? I'm the Host" under a hairline at the card's foot).

## What's Working

- The lockout reads like a host: "4 more tries before PIN entry pauses for 10 minutes", then "paused for 7 minutes. Your Host link still gets you in."
- One weighty action: Continue is the only pill; Back is a link sitting on the text edge.
- The help's numbers come from the Room's own rule (PIN_MAX_FAILURES, PIN_LOCKOUT_MS), so copy and server can't drift.

## Priority Issues

- **[P2] The Ended card is still a form letter** · 11 · both · both · Mood 1/2/5. Fix: a closing title card (T13). Command: /impeccable delight → layout.
- **[P2] When locked, the error and the help both state the 10-minute pause** · 12 · both · both · H8. Fix: acceptable redundancy for now; could hide the help's lockout sentence while a pin-locked refusal shows. Command: /impeccable distill.
- **[P3] No Room name on the PIN form** · 10, 12 · both · both · H1. A Host with several Rooms can't confirm which one this is.

## Persona Red Flags

- **Stranger (Jordan):** "Created this Room? I'm the Host" tells them it isn't for them; no longer competes with Join.
- **Host who lost their device:** told up front how many tries, how long the pause lasts, and that the Host link always works.
- **Sam (screen reader):** the help is the field's description; the refusal is its error and takes focus back to the field.
- **Casey (phone):** the keypad comes back after a wrong PIN; Back is a 44px link.

## Minor Observations

- The Ended card's last paragraph keeps its 12px bottom margin, so the card's foot looks taller than its head (cross-cutting `p` margin).
- `autocomplete="off"` still blocks password managers.

## Questions to Consider

- Should the Ended card say how the Host gets back in (their Host link), now that the PIN door is gone?
- Would ball tumblers make the tries countable without a sentence?
