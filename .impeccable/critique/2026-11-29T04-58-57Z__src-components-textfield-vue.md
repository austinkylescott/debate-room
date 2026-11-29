---
target: Fields and their forms (TextField)
p3_count: 1
url:
pr:
title: "Debate Room"
total_score: 28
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
    { "n": 5, "score": 3 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 3 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/.claude/worktrees/agent-a793a53b5fa9a32cb/src/components/TextField.vue"
target_fingerprint: "sha256:829a7e973fe9341e218a8c32a9a2ce0c9e980b1468c42b49aba29037ccaeac91"
target_path: /home/user/debate-room/.claude/worktrees/agent-a793a53b5fa9a32cb/src/components/TextField.vue
timestamp: 2026-11-29T04-58-57Z
slug: src-components-textfield-vue
---

⚠️ DEGRADED: single-context (delegated read-only run: implementer agent, no sub-agent tool)

# Critique: the app's fields and their forms, `src/components/TextField.vue`

Surfaces: 01 Home, 01b Home sent empty, 06 Join, 06b Join sent empty, 09 nickname taken, 10 wrong Host PIN, 12 Ended + Host PIN, 13 Room settings · 390 and 1280 · dark and light · Mode: Operate. Compared with the first-pass snapshots for Home (25/36), Join (26/40) and the Host PIN form (23/40).

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                         |
| --------- | ------------------------------- | --------- | --------------------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Create, Join and the PIN now say they're working; Room settings Save still silent |
| 2         | Match System / Real World       | 3         | Host-voice messages; "Download JSON" elsewhere is still jargon                    |
| 3         | User Control and Freedom        | 3         | Back, Cancel and Escape hand focus back; no forgot-PIN route beyond the Host link |
| 4         | Consistency and Standards       | 3         | One field, one error pattern everywhere; PIN form heading differs Live vs Ended   |
| 5         | Error Prevention                | 3         | Checks before sending, blank-with-spaces caught; maxlength stops overlong input   |
| 6         | Recognition Rather Than Recall  | 3         | PIN help says where the PIN came from and that the Host link works                |
| 7         | Flexibility and Efficiency      | 3         | Focus lands on the field, returns after a refusal, Escape cancels row edits       |
| 8         | Aesthetic and Minimalist Design | 2         | Still a generic form; PIN help and error repeat "4 to 6 digits"                   |
| 9         | Error Recovery                  | 3         | Inline, specific, focused, announced; nothing new after a PIN lockout             |
| 10        | Help and Documentation          | 2         | PIN help added; Home still doesn't say what a Room or Round is                    |
| **Total** |                                 | **28/40** | **Good**                                                                          |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 3 (errors stay spicy outline + ▲, never orange) · 4. Legible / cream paper: 3 (spicy-light on cream reads well) · 5. Motifs: 1. Unchanged: this ticket is behaviour and voice, not the world (that's #98 and the surface tickets).

## Design Specificity Verdict

**LLM assessment:** The field itself is still a generic labelled input; what's specific now is the voice ("Pick a nickname so people know who you are.", "Your PIN needs 4 to 6 digits.") and the ▲ spicy error, which match the app's own error card rather than the browser's grey bubble in the wrong theme.
**Deterministic scan:** CLI on 8 sources: 3 advisories, all pre-existing in field.css (10px ▲ glyph, 0.875rem inline choice, 6px checkbox radius). CDP on 06b (390, dark) and 10 (390, light): 2 advisories each, the DESIGN.md lift shadow (false positives). The "locked." straggler from the first pass is gone (`text-wrap: pretty` on field errors).
**Visual overlays:** none (headless, read-only run).

## What's Working

- No browser bubble anywhere: an empty or malformed submit shows every field's own message at once, focuses the first, and sends nothing (before: "Please fill out this field." in a light-grey bubble over the dark theme).
- Focus never drops: PIN form opens on the PIN, Back returns to "I'm the Host", a wrong PIN refocuses the cleared field, rename and Prompt edit rows hand focus back to their trigger.
- Pending states: "Creating your Room…", "Joining the Room…", "Checking your PIN…" with the atom spinner, busy not disabled so focus stays put.

## Priority Issues

- **[P2] Room settings Save gives no pending state** · 13 · both · both · H1. **Fix:** busy label while the limit saves (the "Saved" toast confirms it after). **Command:** /impeccable harden.
- **[P2] PIN help and error say "4 to 6 digits" twice when the PIN is malformed** · 01b · both · both · H8. **Fix:** let the error replace the help's first sentence, or trim the help. **Command:** /impeccable clarify.
- **[P2] Help on Home doesn't explain Room, Round, Recap** · 01 · both · both · H10. Owned by the front-door ticket. **Command:** /impeccable onboard.
- **[P3] An Ended Room still offers "I'm the Host"** (owner decision 5 removes it) · 12 · both · both. Owned by #108.

## Persona Red Flags

- **Stranger, phone in a dim room:** sent empty, they now get one warm line under the field instead of a grey bubble; still no sense of what a Room is.
- **Sam (keyboard/screen reader):** errors are linked by `aria-describedby`, announced, and focus lands on the first problem. Two empty fields on Home announce twice in a row.
- **Casey (phone):** after a wrong PIN the keypad stays up on the refocused field.

## Minor Observations

- Hovering the limit field after an error shift shows its number spinner; browser default, harmless.
- The nickname counter now sits above the error rather than being replaced by it.

Questions skipped: delegated run.
