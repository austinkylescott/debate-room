# Debate Room demo video

A Remotion composition (`DebateRoomDemo`, 1920×1080, 30 fps, about 96 s) that walks through
Debate Room with real screens from the app and numbered callouts on each feature.

![The intro](preview/intro.jpg)
![A feature scene: planning the Lineup](preview/plan.jpg)

## How it's made

1. **Capture** (`capture/demo-capture.gauntlet.ts`): a Playwright spec that runs inside the app's
   design gauntlet, so it gets the gauntlet's dev server and Room harness. Each shot sets up a
   real Room (bots join, lock in, raise hands…), opens it as the right person at 390×844 @2x,
   and saves the screenshot plus where each callout target sits, into `public/shots/`.
2. **Compose** (`src/`): `scenes.ts` holds every callout's words, keyed to a captured box;
   `FeatureScene.tsx` draws the phone, the rings and the numbered list; `Cards.tsx` has the
   intro, Formats, use cases and outro. Fonts and colours are the app's own.

## Re-capture the screens

From the repository root (after `vp install`). The spec is copied in only while it runs, so the
gauntlet suite never picks it up:

```bash
cp demo/capture/demo-capture.gauntlet.ts tests/gauntlet/zz-demo-capture.gauntlet.ts
SHOT_DIR="$PWD/demo/public/shots" pnpm exec playwright test --config tests/gauntlet/playwright.config.ts zz-demo-capture --workers=1
rm tests/gauntlet/zz-demo-capture.gauntlet.ts
```

## Preview and render

`demo/` is its own npm project, outside the app's pnpm workspace and `vp check`:

```bash
cd demo
npm install
npm run studio
npx remotion render src/index.ts DebateRoomDemo out/debate-room-demo.mp4
```

Without a downloadable Chrome, pass `--browser-executable=<path to chrome-headless-shell>`.
