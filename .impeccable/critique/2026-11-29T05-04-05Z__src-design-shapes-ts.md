---
target: "Shape vocabulary and every diagram (#97)"
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 26
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 2
p2_count: 2
heuristics:
  [
    { "n": 1, "score": 3 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 3 },
    { "n": 5, "score": 2 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/.claude/worktrees/agent-a3baf2d66ada0eb7d/src/design/shapes.ts"
target_fingerprint: "sha256:e4d56d91d8cc0154f936945ddf7da4ce9680d28e10512113403fb73b7703b373"
target_path: /home/user/debate-room/.claude/worktrees/agent-a3baf2d66ada0eb7d/src/design/shapes.ts
timestamp: 2026-11-29T05-04-05Z
slug: src-design-shapes-ts
---

⚠️ DEGRADED: single-context (delegated read-only run)

Method: single-context (A: inline design review against the rubric · B: `detect --json` on sources + `detect --cdp` on seeded states 33, 51 and the `/_shapes` page via `tests/capture/hold.ts`)

# Critique: the shape vocabulary and every diagram, `src/design/shapes.ts` (#97)

Surfaces: 33, 34, 42, 51, 52, 60 and the new 90 (`/_shapes`) · 390 and 1280 · dark and light · Mode: Operate

Baseline: the linked first-pass snapshots for the same diagrams: Surrounded 24/40, Middle Ground 23/40, Spectrum 22/36, Floor 25/40.

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                                              |
| --------- | ------------------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| 1         | Visibility of System Status     | 3         | You're now marked on every diagram; votes are a counted badge by the Chair                             |
| 2         | Match System / Real World       | 3         | Ring and dot, an open dashed Chair, Format glyphs read as their Formats                                |
| 3         | User Control and Freedom        | 3         | Unchanged: orbits toggle open; diagrams are read-only elsewhere                                        |
| 4         | Consistency and Standards       | 3         | One shape per job (the sky diamond is the raised hand only); amoeba still missing on two Formats (#99) |
| 5         | Error Prevention                | 2         | Out of scope here: "End this Prompt" still unconfirmed (#100/#101 area)                                |
| 6         | Recognition Rather Than Recall  | 3         | Initials, notch labels and hand numbers render ≥12px at 390; names still live in lists below           |
| 7         | Flexibility and Efficiency      | 2         | Unchanged                                                                                              |
| 8         | Aesthetic and Minimalist Design | 2         | Orange still on 5–7 things on the Stage (amoeba, bond, rings, notch star) until #100                   |
| 9         | Error Recovery                  | 3         | Unchanged                                                                                              |
| 10        | Help and Documentation          | 2         | Nothing on the Stage explains a Format; the new Format glyphs give #109/#105 the means                 |
| **Total** |                                 | **26/40** | **Acceptable** (Surrounded 24, Middle Ground 23 before)                                                |

## Mood scorecard

1. Atomic in a second: 3 · 2. Shapes doing work: 3 (ring and dot, dashed seat, badge, you star, Format glyphs; usable outside the Stage) · 3. Spark / Two Big Shapes: 1 (unchanged; the fill rule now forbids it, #100 applies it) · 4. Legible / cream paper: 3 (diagram text ≥12px measured at 390 in a real browser; filled glyphs keep an ink outline for 3:1 on cream) · 5. Motifs: 3.

## Design Specificity Verdict

Specific. Every addition comes from the existing atomic vocabulary (compass star, ball starburst, ring and dot, dashed shell, leaf poles, the bowl) and the atom grammar; nothing generic was introduced. The fill rule is encoded (`shapeFill`) rather than left to taste, which keeps orange scarce by construction.

## Cognitive load

2 failures (moderate), as before: crowded diagrams still repeat people in the lists beneath (working memory/duplication), and the Stage still has more than one focal shape competing. The you star removes one search task ("where am I?").

## Strengths

- The viewer's electron carries the compass star on the Spectrum orbit, both Middle Ground atoms and the bowl, the Surrounded atom (Center, Chair, shell) and the Floor queue.
- Diagram text is sized apart from the drawing: measured at 390 (drawing 326px wide) every initial, label, hand number and count renders at 12px (was ~10px, hand numbers ~8px).
- Shapes are components (`ShapeIcon`, `ShapeGlyph`, `StarburstBadge`) with a dev page at `/_shapes`, ready for the Lineup, Preview, Recap and Waiting Room tickets.

## Priority issues

1. **P1 · Orange on many things at once (Spark Rule).** The amoeba, the Surrounded bond, speaking rings and your notch star are all primary. The rule is now written; #100 applies it.
2. **P1 · Prompt not in the amoeba on Middle Ground and Surrounded.** #99.
3. **P2 · Hand diamonds crowd neighbours on a packed orbit.** At 12px the diamond is bigger; on a 6-person notch it overlaps the next disc's edge (not its initials). The compact Floor strip (#101) moves the queue onto the Floor's atom and relieves it.
4. **P2 · Spectrum Format glyph is small at 24–32px.** The leaves lie along the line, so the glyph is wide and short; at icon sizes under 32px the notches merge. Use ≥32px in the Lineup.

## Persona red flags

- **Stranger on a phone in a dim room:** can now find themself instantly (star); still can't read the Prompt as the biggest thing on Middle Ground/Surrounded (#99).
- **Colour-blind viewer:** pole fills keep their lightness gap; Format glyphs don't rely on fill alone (ink outlines and shape).
- **Host with 15 people:** crowded orbits are legible at 12px but busier; names remain in the list.

## Detector evidence (Assessment B)

- `detect --json` on the changed sources (ShapeGlyph, ShapeIcon, StarburstBadge, AtomElectron, SurroundedAtom, MiddleGroundAtoms, SpectrumOrbit, FloorPanel, ShapesPage): no findings. The detector does not judge layout.
- `detect --cdp` on 51 (390 light): hard-offset-shadow ×4 (advisory; the documented lift), kicker-above-heading ×1 and nested-cards ×1 (both pre-existing Stage composition, #101).
- `detect --cdp` on 33 (390 dark): hard-offset-shadow ×3 (advisory), low-contrast ×1 on the Floor's "On the Floor" label: a false positive (on-teal text measured against the card instead of the teal kidney it sits on).
- `detect --cdp` on `/_shapes` (390 light): hard-offset-shadow ×4 (advisory), tight-leading ×2 on the item captions: fixed (13px/18px).

## Minor observations

- The Surrounded Center's you star sits just outside its spark ring; on a 20px electron the star is at the ring's edge but no longer crosses it.
- "the chair" copy in the Surrounded Stage's seats and selects is still lowercase (GLOSSARY: Chair); the diagram's accessible summary now says Chair.

## Questions to consider

- Should the Floor kidney's fill rotate per Round too, or stay teal as the one steady surface? The rule allows either; #101 decides.
- Does your own notch's compass star stay orange after the reveal, when moving is optional? #100.

Run notes: delegated read-only run, single context; snapshot persisted as the implementer brief requires. Questions skipped: delegated run.
