---
target: Live Surrounded Stage
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 24
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 3
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 2 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 2 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/SurroundedStage.vue"
target_fingerprint: "sha256:d4ad7be1cc6a150a9b0e0770ec4975c9cb202157ed17472ee0964860f0e640b1"
target_path: /home/user/debate-room/src/components/SurroundedStage.vue
timestamp: 2026-11-28T23-57-47Z
slug: src-components-surroundedstage-vue
---

Method: dual-agent (A: T11 design review · B: T11 detector + CDP browser evidence)

# Critique: Live Surrounded Stage (Participant/Challenger, Center in an Exchange, Host, crowd), `src/components/SurroundedStage.vue`

Surfaces: 50–53 · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                    |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------ |
| 1         | Visibility of System Status     | 3         | Timer, votes, cooldown shown; you're unmarked in the picture |
| 2         | Match System / Real World       | 3         | Seat/Chair metaphor lands; "exchange" lowercase vs GLOSSARY  |
| 3         | User Control and Freedom        | 3         | Yield or take back a vote; the Host has no undo              |
| 4         | Consistency and Standards       | 2         | No Prompt amoeba; the sky diamond means two things           |
| 5         | Error Prevention                | 2         | "End this Prompt" unconfirmed, right under End exchange      |
| 6         | Recognition Rather Than Recall  | 2         | Diagram shows initials only; names are elsewhere             |
| 7         | Flexibility and Efficiency      | 2         | Host selects fire at once; no accelerators                   |
| 8         | Aesthetic and Minimalist Design | 2         | People shown 3 times; 6–7 orange marks                       |
| 9         | Error Recovery                  | 3         | Cooldown explains itself                                     |
| 10        | Help and Documentation          | 2         | Nothing says how an Exchange ends or how votes work          |
| **Total** |                                 | **24/40** | **Acceptable**                                               |

## Mood scorecard

1. Atomic in a second: 2 · 2. Shapes doing work: 2 (orbit holds people; the Prompt is in no shape; "ring and dot" isn't drawn) · 3. Spark / Two Big Shapes: 1 (6–7 orange marks in an Exchange) · 4. Legible / cream paper: 2 (SVG text at 8–10px, 1.2px hairlines) · 5. Motifs: 2.

## Design Specificity Verdict

**LLM assessment:** Only this product could have this atom: the Center as nucleus, the Chair on an inner orbit joined by a bond, Challengers on the dashed shell. It's the glossary drawn as a picture. Around it, the Prompt is a bare h1 with no amoeba, and the Center/Chair "seats" are plain 1px boxes repeating what the diagram already shows.
**Deterministic scan:** CLI on 7 files: 0. CDP (16 scans, no script-error after the harness fix): FP: lift on cards and buttons; low-contrast "On the Floor" in dark (confirmed live: dark ink on the teal kidney). Real but borderline: `nested-cards` on `div.seat` ×2: no shadow (meets half of "card in card drops to raised with no shadow") but no raised fill either; it supports A's finding that the seat boxes are redundant generic cards. `kicker-above-heading` is the eyebrow pattern (not a finding).
**Visual overlays:** not run: starting the live-server was denied by the session's permission check (not worked around). The CDP scans ran in full.

## Overall Impression

The best Format diagram in the app, buried under duplicate furniture and too much orange. The biggest opportunity: fold names, timer and votes into the diagram, give the Prompt its amoeba, and draw DESIGN.md's missing ring-and-dot.

## What's Working

- The atom explains the whole Format in one picture and scales to 14 on the shell with a "+N" fallback.
- Host-voiced copy ("You just had the chair. Someone else needs a turn first."); disabled menu items say why.
- Good plumbing: a one-sentence aria-label on the diagram; a Timer that announces only at 30/10/0 and never goes red; a reduced-motion version.

## Priority Issues

- **[P1] Too much orange in an Exchange** (bond, Timer arc, Floor rings drawn twice) buries the viewer's own move · 51–53 · both · both · Spark Rule. **Fix:** bond and arc in ink/mustard; each Floor ring once; orange only for the viewer's action. **Command:** /impeccable polish. _Cross-cutting (Timer)._
- **[P1] The diagram fails the glance test** (initials ~10px, hand numbers ~8px, vote count ~10px on 13px electrons with 1.2px hairlines) · 50–53 · 390 · both · 12px Floor, glance test. **Fix:** bigger Center and Chair discs with names on the diagram (`.dr-atoms__label` exists), 2px strokes, ≥12px text. **Command:** /impeccable layout → polish. _Cross-cutting (AtomElectron, shared with Middle Ground; SVG text scaling, shared with Spectrum)._
- **[P1] People appear 3 times (diagram, seat boxes, Floor kidney); the seat boxes are generic cards** · 51–53 · both · both · Talk over tap, Mood 2. **Fix:** fold names, the Exchange timer and "Votes to remove n of m" into the diagram; drop the boxes. **Command:** /impeccable distill.
- **[P2] No Prompt amoeba (unlike Spectrum); the "Ring and dot" DESIGN.md names doesn't exist in shapes.ts** · 50–53 · both · both · Shapes list. **Fix:** `ShapeZone variant="prompt"`; add ring-and-dot (Center ring, Chair dot, empty Chair a dashed dot). **Command:** /impeccable bolder. _Cross-cutting._
- **[P2] The viewer's electron is unmarked; the sky diamond means both "hand up" and "votes to remove"** · 50, 51 · both · both · one shape, one job. **Fix:** compass star + name on the viewer; an ink starburst with the vote count. **Command:** /impeccable polish.

## Persona Red Flags

- **Stranger, phone in a dim room:** initials unreadable at 50% brightness; nothing explains Center, Chair or Exchange in one line.
- **Casey:** "Take the chair" sits ~4px above the Mood row; a tap can land on a Mood.
- **Jordan:** "Votes to remove: 0 of 7 needed": who votes, and what happens?
- **Host:** two selects before "End this exchange"; "End this Prompt" right under it, unconfirmed.
- **Center:** sees themself 3 times, but "You're the Center: defend the Prompt" is the quietest line.

## Minor Observations

- The Challenger's Floor ring touches the Timer dial at 390.
- At 1280 the Center seat stretches into a tall empty box.
- "the chair" / "this exchange" vs GLOSSARY's Chair / Exchange.
- No peak-end beat when an Exchange ends.
- A crowd member's only action is a pink-outlined "remove", which feels punitive.
- Duplicate initials ("R" twice in 51).

## Questions to Consider

- If the diagram carried names, timer and votes, would anything else be needed above the Mood row?
- Should a waiting Challenger's main move be queueing for the Chair, with voting second?
- If the Exchange timer is the shared clock, why is it the smallest dial, in a side box?
