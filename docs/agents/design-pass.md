# Design-pass implementer workflow

How an implementer agent works one ticket of the atomic-age design pass (parent issue #94). The task prompt that points you here gives you: the ticket number `<N>`, your branch, your dev-server port, your hold ports, the surfaces to capture, the path for your PR body (outside the repo), and the attribution lines for commits and the PR body.

## Setup

1. Read the ticket in full, and the parent spec: `gh api repos/austinkylescott/debate-room/issues/<N> --jq .body` and `.../issues/94 --jq .body`. State the ticket's title before starting.
2. Branch from main: `git fetch origin main && git checkout -B <branch> origin/main`. Push only to your branch.
3. `pnpm install`, then put `node_modules/.bin` on PATH (`vp`, `vpx`). Chromium is preinstalled; don't install Playwright browsers.
4. Start your own dev server in the background: `vp dev --port <PORT> --strictPort`. Pass `GAUNTLET_PORT=<PORT>` to `vp run capture` and `tests/capture/hold.ts`. Use only your assigned ports.
5. **Before captures**, before changing anything: `CAPTURE_ONLY='<ids>' CAPTURE_DIR=docs/redesign/<N>/before CAPTURE_DPR=2 GAUNTLET_PORT=<PORT> vp run capture` (see `tests/capture/README.md`). **Checkpoint.**

## Read before designing

`PRODUCT.md`, `DESIGN.md` (the visual authority), `GLOSSARY.md`, the ADRs your ticket touches, and the critique snapshot(s) your ticket links (`.impeccable/critique/`). The atomic world is the fixed point: deepen it, never replace it, no new palette or era.

## Build (follow `.claude/skills/implement/SKILL.md`)

- Use the `tdd` skill at the seams the spec names: Room view functions; shapes, orbit and atoms unit tests; the tokens drift test; jsdom component tests (`@vue/test-utils`) for changed behaviour.
- UI and styling go through `/impeccable`: load `.claude/skills/impeccable/SKILL.md`, run its `context` step once, use the sub-command your ticket names, and read `reference/craft-floor.md` immediately before any UI edit.
- Every interactive control is built on UI SDK (`@ui-sdk/vue`, ADR 0003): run the `ui-sdk` skill and read `node_modules/@ui-sdk/vue/docs/llms.txt` before touching controls.
- Respect `prefers-reduced-motion` (no SMIL; 10–20s ambient cycles; a still or 150ms-fade alternative), 3px focus rings, ≥44px targets, WCAG AA in both themes, and PRODUCT.md's Accessibility section. Decoration never costs legibility. Hidden information never leaks (DOM, accessible names, ordering, counts, timing).
- Copy uses GLOSSARY terms in the host's voice, in UI and in test names.
- Design system changed? `/impeccable document` for `DESIGN.md`, then `src/styles/tokens.css` and `.impeccable/design.json`, all in step.
- Tests green: **checkpoint.**

## Evidence

- **After captures**: the same command into `docs/redesign/<N>/after`. **Checkpoint.**
- **Budget**: `docs/redesign/<N>/` stays ≤ 8 MB. Use palette-quantized PNG or JPEG at quality ~70; if needed, capture 390 dark, 390 light and 1280 dark only.
- **Re-critique**: run `/impeccable critique` on the ticket's surface. You can't spawn sub-agents, so follow critique.md's "Read-only or delegated run" path (degraded banner; `detect --json` on sources; `detect --cdp` on seeded states via `vpx tests/capture/hold.ts <id> <size> <theme> <hold port>`), but persist the snapshot with `critique-storage write`, make its paths repo-relative, and force-add it (`git add -f .impeccable/critique/<file>`). The score must not regress from the ticket's linked snapshot.

## Finish

1. `vp check`, `vp test`, `vp run build` all green.
2. Run the `code-review` skill on your branch against the ticket and fix what it finds.
3. Commit (messages end with the attribution lines from your task) and push your branch: `git push -u origin <branch>`, retrying network errors up to 4 times with backoff.
4. Write the PR body to the path your task gives you, outside the repo; never commit it. Template: `.claude/skills/pr/SKILL.md` (Summary, Evidence, Merge Danger). First line `Closes #<N>.` Evidence links the before/after images by their GitHub blob URLs on your branch, at both viewports and both themes, plus test output and the re-critique score against the snapshot. End it with the attribution lines from your task. The PM opens the PR from this file after review.
5. Stop your dev server and any hold processes.
6. Report back (≤ 400 words): branch and head SHA; the shape of the change; acceptance criteria met or not, with reasons; critique score before → after; DESIGN.md changes; decisions the owner should know; anything left undone.

Review fixes: push to the same branch, update the PR body file, report back.

## Checkpoints

At each **checkpoint**, commit and push to your branch. A usage-limit stop or a restarted worker then costs at most one step. On resume: if your worktree is gone, fetch and check out your branch from origin; check your dev server answers on your port and restart it if not.

## Known gotchas

- **GitHub**: `gh api` REST only. `gh` porcelain (`gh pr`, `gh issue`) fails in cloud sessions.
- **Playwright in your own scripts**: `import pw from "/home/user/debate-room/node_modules/@playwright/test/index.js"`, then `pw.chromium`. A named `chromium` import fails, because the package is CommonJS.
- **Scratch files** (probe scripts, logs, raw scans) live in your task's scratchpad folder, never in the repo or `node_modules`.
- **The Impeccable live-server is shared** between agents: reuse a running one, and stop only one you started.

## Boundaries

Push only to your branch. The PM opens PRs and the owner merges; never merge, open a PR, or comment on issues. If a real product question blocks you, stop and report it rather than guessing.
