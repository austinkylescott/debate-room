---
target: Visitor during Planning (Lineup Preview)
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 15
max_score: 28
na_heuristics: 5,7,9
p0_count: 0
p1_count: 3
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 2 },
    { "n": 2, "score": 2 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 3 },
    { "n": 6, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 10, "score": 1 },
  ]
target_identity: "file:/home/user/debate-room/src/components/LineupPreview.vue"
target_fingerprint: "sha256:f2f49c558b14334523168b01708cf8f4aa102eae071ead5ed77ccae099d61c92"
target_path: /home/user/debate-room/src/components/LineupPreview.vue
timestamp: 2026-11-28T20-55-27Z
slug: src-components-lineuppreview-vue
---

Method: dual-agent (A: T3 design review · B: T3 detector + CDP browser evidence)

# Critique: Visitor during Planning (the Lineup Preview), `src/components/LineupPreview.vue`

Surface: 05-visitor-planning-preview · 390 and 1280 · dark and light · Mode: Operate/Read

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                   |
| --------- | ------------------------------- | --------- | ----------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | No sign the page is live and listening for the Room to open |
| 2         | Match System / Real World       | 2         | Formats unexplained; product never named on screen          |
| 3         | User Control and Freedom        | 3         | Fine; "I'm the Host" is the way out                         |
| 4         | Consistency and Standards       | 3         | Outlined Format tags read like buttons                      |
| 5         | Error Prevention                | n/a       | Read-only                                                   |
| 6         | Recognition Rather Than Recall  | 2         | Spectrum / Middle Ground must be learned later              |
| 7         | Flexibility and Efficiency      | n/a       | Passive read                                                |
| 8         | Aesthetic and Minimalist Design | 2         | Clean but flat; no hierarchy, no world                      |
| 9         | Error Recovery                  | n/a       | No errors possible                                          |
| 10        | Help and Documentation          | 1         | No "what is this" where strangers land                      |
| **Total** |                                 | **15/28** | **Acceptable (54%)**                                        |

## Mood scorecard

1. Atomic in a second: 1/4 · 2. Shapes doing work: 0/4 (0 SVGs in `<main>`) · 3. Spark / Two Big Shapes: 4/4 (because it's empty) · 4. Legible / cream paper: 2/4 (Prompts are 16px; light-theme Prompt wells are 1.11:1 and vanish) · 5. Motifs: 0/4.

## Design Specificity Verdict

**LLM assessment:** Generic. Take away Righteous and the card lean and this is a stock "event not started" card with a numbered list. "Debate Room" never appears on screen. A stranger from an invite link sees nothing of the atomic world and nothing that builds anticipation for the night.
**Deterministic scan:** CLI on 3 files found 0. The CDP scan in 4 states found hard-offset-shadow on `section.card` ×4 (FP, lift) and script-error ×4 (FP, harness). There are no real detector findings. The detector can't see the missing world or the 1.11:1 wells (decorative containers aren't text contrast), both of which A caught.
**Visual overlays:** console evidence only, headless ("1 anti-pattern found", the lift).

## Overall Impression

The Preview is the poster for the night, and right now it's a "closed" sign. The biggest opportunity: the dashed outer orbit shell (DESIGN.md: "the outer dashed shell holds people waiting") as the one big shape that holds the wait, with one slow electron as the live pulse.

## What's Working

- Surprise Prompts are stripped on the server (`previewLineup`), and the copy keeps the secret warmly.
- A sound heading outline, correct GLOSSARY terms, a 44px "I'm the Host" target, and muted text at AA in both themes.
- A consistent print-layer card system (lift, boomerang corners, raised nesting); #74 fixed the vanishing Format tag.

## Priority Issues

- **[P1] No atomic world: no shape, no accent palette, no product name** · 05 · both · both · Mood 1/2/5. **Fix:** the dashed orbit shell as the big shape with the h1 in its calm centre, a wordmark eyebrow, and small accents in the margins. **Command:** /impeccable bolder → layout.
- **[P1] A stranger isn't told what Debate Room is, what the Formats mean, or what joining involves** · 05 · both · both · PRODUCT principle 4. **Fix:** one host-voiced explainer line, a one-line blurb per Format on each Round card, "you'll pick a nickname…", and the Host's name. **Command:** /impeccable clarify.
- **[P1] Nothing shows the page is live, so the wait feels dead** · 05 · both · both · Nielsen 1. **Fix:** "Watching for the Host to open the Room…" with a slow electron on the shell (static under reduced motion), and a polite announcement when the page switches to Join. **Command:** /impeccable animate + clarify.
- **[P2] The Lineup reads as a to-do list, not a show's running order** · 05 · both · both · "Run it like a show". **Fix:** Round numbers in an ink ball-starburst badge, Prompts at Title size, Middle Ground Sides as leaf pills in the pole fills, Surprise as a sparkle in a dashed "sealed" well. **Command:** /impeccable bolder + typeset.
- **[P2] Light-theme inner containers dissolve** (Prompt wells 1.11:1, raised on surface 1.29:1, the Planning tag barely a pill) · 05 + shared · both · light · Mood 4. **Fix:** a `--line` hairline on wells, an outline on the Planning tag. **Command:** /impeccable polish. _Cross-cutting (lineup.css, tag.css, the raised-on-surface step)._

## Persona Red Flags

- **Jordan:** Spectrum and Middle Ground are unexplained; the product is never introduced.
- **Casey:** after switching back from Discord, can't tell whether the page is still connected or the Lineup changed.
- **Sam:** the switch to Join is silent; the h2 reads "The Lineup 2 Rounds".
- **Invite-link stranger, phone in a dim room:** knows "not open yet" in 3s, but not what they were invited to, by whom, or why it'll be fun.

## Minor Observations

- The h2 count concatenates into its accessible name (cross-cutting `.count` pattern).
- An empty Lineup says "0 Rounds" and "hasn't planned any Rounds" in the same breath.
- "I'm the Host" carries content weight; it belongs quieter, at the card's foot.
- `overflow-wrap: anywhere` on Prompts can split words mid-word.
- At 1280 it's the phone column centred (cross-cutting).

## Questions to Consider

- Should the Preview be a Googie marquee with the Lineup as the bill, rather than a "closed" notice?
- Should visitors already appear in the outer shell as dashed-orbit electrons, so waiting becomes gathering (#5)?
- Should Surprise Prompts be a teaser ("2 Surprises tonight") rather than a muted footnote?
