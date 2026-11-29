# Surface captures

Screenshots and live pages of every surface in the atomic-age design pass inventory, for before/after captures and `/impeccable critique`. **Not a check:** nothing here asserts anything about the design, it isn't in CI, and it adds nothing to the retired gauntlet. It only reuses the gauntlet's Room harness (`tests/gauntlet/harness/`) to seed Rooms with bots.

## Screenshots

```sh
vp run capture                                   # every surface, both themes, 390x844 and 1280x800
CAPTURE_ONLY='^3' vp run capture                 # only surfaces whose id matches (here: the Spectrum)
CAPTURE_DIR=docs/redesign/123/before CAPTURE_DPR=2 vp run capture
```

Each surface writes `<id>--<width>--<theme>.png` (full page, reduced motion on) to `CAPTURE_DIR` (default `node_modules/.tmp/captures`). Use `CAPTURE_DPR=2` for images a person will look at, such as a PR's before/after. It starts `vp dev` on the gauntlet's port unless one is already running there; set `GAUNTLET_PORT` to reuse your own.

## A live page to scan

```sh
vpx tests/capture/hold.ts 33 390x844 dark 9301   # seeds surface 33-..., prints READY, stays open
.claude/skills/impeccable/scripts/impeccable detect --cdp 9301 --target /r/ --json
```

`hold.ts` seeds one surface in a headless Chromium with a DevTools port (bound to 127.0.0.1), so `impeccable detect --cdp` scans the real seeded state instead of a fresh visitor page. Stop it with Ctrl-C or `kill`. It expects `vp dev` on `GAUNTLET_PORT` (default 5199) or `CAPTURE_BASE_URL`.

## The surfaces

`surfaces.ts` lists them, numbered by inventory group: `0x` Home, not found and visitors; `1x` Host planning and the Host's Waiting Room; `2x` Waiting Room by role; `3x` Spectrum; `4x` Middle Ground; `5x` Surrounded; `6x` the Floor, Timer and Moods; `7x` Ended and the Recap. Most reuse a gauntlet screen by name; the rest are seeded here. Add a surface here when a ticket brings a new state.
