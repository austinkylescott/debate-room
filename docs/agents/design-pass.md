# Design-pass implementer workflow

How an implementer agent works one ticket of the atomic-age design pass (parent issue #94). The orchestrator that hands out tickets reads [Running the pass](#running-the-pass-orchestrator) at the end. The task prompt that points you here gives you: the ticket number `<N>`, your branch, your dev-server port, your hold ports, the surfaces to capture, the path for your PR body (outside the repo), and the attribution lines for commits and the PR body.

## Setup

1. Read the ticket in full, and the parent spec: `gh api repos/austinkylescott/debate-room/issues/<N> --jq .body` and `.../issues/94 --jq .body`. State the ticket's title before starting.
2. Branch from main, one command per call: `git fetch origin main`, then `git checkout -B <branch> origin/main`. Push only to your branch.
3. `pnpm install`, then put `node_modules/.bin` on PATH (`vp`, `vpx`). Chromium is preinstalled; don't install Playwright browsers.
4. Start your own dev server in the background: `vp dev --port <PORT> --strictPort`. Pass `GAUNTLET_PORT=<PORT>` to `vp run capture`, `tests/capture/scan.ts` and `tests/capture/hold.ts`. Use only your assigned ports.
5. **Before captures**, before changing anything: `CAPTURE_ONLY='<ids>' CAPTURE_DIR=docs/redesign/<N>/before CAPTURE_FORMAT=png8 GAUNTLET_PORT=<PORT> vp run capture` (DPR 2 is the default under `docs/redesign/`; see `tests/capture/README.md`). **Checkpoint.**

## Read before designing

`PRODUCT.md`, `DESIGN.md` (the visual authority; it's compacted, so read the sections your surface needs in `.impeccable/design-full.md`), `GLOSSARY.md`, the ADRs your ticket touches, and the critique snapshot(s) your ticket links (`.impeccable/critique/`). The atomic world is the fixed point: deepen it, never replace it, no new palette or era.

## Build (follow `.claude/skills/implement/SKILL.md`)

- Use the `tdd` skill at the seams the spec names: Room view functions; shapes, orbit and atoms unit tests; the tokens drift test; jsdom component tests (`@vue/test-utils`) for changed behaviour.
- UI and styling go through `/impeccable`: load `.claude/skills/impeccable/SKILL.md`, run its `context` step once, use the sub-command your ticket names, and read `reference/craft-floor.md` immediately before any UI edit.
- Every interactive control is built on UI SDK (`@ui-sdk/vue`, ADR 0003): run the `ui-sdk` skill and read `node_modules/@ui-sdk/vue/docs/llms.txt` before touching controls.
- Respect `prefers-reduced-motion` (no SMIL; 10–20s ambient cycles; a still or 150ms-fade alternative), 3px focus rings, ≥44px targets, WCAG AA in both themes, and PRODUCT.md's Accessibility section. Decoration never costs legibility. Hidden information never leaks (DOM, accessible names, ordering, counts, timing).
- Copy uses GLOSSARY terms in the host's voice, in UI and in test names.
- Design system changed? `/impeccable document` for `DESIGN.md`, then `src/styles/tokens.css` and `.impeccable/design.json`, all in step. A change to one section's detail goes in `.impeccable/design-full.md`; see `CLAUDE.md` for keeping it and `DESIGN.md` in step.
- Tests green: **checkpoint.**

## Evidence

- **After captures**: the same command into `docs/redesign/<N>/after`. A surface the ticket adds goes in `docs/redesign/<N>/new-surfaces.txt` (one id per line); one it retires or renames away from, in `retired-surfaces.txt`. **Checkpoint.**
- **Budget**: `docs/redesign/<N>/` stays ≤ 8 MB: `CAPTURE_FORMAT=png8`, or `CAPTURE_FORMAT=jpeg` (quality 70 by default). If it's still over, capture 390 dark, 390 light and 1280 dark only (and list what you left out in the PR body). `vp run evidence <N>` checks it.
- **Looking at your work**: read captures with `CAPTURE_TILE=viewport` (the `--top` tile) into your scratchpad (`CAPTURE_DIR=<scratchpad>/captures`) first, and the full page only when you need below the fold. For detector findings, `vpx tests/capture/scan.ts <id|regex> [size] [theme] --port <hold port>` seeds, scans and closes in one go, with known false positives tagged `fp`; read only the findings without it.
- **No per-ticket re-critique.** The surface is re-critiqued once, after all of its tickets merge (Phase 5 of #94). Per ticket, `vp run evidence <N>`, the before/after captures and the craft review cover it.

## Finish

1. `vp check`, `vp test`, `vp run build` all green on the commit you push. A change after a run means running all three again.
2. `vp run evidence <N>` prints `ok` (budget, before/after pairs, repo-relative critique paths, GLOSSARY Avoid words in changed copy and test names; see `tests/capture/README.md`).
3. Review (see Review below) and fix what it finds.
4. Commit (messages end with the attribution lines from your task) and push your branch: `git push -u origin <branch>`, retrying network errors up to 4 times with backoff.
5. Write the PR body to the path your task gives you, outside the repo; never commit it. Template: `.claude/skills/pr/SKILL.md` (Summary, Evidence, Merge Danger). First line `Closes #<N>.` Evidence links the before/after images by their GitHub blob URLs on your branch, at both viewports and both themes, plus test output and the `vp run evidence <N>` result. End it with the attribution lines from your task. The PM opens the PR from this file after review.
6. Stop your dev server and any hold processes.
7. Report back (≤ 400 words): branch and head SHA; the shape of the change; acceptance criteria met or not, with reasons; the evidence result; DESIGN.md changes; decisions the owner should know; anything left undone. Put the same report at the end of the PR body file, under `## Implementer report`: the hand-back lives only in the session, and the PR keeps it for retros.

Review fixes: push to the same branch, update the PR body file (and its report), report back.

## Review

A ticket's PR gets the `code-review` skill against the ticket: two reviewers in parallel, Standards (`CODING_STANDARDS.md`; its mechanical rules are already tested) and Spec (the ticket body). When the PR changes pixels (any before/after capture differs), it also gets the `impeccable-finish-reviewer` craft pass. Nothing more per ticket.

## Critiques (owner-approved process)

- **Cloud sessions with no human browser tab**: an Impeccable critique whose Assessment B uses CDP scans (`tests/capture/scan.ts`) and skips the overlay is a normal, non-degraded critique. Say "overlay: no human tab" in its Run Notes. Persist it with `critique-storage write`, make its paths repo-relative (`vp run evidence` fails on any absolute path or `file:` URL), and force-add it (`git add -f .impeccable/critique/<file>`).
- **Once per surface**: re-critique a surface after all of that surface's tickets merge (Phase 5 of #94), not per ticket. The score must not regress from the surface's last snapshot.

## Checkpoints

At each **checkpoint**, commit and push to your branch. Worktrees don't survive a restarted worker, and only what is on origin does, so also:

- Push the branch as soon as it exists (`git push -u origin <branch>` right after setup step 2), so a resume always finds it.
- Push after every working change that passes typecheck, and at least every ~20 minutes of work, even mid-step. Small "wip:" commits are fine; the PR is squash-merged.
- Before any long run (captures, the full suite, a build), commit and push first.

On resume: if your worktree is gone, fetch and check out your branch from origin; check your dev server answers on your port and restart it if not. Never redo work from scratch without first checking origin for your branch.

## Known gotchas

- **Git in a worktree**: run each git command as its own call, from your worktree folder. The harness refuses compound forms there (`&&` chains, `cd … && git …`) because it can't verify they stay inside the worktree.
- **GitHub**: `gh api` REST only. `gh` porcelain (`gh pr`, `gh issue`) fails in cloud sessions.
- **Playwright in your own scripts**: `import pw from "/home/user/debate-room/node_modules/@playwright/test/index.js"`, then `pw.chromium`. A named `chromium` import fails, because the package is CommonJS.
- **Scratch files** (probe scripts, logs, raw scans) live in your task's scratchpad folder, never in the repo or `node_modules`.
- **The Impeccable live-server is shared** between agents: reuse a running one, and stop only one you started.

## Boundaries

Push only to your branch. The PM opens PRs and the owner merges; never merge, open a PR, or comment on issues. If a real product question blocks you, stop and report it rather than guessing.

## Running the pass (orchestrator)

The orchestrator hands out tickets, reviews hand-backs and keeps #94 current. Its context is re-read on every hand-back, so its size sets both the pass's cost and how sharply it reasons.

- **Stay in the smart zone**: under about 150k tokens. GitHub holds the pass's state (#94, the tickets, the PRs), so at each **phase boundary** (a surface done, a phase of #94 done) write anything unrecorded to #94, then tell the owner it's a good point to `/clear`. Past 150k mid-phase, finish the phase first.
- **Talk through context pointers.** A task prompt names the ticket, branch, ports, surfaces and PR body path, and points here; a hand-back stays a report. Diffs, captures and scans are read by implementers and reviewers, and the orchestrator keeps their reports.
- **Models by role**, named on every spawn (an agent without one inherits the orchestrator's): implementers on Sonnet; `code-review` reviewers, the `impeccable-finish-reviewer` craft pass and critiques on Opus.
