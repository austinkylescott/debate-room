# Surface captures

Screenshots, live pages and detector scans of every surface in the atomic-age design pass inventory, for before/after captures and `/impeccable critique`. **Not a check:** nothing here asserts anything about the design, it isn't in CI, and it adds nothing to the retired gauntlet. It only reuses the gauntlet's Room harness (`tests/gauntlet/harness/`) to seed Rooms with bots. The one gate is `vp run evidence <N>`, which a design-pass implementer runs before pushing.

## Screenshots

```sh
vp run capture                                   # every surface, both themes, 390x844 and 1280x800
CAPTURE_ONLY='^3' vp run capture                 # only surfaces whose id matches (here: the Spectrum)
CAPTURE_DIR=docs/redesign/123/before CAPTURE_FORMAT=png8 vp run capture
CAPTURE_ONLY='^01' CAPTURE_FORMAT=jpeg CAPTURE_TILE=viewport vp run capture
```

Each surface writes `<id>--<width>--<theme>.<ext>` (full page, reduced motion on) to `CAPTURE_DIR` (default `node_modules/.tmp/captures`). It starts `vp dev` on the gauntlet's port unless one is already running there; set `GAUNTLET_PORT` to reuse your own.

| Option            | Values                                                                                                                                                    | Default                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `CAPTURE_FORMAT`  | `png`; `png8` (palette-quantized, 256 colours, through ImageMagick when it's on PATH, else JPEG with a warning: no npm quantizer is added for it); `jpeg` | `png`                                |
| `CAPTURE_QUALITY` | JPEG quality, 1–100                                                                                                                                       | `70`                                 |
| `CAPTURE_TILE`    | `viewport`: also write `<name>--top.<ext>`, the first viewport only, the cheap one to read                                                                | off                                  |
| `CAPTURE_DPR`     | device pixel ratio                                                                                                                                        | `2` under `docs/redesign/`, else `1` |
| `CAPTURE_ONLY`    | regex over surface ids                                                                                                                                    | all                                  |

For a PR's evidence, `png8` (or `jpeg`) keeps `docs/redesign/<N>/` under its 8 MB budget. To look at a capture yourself, read the `--top` tile first and the full page only when you need below the fold.

## Detector scans

```sh
vpx tests/capture/scan.ts 06 390x844 dark --port 9301        # one surface
vpx tests/capture/scan.ts '^3' all both --port 9301 --out /tmp/scan.json   # every Spectrum state
vpx tests/capture/scan.ts 33 --port 9301 --overlay           # also run the browser overlay
```

`scan.ts <surface-id|regex> [390x844|1280x800|all] [dark|light|both]` (defaults `390x844 dark`) seeds each state in a headless Chromium with a DevTools port (`--port`; a free one when left out, and it stops with an error if the one you give is taken), runs `impeccable detect --cdp <port> --target <page> --json`, closes the browser and the Room, and prints one compact JSON line per state:

```json
{
  "surface": "06-visitor-join",
  "size": "390x844",
  "theme": "dark",
  "findings": [
    {
      "rule": "hard-offset-shadow",
      "selector": "section.card",
      "count": 1,
      "fp": "DESIGN.md lift: the flat offset is the house shadow"
    }
  ]
}
```

A surface id (or its number, as `06`) scans that one surface; anything else is a regex over ids, scanned one browser at a time, ending with a summary line of the rules still open (`{"states":4,"open":{"low-contrast":1}}`). `--out <file>` also writes every state as one JSON array. It exits 1 if a state failed to seed or scan (its line carries `error`, and the summary counts `errors`); a detect exit code other than 0 (no findings) or 2 (findings) is a failure, never an empty scan. A bad regex, size or theme stops it with a one-line error. Ctrl-C or `kill` closes the browser, the Room and any live-server it started.

Known false positives carry `fp` with a reason (`false-positives.ts`, unit-tested): `hard-offset-shadow` on cards, `.dr-card`, primary buttons, toasts and dialogs (DESIGN.md's lift); `low-contrast` only when, for every element the selector matches, the first thing painted under the text's centre (past the text itself and anything transparent) is an SVG shape with a visible fill, and the text passes AA against that fill (4.5:1, or 3:1 at 24px or 18.66px bold; a translucent fill must pass over both black and white). Anything opaque in between, no fill, or a failing ratio leaves it open; `kicker-above-heading` on `p.eyebrow` (the house pattern). Read the findings without `fp`.

`--overlay` also starts a private Impeccable live-server on `--overlay-port` (a free port when left out; taken → error), in a temporary folder, never the shared one,, injects its `detect.js` into the page and adds the `[impeccable]` console lines to the state's `overlay`. It only trusts `/health` while its own child process is alive. If the live-server won't start, the scan stops with a one-line error.

It expects `vp dev` on `GAUNTLET_PORT` (default 5199) or `CAPTURE_BASE_URL`, like `hold.ts`.

## A live page to hold open

```sh
vpx tests/capture/hold.ts 33 390x844 dark 9301   # seeds surface 33-..., prints READY, stays open
```

`hold.ts` seeds one surface and keeps it open with a DevTools port (bound to 127.0.0.1), for anything `scan.ts` doesn't do, such as poking the page by hand. Stop it with Ctrl-C or `kill`.

## Evidence check

```sh
vp run evidence 108                  # vs origin/main
vp run evidence 108 --base main --all-critiques
```

Prints one line per problem and exits 1, or prints `ok`:

- `docs/redesign/<N>/` is over 8 MB.
- `before/` or `after/` is missing, both hold no captures, or they don't hold the same `(surface, width, theme)` captures (format and `--top` tiles ignored). A surface the ticket adds is listed, one id per line, in `docs/redesign/<N>/new-surfaces.txt`; one it retires or renames away from, in `retired-surfaces.txt` (a rename goes in both).
- A critique snapshot the branch adds or changes (`.impeccable/critique/*.md`) (renames included) has an absolute path or a `file:` URL (`/home/`, `/Users/`, `/root/`, `/tmp/`, `/private/`, `/workspace/`, `/var/`, `/mnt/`, `/opt/`, `C:\`). `--all-critiques` checks every snapshot; the older ones still carry absolute paths.
- Copy or a test name the branch adds under `src/` (string literals with a space, template text and copy attributes; not comments, classes or roles) uses one of GLOSSARY.md's `_Avoid_` words, whole word, any case. Skipped: words that are glossary terms themselves (Topic), `viewer` and `turn` in `*.test.ts` files only (real code identifiers the test names describe; UI copy using them still fails), the phrases "screen reader" and "display font", and Pack content in `src/content/` (Prompts, not copy). The lists are in `evidence-checks.ts`.

## The surfaces

`surfaces.ts` lists them, numbered by inventory group: `0x` Home, not found and visitors; `1x` Host planning and the Host's Waiting Room; `2x` Waiting Room by role; `3x` Spectrum; `4x` Middle Ground; `5x` Surrounded; `6x` the Floor, Timer and Moods; `7x` Ended and the Recap. Most reuse a gauntlet screen by name; the rest are seeded here. Add a surface here when a ticket brings a new state.
