---
target: Taking back Host control (Live) and the Ended visitor
p3_count: 2
url:
pr: 120
title: "Debate Room"
total_score: 30
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 0
p2_count: 1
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
target_fingerprint: "sha256:485cae6bf9108c8f7cd70ceac7075762c3c54b6dc57f54466845e5562b735206"
target_path: /home/user/debate-room/.claude/worktrees/agent-108-host-pin/src/components/HostPinForm.vue
timestamp: 2026-12-01T08-16-01Z
slug: src-components-hostpinform-vue
---

⚠️ DEGRADED: single-context (delegated implementer run: no sub-agent tool exposed; A scored inline before detector output was read)

# Critique: Taking back Host control (Live) and the Ended Room as a visitor, `src/components/HostPinForm.vue`

Surfaces: 10-visitor-host-pin-wrong, 10b-visitor-host-pin-checking, 11-ended-visitor, 12-visitor-host-pin-locked, and 06/09-visitor-join for the card foot · 390 and 1280 · dark and light · Mode: Operate. Second pass on #108, after PR review; previous snapshots 2026-11-28T23-53-42Z (23/40) and 2026-12-01T08-08-23Z (30/40).

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                       |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Checking state, focus on open and after a refusal; no Room name on the form     |
| 2         | Match System / Real World       | 3         | Host's voice throughout; "Download JSON" still jargon on Ended (T13)            |
| 3         | User Control and Freedom        | 3         | Quiet Back; the lockout names its way out (the Host link)                       |
| 4         | Consistency and Standards       | 3         | One PIN form, Live only; the Room refuses a PIN on Ended too; links on the edge |
| 5         | Error Prevention                | 3         | Digit field, in-page check, the rule stated before the first guess              |
| 6         | Recognition Rather Than Recall  | 3         | Help says where the PIN came from                                               |
| 7         | Flexibility and Efficiency      | 3         | Autofocus and refocus; autocomplete off still blocks password managers          |
| 8         | Aesthetic and Minimalist Design | 2         | No doubled lockout copy and no spark on a dead action, but still a generic form |
| 9         | Error Recovery                  | 4         | Each refusal says what's true now; a lockout gives the time left and the way in |
| 10        | Help and Documentation          | 3         | Two-sentence help: where the PIN came from, and the rule                        |
| **Total** |                                 | **30/40** | **Good** (23/40 on main)                                                        |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (while PIN entry is paused, Continue steps down: no orange on an action that can't succeed) · 4. Legible / cream paper: 3 · 5. Motifs: 1.

## Design Specificity Verdict

**LLM assessment:** Generic in form, specific in voice. Each sentence has one job: the help states the rule, the refusal states the now, the lockout alone names the Host link.
**Deterministic scan:** CLI on HostPinForm.vue, RoomPage.vue, PinField.vue, BusyButton.vue: 0 findings. CDP on 12 (390 light), 10 (1280 dark) and 06 (390 light): only hard-offset-shadow on `section.card` and `button.primary`, FP (DESIGN.md's lift and button offset); on 12 the primary no longer appears, since Continue is stepped down.

## Overall Impression

An honest door: only where it opens something (the Room now refuses a PIN on an Ended Room as well), it explains itself in two sentences, and when it's paused it stops asking for the move that can't work.

## What's Working

- "That PIN isn't right. 4 tries left." then "PIN entry is paused for 10 more minutes. Your Host link still gets you in.": short, true, and the Host link appears exactly once.
- No spark on a paused Continue; the error leads.
- Numbers come from PIN_MAX_FAILURES and PIN_LOCKOUT_MS in one place.

## Priority Issues

- **[P2] The Ended card is still a form letter** · 11 · both · both · Mood 1/2/5. Fix: a closing title card (T13). Command: /impeccable delight → layout.
- **[P3] No Room name on the PIN form** · 10, 12 · both · both · H1.
- **[P3] The card foot's hairline is 1.6:1 on cream** · 06, 09 · light · both · decorative only (DESIGN.md: line is for decorative hairlines); it reads in the captures.

## Persona Red Flags

- **Stranger (Jordan):** "Created this Room? I'm the Host" says it isn't for them.
- **Host who lost their device:** the rule up front, the time left when paused, and the Host link.
- **Sam (screen reader):** help is the field's description; the refusal is its error and takes focus back.
- **Casey (phone):** keypad returns after a wrong PIN; the lockout error wraps to two lines at 390.

## Minor Observations

- The Ended card's last paragraph keeps its bottom margin (cross-cutting `p` margin).
- `autocomplete="off"` still blocks password managers.

## Questions to Consider

- Should the Ended card tell the Host their Host link still works?
- Would ball tumblers make the tries countable without a sentence?
