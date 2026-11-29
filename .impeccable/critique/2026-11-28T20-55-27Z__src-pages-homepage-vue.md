---
target: Home (create a Room)
p3_count: 0
url: "http://localhost:5199/"
pr:
title: "Debate Room"
total_score: 25
max_score: 36
na_heuristics: 7
p0_count: 0
p1_count: 2
p2_count: 3
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 3 },
    { "n": 5, "score": 3 },
    { "n": 6, "score": 3 },
    { "n": 8, "score": 3 },
    { "n": 9, "score": 2 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/pages/HomePage.vue"
target_fingerprint: "sha256:7dc8c3083c3d4b14df1284548d704e8b20d5a9312bf8b69bf782dd26e40d4ed1"
target_path: /home/user/debate-room/src/pages/HomePage.vue
timestamp: 2026-11-28T20-55-27Z
slug: src-pages-homepage-vue
---

Method: dual-agent (A: T1 design review · B: T1 detector + CDP browser evidence)

# Critique: Home (create a Room), `src/pages/HomePage.vue`

Surface: 01-home · 390x844 and 1280x800 · dark and light · Mode: Operate (front door)

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                          |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------------ |
| 1         | Visibility of System Status     | 3         | Spinner and counter work; nothing says what happens after creating |
| 2         | Match System / Real World       | 3         | Asks for a "Host PIN" before explaining what a Host is             |
| 3         | User Control and Freedom        | 3         | Host link shown once; the PIN is the only fallback                 |
| 4         | Consistency and Standards       | 3         | Browser validation bubbles beside the app's own ▲ spicy errors     |
| 5         | Error Prevention                | 3         | Good limits and defaults; PIN typed blind                          |
| 6         | Recognition Rather Than Recall  | 3         | Two secrets (PIN, Host link) to keep within a minute               |
| 7         | Flexibility and Efficiency      | n/a       | One-time, three-field form; Enter submits                          |
| 8         | Aesthetic and Minimalist Design | 3         | Clean but anonymous; nothing says "brand"                          |
| 9         | Error Recovery                  | 2         | Browser bubbles: wrong theme, vanish, generic wording              |
| 10        | Help and Documentation          | 2         | Nothing explains Rooms, Rounds or what comes next                  |
| **Total** |                                 | **25/36** | **Acceptable (69%)**                                               |

## Mood scorecard (brief)

1. Atomic in a second: 1/4. Only Righteous and the palette say "era".
2. Shapes doing work: 0/4. No shapes at all.
3. Spark / Two Big Shapes: 3/4. One orange and no big shapes; it complies only because nothing is there.
4. Legible in the dark / cream paper: 3/4. Strong contrast and real cream paper, but the dark lift is 1.13:1 on ground, so card edges dissolve.
5. Motif deployment: 0/4.

## Design Specificity Verdict

**LLM assessment:** Home has no design of its own. Without the Righteous wordmark and the warm tokens it is a stock one-card sign-up form any product could ship. None of the atomic world shows up (no atom, orbit or shape), only the boomerang corners and a lift that barely reads. At 1280 it is the 560px phone column centred in bare ground, which DESIGN.md Layout explicitly says not to do.
**Deterministic scan:** CLI on 6 markup files found 0 findings (exit 0; the scan doesn't judge layout). The CDP scan of 01-home in 4 states found 3 hits each: hard-offset-shadow on `section.card` and `button.primary` (FP, DESIGN.md lift and button offset), plus script-error (FP, a harness init-script bug, since fixed in f7ca754). The detector caught nothing A missed, and it can't see A's main point: the absence of the world.
**Visual overlays:** injected into a headless page only, as console evidence ("2 anti-patterns found", the two lifts). No user-visible overlay exists in this cloud session.

## Overall Impression

Correct, accessible, and anonymous. This is the one page every Host sees first, and it carries none of the world. The biggest opportunity: an atom emblem and wordmark that teach the grammar before the first Room exists.

## What's Working

- A short, correct flow. Server refusals land on the right field with ▲ spicy errors and role=alert.
- Solid accessibility basics: real labels, aria-describedby, 48px inputs, a 52px primary button, a 3px focus ring, aria-busy with the atom spinner.
- Light mode genuinely reads as cream paper, and exactly one thing is orange.

## Priority Issues

- **[P1] The front door is a generic form with no atomic world** · 01 · both · both · Mood 1/2/5 and the Overview ("the atom is the app's grammar"). **Fix:** a "Debate Room" wordmark with an atom emblem (ink nucleus, dashed orbits, mustard/teal/avocado electrons) as Home's one big shape, plus small back-layer shapes (boomerang, ball starburst, sparkle) in the margins, never crossing text. **Command:** /impeccable bolder → layout. _Surface-specific (the emblem becomes a shared component)._
- **[P1] The "Your Room is ready" high point is framed as a warning** · created state · both · both · PRODUCT voice and peak-end. **Fix:** a starburst behind the heading, the next step ("Next: invite people and build your Lineup"), and a calmer, shorter save-the-link Notice. **Command:** /impeccable delight + clarify.
- **[P2] Form checks use browser validation bubbles** · 01 · both · both · DESIGN.md Inputs (aria-invalid, spicy outline and message). **Fix:** `novalidate`, with checks routed through `field__error` in the host's voice. **Command:** /impeccable harden. _Cross-cutting (TextField, every form)._
- **[P2] The lift shadow is nearly invisible** (1.13:1 dark, 1.33:1 light), so the Print Layer Rule doesn't read · all surfaces · both · both · Print Layer Rule. **Fix:** a stronger lift token, updated in DESIGN.md, tokens.css and design.json together. **Command:** /impeccable polish → document. _Cross-cutting (tokens)._
- **[P2] At 1280 it's the phone column centred in bare ground** · 1280 · both · Layout. **Fix:** two zones (emblem, wordmark and a three-step "Lineup → Round → Recap" beside the form card). **Command:** /impeccable layout. _Cross-cutting (`.shell`)._

## Persona Red Flags

- **Jordan (first-timer):** doesn't know what a Room, a Round or a Host is. Does "Participant limit" include me? Spectators?
- **Casey (one-handed phone):** types the PIN blind; the browser bubble vanishes when the keyboard reflows.
- **Sam (keyboard / screen reader):** the first tab stop is the theme toggle; browser bubbles are announced inconsistently.
- **Host who found the app publicly:** with no testimonials, the look is the only persuasion, and Home doesn't show it.

## Minor Observations

- The h1 is 25.6px and DESIGN.md defines no wordmark size (type scale).
- No meta description or social-preview tags.
- The "0/20" counter shows before anyone types.
- The Notice's mustard diamond is 1.87:1 on cream, below the 3:1 rule for graphics (cross-cutting, StatusIcon).
- The Participant limit is editable in the Room, so Home could drop it.

## Questions to Consider

- If a stranger screenshots this page, would anyone recognise the atomic living room?
- Should creating a Room take only a nickname, with the PIN and limit moved into Planning?
- What if Home showed the grammar directly: you as the nucleus, the friends you're about to invite as electrons?
