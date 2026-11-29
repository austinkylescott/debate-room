---
target: Ended Room and Recap
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 16
max_score: 32
na_heuristics: 5,9
p0_count: 0
p1_count: 2
p2_count: 3
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 2 },
    { "n": 3, "score": 2 },
    { "n": 4, "score": 2 },
    { "n": 6, "score": 2 },
    { "n": 7, "score": 1 },
    { "n": 8, "score": 2 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/RecapPanel.vue"
target_fingerprint: "sha256:02993d91e7d5d3c460da0ed0c72d131f15d8e5516fe650ad358731fb6134dba2"
target_path: /home/user/debate-room/src/components/RecapPanel.vue
timestamp: 2026-11-28T23-58-20Z
slug: src-components-recappanel-vue
---

Method: dual-agent (A: T13 design review · B: T13 detector + CDP browser evidence)

# Critique: Ended Room and the Recap (ended, and the live "Recap so far"), `src/components/RecapPanel.vue`

Surfaces: 70-ended-recap-participant, 71-live-recap-open, 11-ended-visitor · 390 and 1280 · dark and light · Mode: Read

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                            |
| --------- | ------------------------------- | --------- | ---------------------------------------------------- |
| 1         | Visibility of System Status     | 3         | Ended, "so far" and "Not revealed yet" are clear     |
| 2         | Match System / Real World       | 2         | JSON, R1·P1, unlabelled 0:00, "settled near"         |
| 3         | User Control and Freedom        | 2         | The Ended page has no way out (no Home, no new Room) |
| 4         | Consistency and Standards       | 2         | Atomic Spectrum on the Stage vs grey bars here       |
| 5         | Error Prevention                | n/a       | Read-only                                            |
| 6         | Recognition Rather Than Recall  | 2         | Codes and emoji-only columns need decoding           |
| 7         | Flexibility and Efficiency      | 1         | Only JSON; no share, copy or per-Round collapse      |
| 8         | Aesthetic and Minimalist Design | 2         | A grid of zeros; nothing stands out                  |
| 9         | Error Recovery                  | n/a       | No error states                                      |
| 10        | Help and Documentation          | 2         | Footnote reads like a spec                           |
| **Total** |                                 | **16/32** | **Acceptable (50%)**                                 |

## Mood scorecard

1. Atomic in a second: 1 · 2. Shapes doing work: 0 · 3. Spark / Two Big Shapes: 2 (empty; no "your move" at the end at all) · 4. Legible / cream paper: 3 (13px dense rows, truncated Prompt, 7-column table) · 5. Motifs: 0.

## Design Specificity Verdict

**LLM assessment:** Generic: an analytics log with a "Download JSON" button, grey bars, a 7-column emoji grid of zeros and bulleted sentences. PRODUCT calls this the night's end card, yet it's the only Room-state surface with no atomic shapes. The live Stage right above it (71) shows the same Spectrum results atomically, and the Recap redraws them as grey bars.
**Deterministic scan:** CLI on 4 files: 0. CDP (12 states): two real, minor wrapping issues at 1280: a straggler "closes." (RecapPanel.vue:144) and the unbalanced Prompt h1 on the live Stage (also in T9). FP: lift ×36; low-contrast on the h1 and "On the Floor" in 71 dark (text on the orange amoeba ~6:1 and teal kidney ~7.5:1 SVG fills). The detector can't judge A's main point, which is the missing end-card moment.
**Visual overlays:** not run: the shared live-server kept exiting (another agent's stop on the shared state file), so detect.js never loaded. The CDP scans ran in full.

## Overall Impression

The data for a great end card exists (who changed their mind, chair takeovers, Mood→move links); the presentation is a spreadsheet. The biggest opportunity: open the Ended screen with the amoeba holding the night's standout Prompt and the cast as electrons, with the log below.

## What's Working

- Rich, episode-worthy data: reveals, moves, chair Exchanges with removal votes, Mood→move links ("Ada went 😂, then moved…").
- Event lines in the host voice with correct GLOSSARY terms.
- Good contrast in both themes; Whole-Name Rule followed; the live Recap stays out of the way in a disclosure.

## Priority Issues

- **[P1] The Recap is a log, not an end card** (no headline moment, no shapes, no warmth at the peak-end) · 70, 11 · both · both · PRODUCT "feels like an episode", Mood 1/2/5. **Fix:** amoeba holds the night's standout Prompt (most minds changed), a headline row ("3 Rounds · 6 Prompts · 9 people"), a thank-you line, the cast as electrons; the log moves underneath. **Command:** /impeccable bolder → layout. _Shares the Ended card with T5._
- **[P1] Spectrum results are drawn as grey bars instead of the app's notch language** · 70, 71, 11 · both · both · Shapes, H4. **Fix:** a static notch row with before→after counts, leaf poles in disagree/agree fills, the viewer's notch as the compass star. **Command:** /impeccable bolder. _Cross-cutting (SpectrumSummary + summary.css shared with the Stage's summary card)._
- **[P2] The ending has no next step; the only action is "Download JSON"** · 70, 11 · both · both · principle 4, H3/H7. **Fix:** one spark primary ("Start your own Room" / Host: "Run another night"); "Save the Recap" in a human format, JSON as a secondary link. **Command:** /impeccable clarify → layout.
- **[P2] Mood table: `R1·P1` codes, the Prompt cut to "Pineapple …", a grid of zeros** · 70, 11 · 390 worst · both · cognitive load. **Fix:** each Prompt's tally inline with only the Moods people picked; drop the codes. **Command:** /impeccable distill.
- **[P2] The live "Recap so far" toggle is a bare ~24px native `<details>`** · 71 · both · both · 44px rule; controls are pills. **Fix:** a 44px pill with a count ("Recap so far · 2 Prompts"). **Command:** /impeccable polish. _Cross-cutting (no `summary` styling in base.css; also the Lineup's "whole night" disclosure in T6)._

## Persona Red Flags

- **Stranger from the invite link, phone in a dim room:** an ended Room is a dead end; nothing says what Debate Room is or how to start one.
- **Jordan:** "JSON" and "R1·P1" are opaque.
- **Sam:** small toggle target; emoji headers rely on `title`; the comma spacing is read aloud.
- **Host producing the episode:** nothing to show the group at the end of the call; no "run it again".
- **Participant reliving the night:** can't find themselves; their own lines aren't marked.

## Minor Observations

- A stray space before each comma ("Ada (Disagree) , Linus") from `v-for` whitespace in RecapPanel.
- Mood times "0:00" are unlabelled.
- On a quiet night the first section is an empty state.
- Floor-time bars are ink; teal would tie them to the kidney.
- At 1280 it's the phone column centred (cross-cutting).

## Questions to Consider

- If someone screenshots the end of the night for the Discord, what should be in that frame?
- Should the Recap tell "what happened" (a log) or "who changed their mind" (a story)?
- Does the live Recap belong to Participants on the Stage, or to the Host between Rounds?
