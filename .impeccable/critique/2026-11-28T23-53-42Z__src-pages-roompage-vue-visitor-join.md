---
target: Visitor joining a Live Room
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 26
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
    { "n": 4, "score": 3 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 3 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/pages/RoomPage.vue#visitor-join"
timestamp: 2026-11-28T23-53-42Z
slug: src-pages-roompage-vue-visitor-join
---

Method: dual-agent (A: T4 design review · B: T4 detector + CDP browser evidence)

# Critique: Visitor joining a Live Room, `src/pages/RoomPage.vue#visitor-join`

Surfaces: 06-visitor-join, 07-…participants-full, 08-…room-full, 09-…nickname-taken · 390 and 1280 · dark and light · Mode: Operate (stranger's first impression)

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                  |
| --------- | ------------------------------- | --------- | ---------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Counts live, but no Room context and no join-pending state |
| 2         | Match System / Real World       | 3         | Glossary-clean; "own limit" and "no room" phrasing leak    |
| 3         | User Control and Freedom        | 3         | Clear choices; no brand/home anchor                        |
| 4         | Consistency and Standards       | 3         | Native validation bubble; spark on an impossible action    |
| 5         | Error Prevention                | 2         | The Room-full form stays submittable                       |
| 6         | Recognition Rather Than Recall  | 3         | Options visible with hints and counts                      |
| 7         | Flexibility and Efficiency      | 2         | Nickname not remembered across Rooms on the device         |
| 8         | Aesthetic and Minimalist Design | 3         | Clean but generic; an empty half-screen                    |
| 9         | Error Recovery                  | 3         | Taken nickname excellent; full Room and empty name weak    |
| 10        | Help and Documentation          | 2         | No line on what Debate Room or a Round is                  |
| **Total** |                                 | **26/40** | **Acceptable**                                             |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 2 (in 08 the spark sits on an action with no possible move) · 4. Legible / cream paper: 3 · 5. Motifs: 1.

## Design Specificity Verdict

**LLM assessment:** Not specific. Strip Righteous and the orange pill and this is a generic "enter a name, pick a role" form. The only shape on any of the four states is the warning diamond inside a Notice. This is the page where the atom would explain the product fastest, and it isn't there.
**Deterministic scan:** CLI on 5 files: 0. CDP (16 states): hard-offset-shadow ×2 per state (FP, lift and button offset), script-error (FP, harness), and nested-cards on `p.dr-notice--warning` inside `section.card` at 390 only, in 07/08. That last one is borderline: the notice is an unfilled dashed callout, not a lifted card, so it's FP as a rule breach, but it supports A's reading that 08 stacks boxes (a notice plus a second error box after submitting).
**Visual overlays:** console evidence only, headless ("3 anti-patterns found").

## Overall Impression

Well-built form craft with no sense of arrival. The biggest opportunity: the atom as hero, with the Room as nucleus and the joined count as electrons on its orbit, plus a dashed empty slot for "you".

## What's Working

- The taken-nickname state (09) is exemplary: inline, specific, keeps the value, spicy outline plus ▲, never red or orange.
- Capacity handled thoughtfully: live counts, auto-switch to Spectator, dashed disabled rows that don't rely on colour.
- Form craft follows DESIGN.md: whole-row targets, ink selection, a 3px focus ring, ≥44px everywhere.

## Priority Issues

- **[P1] Never says where the stranger is** (no "Debate Room" on screen, no welcome, no Round-in-progress state) · 06–09 · both · both · PRODUCT principle 4, Mood 1. **Fix:** a header that names the app and the moment ("You're invited to a Debate Room") with an atom mark, plus one line on what happens. **Command:** /impeccable clarify + onboard.
- **[P1] Room full (08) is a dead end with the spark still lit** (a checked-disabled Spectator row; Join submits into a second redundant error; nothing says to wait) · 08 · both · both · Spark Rule, brand voice, H5. **Fix:** when both roles are full, drop the form and the spark; show a waiting state that relights when a place opens. **Command:** /impeccable harden + clarify.
- **[P1] No shape does any work on the stranger's first screen** · 06–09 · both · both · Mood 1/2/5, "the atom is the grammar". **Fix:** one atom hero (counts only, so nothing hidden leaks), with the title in its calm centre. **Command:** /impeccable bolder.
- **[P2] Empty submit shows the native "Please fill out this field." bubble** · 06 · both · both · DESIGN.md Inputs. **Fix:** `novalidate` and an inline error ("Pick a nickname so people know who you are."). **Command:** /impeccable harden. _Cross-cutting._
- **[P2] The phone's lower third and the laptop's margins are empty Night Sky** · 06–09 · both · both · Layout; Shapes (back-layer accents). **Fix:** a two-zone layout at 1280; a boomerang and ball starburst behind the card. **Command:** /impeccable layout. _Cross-cutting (`.shell`)._

## Persona Red Flags

- **Stranger, phone in a dim room on Discord:** legible, but no app name, no idea what they're joining, and the brightest thing above the card is a theme switch.
- **Jordan:** "Take part in the Rounds": what's a Round? In 08, presses the only lit thing and gets told off twice.
- **Casey:** retypes their nickname every Room; a place opening while they're in Discord re-enables rows silently.
- **Sam:** the theme toggle is the first Tab stop; in 08 focus skips straight to a Join that can't succeed.
- **Friend arriving mid-Round:** can't tell whether a Round is under way, or whether to watch.

## Minor Observations

- Drop "(Spectators have their own limit)"; the counts already say it.
- Join has no pending state (`aria-busy`).
- The mustard warning diamond is 1.87:1 on cream (cross-cutting, StatusIcon).
- The primary's 4px ink offset is a cream rim in dark and a heavy slab in light (cross-cutting, button.css).
- "I'm the Host" under Join is a second, confusing choice for strangers; make it quieter.

## Questions to Consider

- With the text blurred, what tells a stranger this is a discussion show and not a sign-in form?
- When the Room is full, is "press Join and be refused" ever right?
- Can the visitor learn a Round is in progress before choosing a role, without leaking anything?
