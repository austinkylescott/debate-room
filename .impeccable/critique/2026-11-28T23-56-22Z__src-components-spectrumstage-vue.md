---
target: Live Spectrum Stage
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 22
max_score: 36
na_heuristics: 9
p0_count: 0
p1_count: 4
p2_count: 1
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 2 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 2 },
    { "n": 7, "score": 3 },
    { "n": 8, "score": 2 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/SpectrumStage.vue"
target_fingerprint: "sha256:6c1bc238b34c0234453f2f2fd6964f1f9422d05ba317581fd047f5601f301196"
target_path: /home/user/debate-room/src/components/SpectrumStage.vue
timestamp: 2026-11-28T23-56-22Z
slug: src-components-spectrumstage-vue
---

Method: dual-agent (A: T9 design review · B: T9 detector + CDP browser evidence)

# Critique: Live Spectrum Stage (Participant, Host peek / calling aids / Playing, Spectator, Co-Host), `src/components/SpectrumStage.vue`

Surfaces: 30–38 · 390 dark+light for all, 1280 dark for 30/33/35 · Mode: Operate (a Stage read in glances)

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                   |
| --------- | ------------------------------- | --------- | ----------------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Clear status; nothing says your position is hidden          |
| 2         | Match System / Real World       | 3         | The orbit reads well; the slider has no instruction         |
| 3         | User Control and Freedom        | 3         | Move after the reveal; orbits open and close                |
| 4         | Consistency and Standards       | 2         | Peek is a track, reveal is an orbit; orange on ~6 elements  |
| 5         | Error Prevention                | 2         | A Playing Host can Reveal before locking in, unconfirmed    |
| 6         | Recognition Rather Than Recall  | 2         | Calling on someone means finding them again in another card |
| 7         | Flexibility and Efficiency      | 3         | Page Up/Down jumps a notch; orbits keyboard-operable        |
| 8         | Aesthetic and Minimalist Design | 2         | Very long column; the crowd peek becomes a staircase        |
| 9         | Error Recovery                  | n/a       | No error states                                             |
| 10        | Help and Documentation          | 2         | No first-run line for the slider or the secrecy             |
| **Total** |                                 | **22/36** | **Acceptable (61%)**                                        |

## Mood scorecard

1. Atomic in a second: 2 (instant after the reveal; none before it or for Spectators) · 2. Shapes doing work: 3 (orbit, electrons, stars, amoeba carry information; the pink kidney and big boomerang behind the amoeba are decoration) · 3. Spark / Two Big Shapes: 1 (orange on ~6 elements, a gradient track, amoeba + orbit + Floor kidney stacked at 390) · 4. Legible / cream paper: 2 (orbit text under 12px at 390; crowd collisions) · 5. Motifs: 2.

## Design Specificity Verdict

**LLM assessment:** The revealed Spectrum is the most product-specific screen in the app. The orbit explains the Format in one picture. But the pre-reveal phase (positioning, peeking, spectating, waiting), the longest phase, is a plain heading, a gradient slider and list rows. The flagship only looks atomic after the reveal.
**Deterministic scan:** CLI on 9 files: 0. CDP (21 scans): one real finding: `small.dr-floor__next` ("Next: …") overruns the teal Floor kidney; the parts outside are `--on-teal` ink on `--surface`, ~1.3:1 in dark, confirmed by point probes at 1280 and 390, and the line box runs to x≈448 at 390 (overflow). Also real but minor: `unbalanced-heading` on the Prompt at 1280 ("…belongs on / pizza"), which A independently flagged (`text-wrap: balance`). FP: lift on cards and buttons; low-contrast on "On the Floor" and the h1 (on SVG fills); `side-tab` on the crowd markers' 2px stems; `nested-cards` on the dashed host notice; `kicker-above-heading` (the eyebrow pattern); script-error (harness, pre-fix). The detector didn't see the gradient track because the gauntlet's old "flat" exemption isn't a detector rule; A caught it.
**Visual overlays:** not run: the dev server went down before the overlay step (restarted afterwards). The CDP scans ran in full.

## Overall Impression

The signature lives here and is genuinely good after the reveal. The biggest opportunity: make the pre-reveal Stage the same picture (orbit skeleton, amoeba held throughout) so the atom grammar runs through the whole Round.

## What's Working

- The orbit is a true signature, with unusually good accessibility (toggle group named with every count; each orbit labelled with its people).
- The server properly enforces hidden positions for Playing people (nulled positions, join order), and the Host peek is honestly labelled.
- Warm, glossary-clean copy that says what to do next; a light mode of equal standing.

## Priority Issues

- **[P1, owner decision] A Participant who joins mid-Prompt sees every position before the reveal** (`round.ts:645`, `seesHidden = !playing && !isSpectator`; shared with Middle Ground). Deliberate and tested ("seeing this one gives a late joiner nothing for the next"), and consistent with GLOSSARY "Playing", but it conflicts with DESIGN.md's Host/Co-Host-only peek, and a late joiner on the call can relay positions. · 31/32/37 path · both · both · PRODUCT principle 2. **Fix:** owner decides; if tightened, late joiners see what Spectators see, and GLOSSARY/DESIGN.md are aligned. Not a styling fix.
- **[P1] The pre-reveal Stage has no atomic grammar** (the Prompt leaves its amoeba; position is a gradient slider, which also breaks the Print Layer Rule) · 30–32, 36–38 · both · both · Mood 1/2. **Fix:** the amoeba in every step; the track drawn as the orbit's ink arc with five starburst notches, a compass-star thumb and flat pole-coloured segments; the peek as dimmed electrons on that arc. **Command:** /impeccable shape → bolder.
- **[P1] Orbit text falls below the 12px Floor at 390** (initials ~10px, notch labels ~10.9px, hand numbers ~8px, because the SVG scales to 0.91×); crowd labels collide with rings · 33–35 · 390 · both · 12px Floor, Calm Centre. **Fix:** text sized independently of the drawing; labels clear of rings. **Command:** /impeccable typeset + layout. _Cross-cutting (SVG text scaling, also the Floor atom)._
- **[P1] The Host can't act on the calling aids where they appear** ("Who to call on" in the Stage; Give the Floor in a 16-row list in another card; `.marker.apart` is dead code on the orbit) · 35 · both · both · Talk over tap. **Fix:** Give the Floor on each call-on row; ring those people on the orbit. **Command:** /impeccable layout.
- **[P2] Orange is overloaded on the revealed Stage** (amoeba, Revealed pill, your star, speaker ring, slider thumb, primary, host notice border via `--primary-text`); the "you can move now" slider sits a screen or two below the orbit · 31, 33–35, 37 · both · both · Spark Rule. **Fix:** ink host-notice border; a mustard thumb after the reveal; DESIGN.md settles whether the amoeba counts; the slider moves up under the orbit. **Command:** /impeccable colorize + layout → document.

## Persona Red Flags

- **Stranger, phone in a dim room:** nothing promises their position is hidden; orbit text too small to find yourself in 3s.
- **Casey:** after the reveal the slider is below the fold; the Mood row touches Lock in.
- **Sam:** peek markers announce names, not positions; crossing a notch is silent.
- **Host:** "Who to call on" to Give the Floor means scrolling to another card and hunting.
- **Riley:** the crowd peek stacks 12 rows of names with pointer lines running through other names.

## Minor Observations

- The "Next: …" Floor line overruns the kidney (B; shared with T12).
- The Prompt is 26px; DESIGN.md says 30px (cross-cutting, zone.css).
- The Spectator view draws an empty track and offers no way to react, though PRODUCT says Spectators may react.
- Before the reveal, Playing people see _who_ has locked in, more than DESIGN.md's "only N of M" (owner decision, bundled with the leak question).
- "How it moved" is a generic bar table.
- No gap between Lock in and the Mood row.

## Questions to Consider

- If the orbit is the grammar, why is the peek a track? Should hidden and revealed be the same picture, dimmed?
- Should the orbit itself be the control after the reveal (drag your electron: a literal quantum jump)?
- Is the amoeba's orange really "your move"? If not, should it give up the spark?
