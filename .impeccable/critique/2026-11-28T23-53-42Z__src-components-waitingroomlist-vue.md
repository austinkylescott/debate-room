---
target: Waiting Room by role
p3_count: 0
url:
pr:
title: "Debate Room"
total_score: 25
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
    { "n": 4, "score": 2 },
    { "n": 5, "score": 3 },
    { "n": 6, "score": 3 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/components/WaitingRoomList.vue"
target_fingerprint: "sha256:6d717d5dba1674c2a770b542dccb66e1fdee8dcd91143d8be71e8c3c6212cd2a"
target_path: /home/user/debate-room/src/components/WaitingRoomList.vue
timestamp: 2026-11-28T23-53-42Z
slug: src-components-waitingroomlist-vue
---

Method: dual-agent (A: T8 design review · B: T8 detector + CDP browser evidence)

# Critique: Waiting Room as Participant, Spectator and Co-Host, `src/components/WaitingRoomList.vue`

Surfaces: 22-waiting-room-participant, 23-waiting-room-spectator, 24-waiting-room-co-host · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                                   |
| --------- | ------------------------------- | --------- | --------------------------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Participants and Spectators never see what's next; "first Round" goes stale |
| 2         | Match System / Real World       | 3         | Glossary used well; "3 of 50" shown over 4 rows                             |
| 3         | User Control and Freedom        | 3         | Switch role, lower hand, step down; no way to leave                         |
| 4         | Consistency and Standards       | 2         | Only the Co-Host sees "Up next"; the same people in two lists               |
| 5         | Error Prevention                | 3         | Remove is confirmed; Step down is one unconfirmed tap                       |
| 6         | Recognition Rather Than Recall  | 3         | Labelled ⋯ menu, easy-to-find actions                                       |
| 7         | Flexibility and Efficiency      | 2         | Co-Host scrolls ~1,500px to reach the people                                |
| 8         | Aesthetic and Minimalist Design | 2         | Generic list body; Co-Host page overloaded                                  |
| 9         | Error Recovery                  | 3         | Rename validated inline                                                     |
| 10        | Help and Documentation          | 2         | Nothing says what the Waiting Room is for                                   |
| **Total** |                                 | **25/40** | **Acceptable**                                                              |

## Mood scorecard

1. Atomic in a second: 2 (the Floor kidney yes; the list no) · 2. Shapes doing work: 2 (kidney yes; the atom half clipped; the Waiting Room has no shape) · 3. Spark / Two Big Shapes: 3 (Raise and the atom cross the kidney edge) · 4. Legible / cream paper: 3 (the atom's strokes vanish in dark) · 5. Motifs: 1 (the dashed outer shell, the grammar's own word for this space, is unused).

## Design Specificity Verdict

**LLM assessment:** The top is unmistakably atomic (the teal Floor kidney, atom, boomerang, starburst). The Waiting Room itself, the subject of these screens, is a generic chat-app list. DESIGN.md already gives this space a shape ("the outer dashed shell holds people waiting"); on screen it appears only as a dashed disc border on Spectator rows. It reads as a seating list, not a green room.
**Deterministic scan:** CLI: 0. CDP (12 states): hard-offset-shadow (FP, lift); low-contrast on "On the Floor" / "No one yet" in dark, FP (the text sits on the teal kidney SVG at 7.4:1; the detector reads the card colour); script-error (FP, harness). The detector also flagged flat-type-hierarchy (h2 18.4 / h3 16 / body 16: a 1.15 step) on 22/23, kicker-above-heading on 24, and an overlay-only straggler ("soon."). A agrees the h2/h3 step is weak ("Spectators" Jost h3 vs "Waiting Room" Righteous h2); the kicker is the established eyebrow pattern, so not a finding.
**Visual overlays:** console evidence only, headless ("6 anti-patterns found").

## Overall Impression

The Floor carries the world; the room people actually wait in doesn't. The biggest opportunity: the dashed outer orbit as the Waiting Room's own shape, with "Up next" in its calm centre.

## What's Working

- Strict spark use: Raise is the only orange; Host is a mustard fill, Co-Host a mustard outline, You a neutral outline.
- Light mode is real cream paper (toasted "you" row, ink-outlined discs).
- The Co-Host card has good host voice and a careful menu-close focus handoff.

## Priority Issues

- **[P1] The Waiting Room is a generic list; the dashed outer shell is missing** · 22–24 · both · both · Mood 2/5, atom grammar. **Fix:** a dashed outer orbit header (with the kidney, the second and last big shape): Participants' electrons rest on it (cap ~10, then a "+N" ball), Spectators sit on a fainter outer arc, and "Up next: Round N · Format" is in the calm centre. Keep the accessible list below. **Command:** /impeccable bolder → layout.
- **[P1] Participants and Spectators get no "Up next"; their status line goes stale** · 22, 23 · both · both · H1, "Run it like a show". **Fix:** everyone gets the "Up next" card; copy tracks Rounds played; "No Rounds left" for everyone. **Command:** /impeccable clarify.
- **[P1] The Co-Host page buries the Waiting Room ~1,500px down and lists everyone twice** · 24 · both · both · cognitive load, H7. **Fix:** Co-Host card → one list with Give the Floor per row → Floor → Lineup collapsed. **Command:** /impeccable layout → distill.
- **[P2] The ⋯ trigger wraps onto its own line on a row with Co-Host + You tags** · 24 · 390 · both. **Fix:** a non-wrapping cluster; truncate the name first. **Command:** /impeccable polish.
- **[P2] The Floor atom straddles the kidney edge** (strokes outside are ~1.3:1 in dark; Raise crowds the right edge) · 22–24 · both · dark · Calm Centre, 3:1 graphics. **Fix:** move both inside the kidney's inner area. **Command:** /impeccable polish. _Cross-cutting (FloorPanel; see T12)._

## Persona Red Flags

- **Stranger, phone in a dim room:** first sees an empty Floor and an orange Raise, with no "what happens next".
- **Casey:** the Co-Host's people controls are at the bottom of a long page; the stray ⋯ sits where a thumb expects the next row.
- **Sam:** the Waiting Room `<ul>` has no label; arrivals aren't announced.
- **Riley:** "first Round" after Round 1; nothing when the Lineup runs out; "3 of 50" over 4 rows.

## Minor Observations

- The count excludes the Host while the Host's row is listed.
- List rows use a 10px radius that isn't a token (cross-cutting, people.css).
- "Step down as Co-Host" floats between cards as a bare link.
- "Recap so far" is an unstyled disclosure (cross-cutting).
- Spectator copy reads as rules ("they don't raise hands").

## Questions to Consider

- Between Rounds the empty kidney is the biggest thing on screen. Should it step back until someone has the Floor?
- Should Moods live in the Waiting Room, so it shows how the room feels between Rounds?
- Should a Co-Host edit the Lineup between Rounds, or only see "Up next" and toggle Playing?
