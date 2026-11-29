---
target: Host live Waiting Room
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
    { "n": 1, "score": 2 },
    { "n": 2, "score": 3 },
    { "n": 3, "score": 3 },
    { "n": 4, "score": 2 },
    { "n": 5, "score": 3 },
    { "n": 6, "score": 2 },
    { "n": 7, "score": 2 },
    { "n": 8, "score": 2 },
    { "n": 9, "score": 3 },
    { "n": 10, "score": 2 },
  ]
target_identity: "file:/home/user/debate-room/src/pages/RoomPage.vue#host-waiting-room"
timestamp: 2026-11-28T23-54-22Z
slug: src-pages-roompage-vue-host-waiting-room
---

Method: dual-agent (A: T7 design review · B: T7 detector + CDP browser evidence)

# Critique: Host's live Waiting Room (up next, invite/QR, actions menu, confirm dialog, toasts, crowd), `src/pages/RoomPage.vue#host-waiting-room`

Surfaces: 17–21 · 390 and 1280 · dark and light · Mode: Operate

## Design Health Score

| #         | Heuristic                       | Score     | Key Issue                                                       |
| --------- | ------------------------------- | --------- | --------------------------------------------------------------- |
| 1         | Visibility of System Status     | 2         | Head count off-screen; the Start card doesn't show who's in     |
| 2         | Match System / Real World       | 3         | Warm glossary copy; "Give the Floor" before Round 1 is unclear  |
| 3         | User Control and Freedom        | 3         | Remove confirmed; Cancel has default focus                      |
| 4         | Consistency and Standards       | 2         | The same people in two lists; counts leave out the Host         |
| 5         | Error Prevention                | 3         | End the Room sits right above the roster                        |
| 6         | Recognition Rather Than Recall  | 2         | The phone menu sheet names nobody; Co-Host unexplained          |
| 7         | Flexibility and Efficiency      | 2         | Copy only, no Share                                             |
| 8         | Aesthetic and Minimalist Design | 2         | 2,800–3,800px page; duplicated lists; Lineup editor always open |
| 9         | Error Recovery                  | 3         | Reconnect toast has Retry, but it's muted                       |
| 10        | Help and Documentation          | 2         | No help for Co-Host or the invite                               |
| **Total** |                                 | **24/40** | **Acceptable**                                                  |

## Mood scorecard

1. Atomic in a second: 2 · 2. Shapes doing work: 1 · 3. Spark / Two Big Shapes: 3 · 4. Legible / cream paper: 3 (the dark dialog backdrop fogs; the invite code is cut off) · 5. Motifs: 1.

## Design Specificity Verdict

**LLM assessment:** The least atomic part of the live Room. The only shapes are the Floor's kidney and atom; everything the Host needs for the job (up next, invite/QR, roster, menu, dialog) is generic slate cards. DESIGN.md's "outer dashed shell holds people waiting" is a flat list of rows.
**Deterministic scan:** CLI on 8 files: 0. CDP (20 scans): hard-offset-shadow 6–8 per state (FP, lift; the menu popup's lift is reasonable under the Print Layer Rule); low-contrast on "On the Floor" in dark (FP: the text is on the teal kidney SVG); low-contrast on "No one yet" at ~3:1 in light with the menu/dialog open (the backdrop over the page; it overlaps A's backdrop finding); kicker-above-heading ×20 (the established eyebrow pattern; not a finding); a straggler "Prompts." at 1280 (real, minor: `text-wrap: pretty`); script-error (FP, harness).
**Visual overlays:** console evidence only, headless ("9 anti-patterns found").

## Overall Impression

The Host's control room is a long scroll of generic cards where the one job (get people in, start Round 1) is buried. The biggest opportunity: order the page by that job and give the roster the atom's dashed shell.

## What's Working

- A real cream light theme; a calm dark theme with big, steady type.
- The menu and confirm dialog follow Never-Red, Spark and the boomerang lean; focus starts on Cancel; removal copy is plain.
- Toasts lead with the name and give each status a shape; Spectators' dashed discs already hint at the dashed shell.

## Priority Issues

- **[P1] The invite and roster are buried under the Floor, Lineup editor and Room settings** (invite ~1,000px down, roster ~2,300px) · 17, 21 · both · both · "Strangers in a minute". **Fix:** in Live before Round 1, order invite (QR + link + Share) → roster → Up next/Start; fold the Lineup editor and Room settings into disclosures. **Command:** /impeccable layout.
- **[P1] Everyone is listed twice before Round 1** ("Give the Floor" list + roster) · 17, 20, 21 · both · both · H4. **Fix:** one roster; Give the Floor moves into each person's ⋯ menu or a tap on their Electron. **Command:** /impeccable distill. _Shared with T8 (Co-Host) and T12 (FloorPanel)._
- **[P1] The Waiting Room doesn't use the atom grammar** · 17, 21 · both · both · Shapes, Mood 2/5. **Fix:** Electrons on a dashed outer shell around the next Round as nucleus, "N in · M watching" in the calm centre, Spectators on a fainter ring; keep a list view for managing names. **Command:** /impeccable bolder. _Shared with T8._
- **[P2] The Start card doesn't show who's in; counts don't match rows** ("3 of 50" above 4 rows) · 17, 21 · both · both · H1, Voice. **Fix:** "4 in · 1 watching · you're not Playing" by Start; count the Host or say "(plus you)". **Command:** /impeccable clarify.
- **[P2] In dark the dialog backdrop brightens the page** (cream ink at 35% washes it grey) · 19 · both · dark · glance test. **Fix:** a scrim that darkens in both themes (new token). **Command:** /impeccable polish. _Cross-cutting (every `ask()` dialog)._

## Persona Red Flags

- **Stranger arriving from the invite:** gets only a small toast on the Host's side, and the Host can't read the code aloud because the link field truncates it.
- **Casey:** Start at the top, the roster ~2,300px down; the error toast covers Start; the menu sheet doesn't say whose menu it is.
- **Jordan (first-time Host):** a "Give the Floor" link per person looks like a required step; "3 of 50" beside 4 faces looks broken.
- **Sam:** reaching the roster means tabbing through the whole Lineup editor and End the Room.
- **Host on a laptop at half width beside Discord:** one narrow column; QR, roster and Start never show together.

## Minor Observations

- The Host's own row wraps its ⋯ at 390 (shared with T8).
- The "Live" pill sits on the invite card rather than with the Room's status.
- Toast Retry is muted text; make it an ink-outlined button. Toasts share the card surface colour (cross-cutting).
- "No Rounds left to play" has no button to add one.
- The QR is a bare white square with no plate.

## Questions to Consider

- If the atom explains every Round, why is the first picture people see a spreadsheet?
- Does the Floor need to exist before Round 1?
- What should "everyone's in" feel like as the episode's opening beat?
