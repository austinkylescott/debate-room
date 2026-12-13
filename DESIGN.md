---
name: Debate Room
description: The shared Stage a friend group puts on their phones while they talk on their own call.
colors:
  ground: "#132229"
  surface: "#1b2f38"
  raised: "#26414c"
  line: "#355561"
  ink: "#fbf1dc"
  muted: "#b5c3c0"
  primary: "#f2733a"
  on-primary: "#1a0f08"
  primary-text: "#ff9a63"
  mustard: "#f5b82e"
  on-mustard: "#1a0f08"
  teal: "#3fb8a9"
  on-teal: "#10181c"
  teal-edge: "#3fb8a9"
  avocado: "#a3c255"
  on-avocado: "#10181c"
  pink: "#ef86b4"
  on-pink: "#1a0f08"
  sky: "#5bb4e4"
  on-sky: "#10181c"
  disagree: "#1f6f9e"
  on-disagree: "#ffffff"
  agree: "#f5b82e"
  on-agree: "#1a0f08"
  chill: "#a3c255"
  spicy: "#ff8796"
  focus: "#f5b82e"
  ground-light: "#f5e8cf"
  surface-light: "#fffaf0"
  raised-light: "#eedcbc"
  line-light: "#d9c6a3"
  ink-light: "#1d2b33"
  muted-light: "#55605f"
  primary-light: "#e3602a"
  on-primary-light: "#1a0f08"
  primary-text-light: "#a3401a"
  mustard-light: "#f2ad1d"
  on-mustard-light: "#1a0f08"
  teal-light: "#2f8f8a"
  on-teal-light: "#10181c"
  teal-edge-light: "#2e8b86"
  avocado-light: "#8c9a2e"
  on-avocado-light: "#10181c"
  pink-light: "#e2739f"
  on-pink-light: "#1a0f08"
  sky-light: "#4aa3d8"
  on-sky-light: "#10181c"
  disagree-light: "#1f6f9e"
  on-disagree-light: "#ffffff"
  agree-light: "#f5b82e"
  on-agree-light: "#1a0f08"
  chill-light: "#4d6b12"
  spicy-light: "#a82a68"
  focus-light: "#1d2b33"
typography:
  prompt:
    fontFamily: "Righteous, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: "34px"
  count:
    fontFamily: "Righteous, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 400
    lineHeight: "40px"
  title:
    fontFamily: "Righteous, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: "24px"
  body-text:
    fontFamily: "Jost, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: "24px"
  label:
    fontFamily: "Jost, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: "16px"
rounded:
  radius: "14px"
  radius-lg: "28px"
  radius-pill: "999px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-6: "24px"
  space-8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.radius-pill}"
    padding: "8px 20px"
    height: "52px"
    width: "100%"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-pill}"
    padding: "8px 20px"
    height: "44px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.spicy}"
    rounded: "{rounded.radius-pill}"
    padding: "8px 20px"
    height: "44px"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "8px 0"
    height: "44px"
    size: "44px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-lg}"
    padding: "{spacing.space-4}"
  card-raised:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-lg}"
    padding: "{spacing.space-4}"
  tag:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.radius-pill}"
    padding: "0 12px"
    height: "28px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius}"
    height: "44px"
  mood:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.radius-pill}"
    size: "44px"
---

<!-- Owned by the impeccable skill (.claude/skills/impeccable). The frontmatter is normative: src/styles/tokens.css implements it, and src/styles/tokens.test.ts fails if the two drift. Change a token here and in tokens.css together. Keys ending in -light are the light theme's value of the same token; every other colour is the dark theme, which is the default. -->

# Design System: Debate Room

## Overview

**Creative North Star: "The Atomic Living Room"**

A mid-century living room, staged by friends. The furniture is the vocabulary of 1950s–70s atomic-age prints and textiles: boomerangs, kidney and amoeba shapes, leaves with a spine, surfboard ovals, teardrop pendants, ball-tipped starbursts, compass stars and thin crossing hairlines. They are flat fills from a warm Googie-era palette (burnt orange, mustard, teal, avocado, a little pink and sky blue) with ink-coloured spines and balls. Dark is a night-sky teal; light is cream paper.

The atom is the app's grammar. A nucleus is whatever people gather around (a Spectrum notch, a Middle Ground Side, the Surrounded Center, whoever has the Floor); electrons are people; a bond is a shared space; the outer dashed shell holds people waiting. Moving between orbits is a quantum jump, the same gesture in every Format. One picture explains every Round.

The Stage is a companion to a voice call, read on a phone at arm's length in a dim room. It has to be legible in three seconds and calm enough to ignore during a five-minute conversation. The flare is in the shapes and the palette; the information stays plain, big and steady.

**Key Characteristics:**

- Flat atomic-age shapes, each with one job, never more than two big ones on a screen.
- Breathing, slowly drifting containers that hold text only in their calm centre.
- A single spark colour that means "your move" and nothing else.
- Righteous for the sign-painted voice, Jost for everything people read closely.
- Depth from overlapping layers and a flat offset print shadow, never blur.
- Dark-first, with a cream-paper light theme of equal standing.

## Colors

A warm 60s–70s palette on a night-sky teal ground: one hot spark, a cool partner, and a handful of fill-only accents.

### Primary

- **Burnt Orange Spark** (primary): the "your move" colour, in exactly the places the Spark Rule lists. It fills a shape only when that shape means your move. Text on it uses **Espresso** (on-primary). As text on a ground, use **Ember** (primary-text) instead.

### Secondary

- **Atomic Teal** (teal): the spark's cool partner, and one of the five shape fills. Text on it uses on-teal.
- **Teal Edge** (teal-edge): Atomic Teal as a thin mark on a raised fill, the Live pill's edge and dot. In dark it is the same value as teal; in light it is a step darker, since teal is under 3:1 on toasted cream.
- **Mustard** (mustard): selection, success and highlights, and one of the five shape fills. Text on it uses on-mustard.

### Tertiary

- **Avocado** (avocado), **Atomic Pink** (pink, at most one shape per screen) and **Sky** (sky): the rest of the five shape fills, with on-avocado, on-pink and on-sky for text on them. Sky is also the raised-hand diamond's fixed fill.
- **On- tokens:** every fill has one, dark enough for 4.5:1 on that fill in both themes: Espresso (#1a0f08) on the warm fills (on-mustard, on-pink, on-primary) and Deep Ink (#10181c) on the cool ones (on-teal, on-avocado, on-sky).
- **Poles:** Disagree is a deep teal-blue (disagree) and Agree is mustard (agree), each outlined in ink, with on-disagree and on-agree for initials. They differ strongly in lightness so they hold for colour-blind viewers.
- **Tags:** Chill (chill, with a ● shape) and Spicy (spicy, with a ▲ shape). The word is always written out.

### Neutral

- **Night Sky** (ground): the page. **Deep Teal Slate** (surface): cards and the Prompt card. **Lifted Slate** (raised): chips at rest, Mood buttons, cards inside cards. In light: cream paper, warm white and toasted cream.
- **Ink** (ink): primary text, starburst and orbit strokes, marker outlines. **Muted** (muted): secondary text. **Line** (line): decorative hairlines only.
- **Focus** (focus): the 3px focus ring. Mustard in dark, ink in light.

### Named Rules

**The Spark Rule.** Burnt orange means "your move" and nothing else. These are its only uses:

1. **The screen's one primary action** (`button.primary`: Raise hand, Lock in, Start the Round, End this Prompt; or `a.dr-pill.primary`, a next step Home when it's the screen's one primary: the Recap end card's Start your own Room or Run another night).
2. **Your own move on a diagram:** your notch's compass star, the notch your own move just crossed (for a moment), and a shape that means your move (`shapeFill(seed, { yourMove: true })`).
3. **Your position on the Spectrum while placing it is your move.** Locked in, the thumb is muted; after the reveal, when moving is optional, it is ink inside its ground ring and ink outline (never mustard, the Agree pole).
4. **The Mood Check-in's stripe while it waits on you.** Once you've answered, or if you aren't Playing, the stripe is on-teal, quiet on its teal board.
5. **Whoever has the Floor:** a 3px ring, drawn once per person. The Floor's nucleus leads: it rings the speaker, so the Stage's diagrams and seats draw the speaker without one and ring only the holders the nucleus doesn't show. Every drawing reports whom it rings (`src/lib/floorRings.ts`), and rows and lists elsewhere on the page drop the ring for exactly those people; a holder no diagram or seat draws (a Host who isn't Playing, anyone between Rounds, or someone bundled into a "+N" electron) is ringed on the Floor's strip, beside the speaker. On Surrounded the atom draws each person once, the Center and the Chair included, with their ring (there are no seat boxes). Names still say "has the Floor" wherever the ring is dropped.
6. **The Revealed pill**, as an edge and a glyph only: a raised pill with ink text, a 1.5px Ember (primary-text) edge and an Ember sparkle, so the status never outranks your move.

Everything else is ink, mustard or teal: the Live pill's edge and dot are teal (teal-edge), a host notice has a teal dashed edge (3:1 or more on every ground), the Surrounded bond is ink, the Timer's arc is mustard on an ink keyline, and selection and success are mustard or ink, while locked-in and changed-their-mind are ink outlines. Gold means one thing on a screen: the Agree pole on the Spectrum, the Host pill and the Floor's kidney, so a status pill is never gold. If two things on a screen are orange, each has to be on this list.

**The Never-Red Rule.** Disagreeing is part of the fun, not an alarm: disagree is always the cool teal-blue. Errors and destructive actions use spicy, as an outline, never a fill, and never orange. In light, spicy is a deep pink-rose (hue 330, not crimson), so nothing reads as red in either theme. A field's own error is spicy too (a heavier edge, the message and a ▲), so the pink is the error's, and a screen carries at most one pink: where a field can show an error, the destructive trigger beside it (Cancel the Room, a saved Prompt's Forget) is an ink link, and its confirm dialog carries the weight. While the field has focus, the focus ring leads and the heavier edge steps back to ink, so the two never stack as a double ring.

**The Fill-Only Rule.** mustard, teal, avocado, pink and sky never colour text. Text on a coloured shape uses that shape's on- token. Components use tokens only: no raw hex, rgb or named colours.

**The Varying Fill Rule.** A shape's job is fixed; its fill varies. The amoeba always holds the Prompt and the kidney always holds the Floor, but their fills (and every other abstract shape's) rotate through mustard, teal, avocado, pink and sky, per Prompt, Round or surface, so neighbours differ (`shapeFill(seed)` in `src/design/shapes.ts`). Orange fills a shape only when that shape means "your move" (`shapeFill(seed, { yourMove: true })`). **Atomic Pink** goes on at most one shape per screen: once one shape is pink, the rest pick from the other four (`shapeFill(seed, { pinkOnScreen: true })`). Fixed fills stay where colour carries meaning: the pole fills (disagree, agree), the sky raised-hand diamond, the avocado Floor pill in the Orbit Menu and ink for the marks. On cream paper the fills fall under 3:1, so a shape that carries meaning keeps its 2px ink outline.

## Typography

**Display Font:** Righteous (with system-ui)
**Body Font:** Jost 400–700 (with system-ui)

**Character:** Righteous is streamlined and sign-painted, the motel-marquee voice of the era. Jost is a geometric sans in Futura's lineage, so the two share the same mid-century geometry while Jost stays quiet enough for names and labels.

### Hierarchy

- **Prompt** (Righteous 400, 30px/34px): the Prompt on the Stage, always the largest thing there. A Spicy Prompt (one from a Spicy Pack) switches to Jost 700, and its amoeba and accents hold still, so it reads as serious, not mocked. It wraps balanced and sits only in the amoeba's calm centre, words whole: a Prompt that would run past five lines, or a word too long for the calm centre, steps down to 24/28 and then 20/24 (never below the title size), and a word splits only if it still can't fit at 20px.
- **Count** (Righteous 400, 40px/40px): countdowns, with tabular figures in a fixed-width box so digits don't jitter.
- **Title** (Righteous 400, 20px/24px): screen and card titles.
- **Body text** (Jost 500, 16px/24px): body copy and status lines.
- **Label** (Jost 600, 13px/16px): names, notch labels, tags.

### Named Rules

**The 12px Floor Rule.** Names, notch labels and tags never go below 12px.

**The Whole-Name Rule.** Names never break letter by letter: one line, `white-space: nowrap`, an ellipsis, and the full name in `title` and the accessible name. Notch labels wrap only at spaces (`overflow-wrap: normal; hyphens: none`).

## Layout

Phone first: a 390px screen with a 16px gutter, so content is 358px wide. Spacing is a 4px base (space-1 to space-8). Under 1024px every screen is a single column of cards, at most 560px wide and centred, so a laptop at half width beside the call (about 640–900px) reads like a phone.

**From 1024px, two zones** (PRODUCT: a laptop beside Discord), in a page at most 1120px wide, with the app bar spanning it and space-8 between the zones. Never the phone column centred in bare ground.

- **A Room** (`.dr-zones`, `room-zones.css`): the **Stage zone** takes the wide left and the **side zone** sits at its right, 400px wide, a phone column, so what's in it keeps the measure it was drawn for.
  - **During a Round:** the Stage with the Floor's strip on the left. Beside it the Waiting Room is a quiet roster, rows without their wells and 44px tall (you keep your edge), so the Stage leads. The roster is **sticky** like the Start card (its own scroll once the people outgrow the window). The Host's roster folds to the heading's counts behind a "Who's in" disclosure while a Round is under way, at every width, and shows in full again between Rounds. For the Host, the Lineup and Room settings fold away under the Stage.
  - **Between Rounds, for the Host or a Co-Host:** Up next is on the left (Start the Round for the Host), with the Floor's card under it once someone has it. That zone is **sticky**: it stays in view while the side zone scrolls, and a zone taller than the window scrolls on its own. Under Up next sit the Host's work, folded away: the Lineup, Room settings and "Recap so far" when there is one (a Co-Host gets the Lineup and the Recap). Once a Round has been played and none is left, it is the **end of the night**: the Up next card reads "No Rounds left to play" and leads with **End the Room** (spicy outline, the Room settings' own button stepping aside), then how to add a Round and the speaking timer, and "Recap so far" follows the card directly, at every width and ahead of the Floor and the people. A Room that has played no Round yet is not there: it still leads with getting people in. Before Round 1 the side zone leads with the invite (its QR 120px beside the Room code) and then the Waiting Room, whose green room is drawn at 220px, so at 1280×800 Start the Round, the invite and the first of the people are on the first screen together.
  - **Between Rounds, for a Participant or Spectator:** the Waiting Room's green room is the show, so it takes the wide zone, with How a night goes beside it.
  - **Planning:** the Open the Room card, the Lineup being built (pinned open) and the Room settings share the wide left; the Waiting Room is the side. It is one Lineup for the whole night, in the same zone from Planning into Live, so a draft survives Open the Room.
  - **Ended:** the Recap's end card stays in view on the left (sticky, its amoeba still a phone's proportions), and Prompt by Prompt reads beside it at 520px.
- **The front door** (`FrontDoor.vue`, `.dr-front`): Home, Join, the Preview, the Host PIN form, and every edge state but Connecting, which lasts a moment and gives way to the Room. The screen's card keeps its 560px column on the left, its edge on the app bar logo's, and an edge state's card sits on the optical third from 1280px. Beside the card is **How a night goes** (`NightSteps.vue`), on the bare ground with no card of its own and its heading level with the card's first line: three steps (Lineup → Round → Recap) hung off a 2px dashed muted spine on ball-starburst numbers, the Lineup's running order in miniature (fills vary, never pink). It shows only from 1024px.
- **Home** (`HomePage.vue`, `HomeHero.vue`): the front door's first card leads with the hero emblem, shrunk to 104px so "Create a Room" stays on the first screen at 390×844 and 1280×800, as its one big shape, with small back-layer accents either side of it (a teal boomerang, a sky ball starburst, mustard sparkles, ink dots), clear of every line of text. Then "Debate Room", a one-line promise and three one-line explainers (Host, Room, Next) before the form; from 1024px only Room stays, since the steps beside the card already say the rest. The PIN's help says what it is for. Once the Room is made, under 1024px the ready card sits centred in the window below the app bar, never at the top over a band of bare ground.
- **Reading order:** the DOM order is the reading order at every width (the Stage zone, then the side zone; the card, then How a night goes). Nothing is reordered by CSS. Where a laptop puts something in the other zone (the Host's Up next before Round 1, the green room), the page renders it there (`useMediaQuery`), never moves it with CSS. On a phone the order is #133's: the invite, the people, then Up next, and the cards keep one boomerang lean from top to bottom as if the zones weren't there (an empty zone takes no gap). A refusal that belongs to no field shows above both zones on a laptop, and after the people on a phone. Crossing 1024px mounts the cards that change zone anew, so the page keeps what they hold (a rename in progress, the open menu, focus). The Host's work (the Lineup, Room settings, "Recap so far") is never mounted anew: it is teleported to an empty anchor in its zone (`display: contents`, so it lays nothing out and the boomerang lean counts the card it holds), so a half-typed Prompt, timer or limit, and focus, survive the move.

The seven Moods fit on one row at 390px. Menus never clip, and under 420px they become a bottom sheet. Choice rows put the control right beside its label, and the whole row is the target. Every control is at least 44×44px.

## Elevation & Depth

Flat by design. Depth comes from overlapping shapes, the three ground layers (ground, surface, raised) and one shadow: **lift**, a hard 6px offset with no blur, like one print layer laid over another (`0 6px 0 #0f5257` in dark, `0 6px 0 #cdae7c` in light). On the night sky the offset is its own print ink, a deep atomic teal (nothing darker than the ground can show against it, so it is a colour, not a darker shade); on cream paper it is toasted tan. Either way it holds at least 1.5:1 against the ground. A card inside a card drops to raised with no shadow and the **edge** (`--edge`: a 1.5px muted inset line), since raised alone is about 1.3:1 on surface; tags carry the same edge. Inner wells (a Prompt in the Lineup, a person's row, a saved Prompt) are read-only, so they step one layer up from what they sit in (raised on surface, surface inside a raised card) with the **quiet edge** (`--edge-quiet`: 1px of line). They are deliberately not 3:1: their contents carry the meaning, and they must never look like a field (ground fill with a muted edge is the input's look). Buttons carry a 4px ink offset that presses down 3px on press.

**The scrim** (`--scrim`) sits behind every dialog and darkens the page in both themes: near-black at 78% on the night sky, ink at 55% on cream. A dialog never washes the page lighter.

**The Print Layer Rule.** No gradients, no blur, no soft drop shadows. If something needs to feel lifted, it gets the flat offset or it sits on a lighter layer.

## Shapes

The Atomic shape vocabulary lives in `src/design/shapes.ts` as SVG path data, drawn in a 100×100 box centred on 0,0. Every shape has one job, so people learn the set. A shape's job is fixed and its fill varies (the Varying Fill Rule); "varies" below means one of mustard, teal, avocado, pink or sky, with its on- token for any text on it.

- **Amoeba** (varies by Prompt, seeded by its Round and its place in the Round so back-to-back Prompts always differ; never orange: the Prompt isn't your move): holds the Prompt on every Format's Stage (`PromptAmoeba.vue`), and the night's standout Prompt on the Recap's end card, in the same fill it had on the Stage. It is drawn around the Prompt, growing with a long one, so the text stays in its calm centre (`AMOEBA_CALM` in `src/design/promptAmoeba.ts`, clear of the edge in every breathing frame). Its outline breathes over about 11s (CSS, so the motion preference stops it), and on cream paper it keeps a 2px ink edge. Beside the Middle Ground bowl it steps around avocado. Around it sit small accents only (a sparkle, dots, a small starburst, one small leaf in another fill, never pink; `PROMPT_ACCENTS`), clear of its outline and its calm centre however far they drift or it stretches, never a second big shape.
- **Kidney** (varies; never the amoeba's fill above it, never pink, never sky): holds the Floor. A small, still carrier (about 200×148 on the Stage) for the Floor's atom, its surface face sitting with at least 8px of kidney all round it (`src/design/floorAtom.ts`); on cream paper it keeps a 2px ink edge. Outside a Round, with no Prompt above it, it is teal.
- **Leaf with a spine** (disagree, agree): the poles. **Compass star** (primary): your notch on the Spectrum. **Ball starburst** (ink): every other notch.
- **Compass star, small** (ink, with a ground edge): **you**. A 16px star with fattened diagonals (`COMPASS_SMALL`) so all eight points survive, anchored on the upper-right rim of your own electron on every diagram (the Spectrum orbit, Middle Ground's atoms, the Surrounded atom, the Floor's nucleus and queue, the Recap's atoms), so you can find yourself in a crowd. It also marks your notch in a Spectrum summary's notch row (in place of a middle notch's starburst, or on a pole's upper-right rim with a ground edge), marks you in the Recap's cast, and leads your own lines in the Recap (`YouMark`, named "You"). Once a Prompt has ended nothing on it is your move, so there it is never the spark. It is never the four-point sparkle, which stays a back-layer accent.
- **Sky diamond** (sky): a raised hand, numbered with its place in the queue. It means nothing else.
- **Ball-starburst badge** (varies): a number in the calm centre of a ball-tipped starburst: Round numbers and counts, including the votes to remove a Challenger.
- **Surfboard**: a countdown. **Bowl** (avocado wherever it appears: its colour is how people know it): Middle Ground's middle. Its electrons sit wholly inside it (`bowlRows`), never across the rim or the curve.
- **Ring and dot**: Surrounded. The Center is the nucleus, the ring its orbit, the dot on the ring the Chair; an empty Chair is a dashed dot filled with the surface, an open seat the ring stops at, with a dashed "Open" pill. The atom carries the Exchange (`SurroundedAtom.vue`): "The Chair" and "Center" as muted captions with each name in a surface pill ("You" for you), the Exchange timer as a mustard stripe on an ink keyline along the bond, draining back to the Chair (ink in the last 10 seconds, never the spark) with its digits beside it at 20px, and the votes to remove the Challenger in a ball-starburst badge beside the Chair. The Challengers wait on the dashed shell, whose top stays clear for the Chair's name. One line under the atom says who's who and how the Exchange ends.
- **Dashed outer shell**: people waiting, on the edge of an atom, as surface-filled discs. On the Preview it is the poster's one big shape: "This Room isn't open yet" in its calm centre and one mustard electron on it, turning once in 20s as the sign the page is live (still under reduced motion, with "Watching for the Host to open the Room…" beside it). On Join it is the outer shell of the page's one big shape, the Room's atom: "You're invited to a Debate Room" in the nucleus's calm centre, the Host (initials) and every Participant who has joined (anonymous discs in varying fills, never pink; a "+N" past 15) on the Room's solid ink orbit, and your place on the shell where the poster's live electron was, upper right: an open dashed seat with the you star whose dashes turn once in 16s (still under reduced motion), which becomes your electron with your initials as you type a nickname. When the Room is full the seat loses its star, and the form and its spark give way to a wait with no action ("Watching for a place to open…", the same mustard pulse as the poster). In the Waiting Room between Rounds it is the **green room** (`GreenRoom.vue`, `src/lib/greenRoom.ts`), the page's one big shape for every role: "Up next", the Round's Format glyph, "Round N" in Righteous and the Format's name in its calm centre (or "No Rounds left"), the Host and Participants as electrons with initials on the dashed shell, neighbours stepping through the varying fills as on Join (never pink), clockwise from 12 o'clock in the list's order (past 14 people, 13 and a raised "+N"), and Spectators as surface-filled, dashed-outline electrons (told apart without colour) on a fainter muted dotted ring outside it, the first half a step past the first person (past 16, 15 and a "+N"; the ring shows only when someone is watching). Your electron is always drawn, with the you star; the Floor ring stays on the Floor's strip. The accessible list follows it, as the page's one roster, under a count that matches the rows ("4 in · 1 watching", the Host included). The Host's page before Round 1 runs invite (the QR on a raised plate, the Room code in two groups of five in Righteous to read aloud, the link on one line (a long address gives way with an ellipsis and the Room code's end stays whole), Copy link and, where the platform has a share sheet, Share), then the Waiting Room, then Up next with "4 in · 1 watching · you're not Playing", "I'm Playing the next Round", the speaking timer and Start the Round; after Round 1 the Start card leads as "Start Round N" carrying only the new facts ("Middle Ground · 1 Prompt · you're not Playing"), and the invite folds into a disclosure. Between Rounds the Floor's card follows the Waiting Room. "Recap so far" appears once a Prompt has been revealed or has ended. The Lineup and Room settings fold into disclosures once the Room is Live, keeping their drafts while folded (the Lineup opens itself whenever no Round is left). On a phone, once 2 or more are in and a Round is planned, a "Jump to Start the Round" secondary pill beside the Live tag takes the Host (and focus) down to Up next: a jump, not a sticky Start, which would add a second primary and let a Host start without seeing "I'm Playing the next Round". A Spectator is told "You're watching as a Spectator." under the Waiting Room heading, with Switch to Participant; while a Round is played the Stage's own line says it instead, so no screen says it twice. A Co-Host's own card leads their page ("You're a Co-Host: the Host starts the Round", no kicker), then the people. In a Waiting Room row the Host and You tags share one line.
- **Side pair**: Middle Ground's two Sides named outside the Stage (the Preview's bill), as two ink-outlined pills in the Side fills (disagree, then agree, with their on- tokens) joined by a muted "vs".
- **Edge-state motifs** (hero size, 160px, the screen's one big shape, on a centred card with a heading, a sentence and the next step as a secondary pill, set on the optical third of a desktop window; `EdgeState.vue`): **the atom assembling** for connecting (`RoomConnecting.vue`: the orbits swing in round the nucleus, then the electrons land, over a 5s cycle; still under reduced motion, with the orbits in place and one electron landed); **the empty shell** (`GLYPHS["shell-empty"]`: an atom with nobody home, the dashed shell round an empty nucleus drawn like an empty Chair) for Room not found; **outside** (`GLYPHS.outside`: a shell round an ink nucleus, as in the emblem, and one neutral, surface-filled electron alone beyond it, the subject) for removed; and the hero emblem, the front door, for page not found.
- **Veiled amoeba** (varies, behind an ink veil): a **Surprise Prompt**, the Prompt's amoeba screened by three parallel ink hairlines rising to the right, so it reads as there but veiled, down to 20px. It is never the sparkle, which means "selected".
- **Format glyphs** (`GLYPHS` and `FORMAT_GLYPH`): **Spectrum** is two leaf poles at the ends of a notched line, **Middle Ground** the Stage's bowl (avocado, as on the Stage) with the two Sides' balls at its rim, **Surrounded** ring and dot. They name a Format in the Lineup, the Preview, select items and the Recap.
- **The ready moment** (Home's "Your Room is ready"): a mustard ball starburst (`GLYPHS.badge`, 128px) with an on-mustard tick in its calm centre, in place of the emblem as the card's one big shape. It lands once over 300ms (still under reduced motion) and sits above the heading, not behind it, because the heading is wider than the starburst's calm centre (Calm Centre Rule). Never orange: the one spark is the way on.
- **Atom emblem** (`GLYPHS.atom`, `AtomEmblem`): the app's mark. An ink nucleus, three dashed orbits a third of a half-turn apart and one small electron on each (half the nucleus), in mustard, teal and avocado: never orange (nothing in it is your move) and never pink (the screen keeps its one pink). The ink strokes hold 3:1 on every ground layer in both themes, and each electron keeps its ink outline. Two sizes: **bar** (44px, beside the wordmark, still, with longer dashes so the orbits stay distinct where they cross) and **hero** (160px, on the front door and the edge states, turning once in 40s like the hairline atom, and still under reduced motion). Decorative unless given a label.
- **Boomerangs, sparkles, dots, small starbursts**: back-layer accents in the margins.

Outside the big containers, shapes are Vue components usable on any surface: `ShapeIcon` (a glyph as its own small picture, decorative unless given a label), `ShapeGlyph` (a glyph inside a drawing) and `StarburstBadge` (the badge with its number in HTML). The dev-only page at `/_shapes` shows each one, the fill rule and an electron with its marks.

**Electron marks.** On a lone electron: you upper right, hand upper left, Mood lower right (`electronMarks` in `shapes.ts`), none crossing the initials. In a crowd each electron's marks turn to its free side (out of the orbit, or in toward the notch on an inner ring), so a hand or a you star bites only its own disc.

**Diagram text.** Text in a drawing is sized apart from the drawing (`src/design/diagramText.ts`, `useDiagram`): an SVG scales its text with it, so each drawing measures itself and sets its initials, notch labels, hand numbers and counts in drawing units that render at their design size, never below 12px. Marks that hold text scale with it.

Controls are pills (radius-pill). Cards lean like a boomerang: corners alternate radius-lg and 8px, and neighbouring cards mirror each other.

**The Two Big Shapes Rule.** At most two big shapes per screen. On the Stage they are the Prompt's amoeba and the Format diagram (the Spectrum orbit, Middle Ground's Side atoms and bowl, the Surrounded atom); the Floor is a compact strip right under the Prompt on a small kidney, not a third. On the Ended screen the end card's amoeba stands alone. A third means something is decoration and should go.

**The Calm Centre Rule.** Text sits only in a shape's fixed inner area, never across an edge, a spine or a hairline. Small shapes sit behind containers or in margins and never cross text.

## Components

Behaviour and accessibility come from UI SDK (`@ui-sdk/vue`) for every interactive control; these are the visual decisions. Classes are prefixed `dr-` and state hooks are native attributes first (`[disabled]`, `[aria-pressed]`, `[aria-invalid]`, `[aria-selected]`, `[aria-expanded]`), then `is-*` classes for app state.

### Buttons

- **Shape:** a full pill (radius-pill), 2px border, at least 44px tall.
- **Primary:** the spark, full width and 52px, on-primary text, a 4px ink offset. One per screen: when the Stage is waiting on your move, the Floor's Raise hand steps down to secondary.
- **Secondary:** transparent with an ink outline, as wide as its words (only the primary spans the column). **Danger:** a spicy outline, never filled. **Link:** quiet underlined text whose words sit on the text edge, still a 44×44px target (start-aligned, so even "Back" sits on the edge); a standalone link (`.dr-link`) is the same. A next step that goes somewhere (Create a Room, Start your own Room, Go home) is a real link drawn as a secondary pill (`a.dr-pill`, `HomeLink.vue`), or as the primary (`a.dr-pill.primary`, `<HomeLink primary>`) when it is the screen's one next step, as on the Recap's end card. A Back or Cancel beside a primary is a link. A destructive link is underlined spicy text, never a pill. An icon link (the reorder arrows: 20px ink strokes, 2.5 wide, round caps, like the disclosure marker) has no underline, and a list of one shows no arrows.
- **Disclosure:** a show-and-hide section (UI SDK Collapsible, never a bare `<details>`): a 44px secondary pill led by a round-tipped ink plus that folds to a minus while open.
- **Hover / Active:** rises 1px with a 5px offset; presses 3px down to a 1px offset. **Disabled:** raised fill, muted dashed border. A button that's only paused (Continue as the Host while PIN entry is locked) keeps focus and says so with `aria-disabled`, with why beside it, and opens again by itself. A disabled link goes quieter instead: no fill, no ring, no underline, faded, so it never outshines an enabled one.

### App bar

- **Wordmark:** leads the bar on every screen: the atom emblem at bar size and "Debate Room" in Righteous at the title size, ink, as one link Home (44px tall, the 3px focus ring, underlined only on hover, `aria-current="page"` on Home).
- **Theme toggle:** quiet. Muted Jost label words with no frame of their own; the chosen theme is ink on a small raised pill with the edge. It sits at the bar's right but comes after the page in the DOM, so the wordmark and the page's own content come first in the Tab order. Every item is still a 44px target.

### Chips (Tags)

- **Style:** a 28px pill on raised with ink label text and a 1.5px muted edge (the edge holds 3:1 on every ground; the fill drops on a raised ground), or the Chill or Spicy text colour with its shape glyph. The Host tag is mustard with an espresso edge, the Co-Host a mustard ring with a muted inner line, since mustard alone is under 3:1 on cream. Live is a raised pill with a teal (teal-edge) edge and dot; Revealed is the same pill with an Ember edge and sparkle (the Spark Rule). The Spectrum Stage's "Locked in" and "Changed their mind" are transparent pills with ink text and a 1.5px ink edge ("Deciding" and "Furthest apart" muted text on a muted edge), never gold. A Stage opens with its Format and place in the Round ("Spectrum · Prompt 1 of 2") as one small sentence-case line, not a kicker, and screen readers hear it whole.
- **Status shapes** (the diamond, teardrop and sparkle leading a notice or toast) are ink-outlined like every atomic shape, so they hold 3:1 on cream.

### Cards / Containers

- **Corner Style:** the boomerang lean (radius-lg and 8px, alternating).
- **Background:** surface; raised with a 1.5px muted edge and no shadow for a card inside a card (never a lifted card in a card).
- **Text:** body text wraps `pretty` (no one-word last lines) and headings wrap `balance`.
- **Shadow Strategy:** lift (see Elevation & Depth).
- **Selection:** a 3px ink outline, never the spark. Interactive cards are a real button or link.
- **Foot** (`.dr-card__foot`): a way in that's only for some people (a visitor's "Created this Room? I'm the Host") sits at the card's foot under a 1px --line hairline: a muted lead-in, then a secondary pill (more than a text link, so the way in is found), so it never competes with the card's primary.

### Inputs / Fields

- **Style:** ground fill (so they stand out from the surface cards they sit in), radius, 44px tall, Jost.
- **Focus:** the 3px focus ring, offset 2px. **Error:** aria-invalid with a heavier spicy edge and a spicy message led by a ▲; the focus ring leads while the field has focus. **Disabled:** muted.

### Electron (signature)

A person: a 14px-radius disc in their pole's fill with a 2px ink outline, their initials, their Mood emoji at bottom-right, and a 3px primary ring when they have the Floor, drawn once per screen (the Spark Rule). A raised hand's numbered sky diamond shows once, on the Floor's queue; diagrams and rows leave it to the Floor. In the open orbit they get name pills; closed orbits show initials and bob 3px.

### The Floor (signature)

A compact strip right under the Prompt on every Stage, so who has the Floor is on the first screen (PRODUCT's glance test); outside a Round it is a card of its own, shown only once someone has the Floor or a hand is up.

- **The atom**, on its small kidney: a surface face (2px edge in the kidney's on- token, at least 8px of kidney all round it) holding everything, so its strokes and text are ink on surface whatever the fill. Whoever has the Floor is the **nucleus**: a 32px raised disc with their initials (13px), the 3px primary ring and, when it's you, the you star on its upper-right rim, clear of the initials. No one has it: an open, dashed nucleus. The speaking timer's arc rings the nucleus (mustard on an 8px ink keyline, ink in the last 10 seconds); with no timer, two plain ink orbits cross behind it. The raised hands ride the dashed outer orbit as **numbered electrons**, in order, clockwise from the upper left: initials (12px) on a surface disc, the sky diamond with their place in a slot of its own half a step on along the orbit (every diamond at least 4px clear of every disc, the eight slots spread round the whole orbit), the you star on your disc's upper-right rim (where it may cross the face's edge onto the kidney, on its ground halo), four seats at most and a "+N" past that.
- **Beside it**, on the card: "On the Floor" (label, muted), the name at the title size with their Mood, wrapping at its spaces to two lines at most ("No one yet" when empty), everyone else with the Floor as small row electrons under it, each ringed there unless a diagram or seat already rings them, the time left at the **Count** size (Righteous 40/40, tabular, `role="timer"`), and "Next: Dev, then Kiki" (first names). During a Surrounded Exchange the clock (arc and digits) is the **Exchange's**, labelled "Exchange time", in place of any speaking timer: a visual copy, hidden from screen readers, since the atom holds the one real Exchange timer.
- **Under it**, one thing to do: Raise your hand (the primary, stepping down to secondary when the Stage waits on your move), your place with Lower your hand, or "You have the Floor." The Host and Co-Hosts get **Give it to <first name>** in one tap and Take it back on one row (a long name wraps the button at its spaces, never mid-word), and the labelled speaking timer on one line of its own below; giving the Floor to anyone else, or taking it back from one of several holders, is on that person's row in the Waiting Room (its ⋯), so no screen lists everyone twice. A Spectator gets nothing there: the Stage or the Waiting Room already says they're watching.
- On a phone the kidney reaches into the card's padding so the name has room; wider, the strip centres under the Prompt; from 1024px the strip is drawn 1.5x (CSS `zoom`), so it holds its own on a laptop. It is never drawn smaller than its design size, so its 12px stays 12px.
- Between Rounds, with the Floor hidden, a Participant's "You're in" carries a secondary Raise your hand, and the Host's and a Co-Host's Up next card carries the speaking timer.

### The Orbit (signature)

Each Spectrum notch is a nucleus with its people evenly spaced on a dashed orbit that widens as it fills (22px for one person, 26px for two or three, 34px for four or more, a second ring past six). Your orbit is open, on a raised fill, with names; the others open on tap. Each orbit is a focusable button whose label names the notch, the count and the people.

### Middle Ground's atoms (signature)

The drawing is the list. Each Side is an atom with its people as electrons, and the bowl between them holds whoever stepped in, in their Side's fill, seated from about 40% down inside it. Like the Orbit, your Side (or the bowl, once you're in it) is open, with its people named under the drawing (`PeopleCluster`, shared with the Orbit's full-orbit list: small electrons on raised pills with their Mood and Floor ring, names whole or cut at 14ch, never a stub), and the others open on tap. Each atom and the bowl is a focusable button whose label names it, the count and the people. Before the reveal someone Playing, a Spectator or a mid-Prompt joiner sees who has chosen (a tick, "N of M have chosen"), never which way. The bowl is closed: a dashed ink lid across its flat top, the avocado at full strength under an ink veil of three hairlines (as on a Surprise Prompt's amoeba), and "Hidden until the reveal" in its calm centre, so it has nothing to tap and the drawing never reads as an empty face. Straight under the drawing sit the count (or, once choices are out, the headline) and the Host's next step, then the open names, then the tap hint. A Host or Co-Host also gets one compact list of everyone (name on its own line, Side and status under it, Move). **Once choices are out the lists carry only what the drawing doesn't:** the open names are the Side or "The middle" and the names alone, run together (no second electrons, no count; someone bundled into a "+N" keeps theirs), and the Host's rows say only the Side that Move would change, with no Mood badge. **The reveal is a moment:** a ball-tipped starburst (twelve ink rays with mustard balls, evenly round the bowl's centre) stands out once over 1.6s, and the headline ("3 people stepped into the middle", Righteous at the title size) arrives with it, announced to screen readers. Under reduced motion the starburst is a still that fades in and out over 150ms and the headline fades in over 150ms. Someone who arrives after the reveal sees the headline still, with no burst.

### The Orbit Menu (signature)

A Host's or Co-Host's way from a person on the Stage to the Floor and their actions: the revealed Spectrum's electrons, Middle Ground's atoms and bowl, and Surrounded's. Nobody else gets anything, and before the reveal there is nothing to tap. It adds nothing to the drawing: each electron lies under an invisible target at least 44px across (a dashed ink ring under the pointer, the focus ring 4px out), named "Ada, actions". Electrons whose targets would overlap are one capsule, named for everyone in it. On Surrounded the Center and the Chair have a target only while they have the Floor, to take it back.

- **Floor first:** one main action, in the Floor's words: **Give the Floor** (nobody has it), **Add to the Floor** (someone else has it) or **Take it back** (they have it). It is a pill in the Floor's **avocado** with on-avocado text and a 2px ink edge, never the spark: running the Floor isn't "your move". **More…** (a surface pill with the same edge) opens the person's usual actions: Rename, Co-Host and, after a dashed rule, Remove in spicy, with the same confirmations as the Waiting Room. Nothing destructive is one tap from the Stage.
- **The phone (under 420px):** the menu's bottom sheet, titled with the name, the Floor pill full width at 52px and More… under it.
- **Wider, one person:** a real orbit. A 2px dashed ink ring opens round the electron (at least 50px radius), their name sits on top of it like an open orbit's name pill, and the two pills sit on the ring with the lift; the one under the pointer or the arrows rises 1px. No card behind them.
- **The pills take the free side:** away from what the electron goes round (its notch, atom, bowl or Surrounded's shell), under it when it sits below that or the sides have no room on the Stage's card, and otherwise toward the middle. The ring stays on its electron; by the screen's edge it's the pills that move to stay on screen.
- **Center and Chair:** the one **Take it back** pill, on a ring that hugs the electron, with no name pill: the drawing already names them (the name stays for screen readers).
- **A crowd:** an ordinary menu card (a sheet on a phone) headed "3 people here", each a row with their electron and, for a holder, "Has the Floor". It opens beside the cluster it lists and runs down from it, no taller than 320px before it scrolls.
- **A level down:** a person in a crowd, and More…, are submenus. Wider than a phone they fly out the way the pills went; in the sheet the level takes the list's place, and the row that opened it stays on top reading **Back**.
- **The Prompt stays in view:** on a laptop nothing in the menu reaches the Prompt's amoeba; the drawings sit well below it and a crowd's card runs downward.
- **Keyboard:** arrows move between actions, → opens a level, ← or Escape leaves it, Escape from the first level closes, and focus returns to the electron. Rename opens beside the electron once the menu has closed.

### The Lineup (rundown)

- **Running order:** the Lineup reads like a show's rundown sheet. Each Round's card hangs off a 2px dashed muted spine (an orbit line) on its ball-starburst badge, numbered, with the Round fills varying down the list (`shapeFill(i, { pinkOnScreen: true })`, so no pink). Each Round's Format select leads with the Format's glyph, in the list and on the trigger.
- **Round header:** "Round N" with its Prompt count under it, then the Round's own controls on the same line, on every Round: the reorder arrows and its ⋯ (Remove Round N…) as one group in a quiet pill (`--edge-quiet`), centred on the header, so its ⋯ reads as the Round's and not as one more Prompt's.
- **Prompt rows:** read-only wells (surface, quiet edge) with the number, the Prompt and its ⋯. Its menu opens under the Prompt in quotes, its items are words only (no icons), Surprise Prompt is a checkbox item marked with the sparkle when on, and every item's accessible name names the Prompt ("Move up “…”", "Edit “…”", "Surprise Prompt “…”", "Remove “…”"). A Surprise Prompt shows the veiled amoeba and "Surprise" under its text.
- **Middle Ground Sides:** a pair, face to face, with a muted Righteous "vs" between them, even at 390.
- **Picking Prompts** is its own step: a titled panel ("Add Prompts to Round N") that takes focus when opened, takes it back after each add, and hands it to "Pick Prompts" on Done. While it's open its Round spans the whole column: the spine and its gutter go, and the Round's number moves inside the card, before "Round N", with clear space all round. Its add button rides in the **add bar**, stuck to the bottom of the screen while the list scrolls (raised, a 1.5px muted top line), with Done beside it. The button is secondary, never the spark (the Planning card's Open the Room is the screen's one primary), and its count is a **count pill**: mustard with on-mustard text and a 1.5px ink ring. Prompts already in the Round show ticked, settled (surface, solid line edge, muted box) and marked "Added to this Round", and can't be picked again; a saved Prompt already in the Round shows an Added tag (and can still be forgotten), and writing one in again is refused on the field. Up to 480px a saved Prompt takes its row's full width, with Add (or the Added tag) and Forget on the line below; at every width a hyphenated word in a saved Prompt stays whole and never breaks at its hyphen. "Best for …" shows only on a Prompt that doesn't suit the Round's Format. The toast says what was added ("Added 2 Prompts to Round 1.", or the Prompt itself when it's one).
- **Cancel the Room** sits in the Planning card's foot, space-6 below Open the Room, after a muted "Not running it after all?".

- **The ⋯ trigger** (a person's, a Round's or a Prompt's actions) is three ink balls, quiet: no ring until it's hovered, open or focused. It always ends its row's line: a person's tags wrap among themselves (Host above You) before the ⋯ would.

### The Recap (end card, then Prompt by Prompt)

- **End card** (`RecapEndCard`): the Ended screen's first view, and its one big shape. "This Room has ended", then the headline row in Righteous at the title size ("2 Rounds · 5 Prompts · 6 people") and straight under it the warm thank-you in the Host's voice. Then the amoeba holding the night's standout Prompt (the one that changed the most minds, among people still in the Room: they ended nearest another notch than where they locked in, or on the other side of stepping in than their choice at the reveal; a tie goes to the most Moods, then the earliest), kept to a phone's proportions on a laptop, with why in a plain sentence under it ("Changed 2 people's minds."). No kicker above it. Then the cast like closing credits: each person still in the Room as an electron with their final Mood (the name 8px under the disc, so the badge never touches a label), the you star on your electron's upper-right rim and "Host" under the Host's name, under a 2px dashed muted line (the outer shell, laid flat). One next step is the screen's primary, a real link Home (`<HomeLink primary>`): "Start your own Room", or for the Host "Run another night". Under it, "Save the Recap" (a secondary pill: a plain-text file in words) and "Save as JSON" (a link), then when the Recap expires, as a quiet muted line.
- **The atom leading each Prompt** (`RecapAtom`, geometry in `src/lib/recapAtom.ts`): under each Prompt's title in Prompt by Prompt (the Ended screen and the live "Recap so far"), one atom of how the room split, drawn 240px square and centred in the column (the same at 390 and 1280), ahead of the sentences and Moods. People are electrons with initials and a 2px ink outline, sized through the diagram-text mechanism so nothing renders under 12px; your electron carries the you star on its upper-right rim; whoever changed their mind carries a dashed 1.5px ink ring 3px outside their rim. Still (nothing moves, so there's nothing to reduce) and never the spark: the Prompt is over. A Prompt that was never revealed gets no atom; its "not revealed" line stands alone. One image to a screen reader, named with the split in words ("2 Strongly Disagree, 1 Disagree, 3 Agree; 2 changed their mind.").
  - **Spectrum: the Starburst.** An ink nucleus with five 2.5px ink spokes fanned over it, one per notch from Strongly Disagree to Strongly Agree: the two Strongly spokes dip 25° under the horizontal, the middle three spread evenly between them (Neutral straight up). Everyone who ended with a position sits on the spoke of the notch they ended nearest, stacked outward from the nucleus, in the pole fills (Disagree notches `disagree`, Agree notches `agree`, Neutral surface), so it reads without colour: the spoke says the notch. People sit 30 units apart (clear of a neighbour's dashed ring): in single file on the spoke while it has room, then two abreast zigzagging either side of it, and only a crowd too big for that grows as a wedge along the spoke on a hex lattice, taking more of the angle towards a quieter neighbour and, with the other Strongly notch empty, wrapping on under the nucleus; no spoke runs under someone on another notch, and 2 to 16 people at any mix, all 16 on one notch included, fit without touching. A populated spoke reaches at least 96 units (past its farthest electron) to an ink ball; an empty notch keeps a short spoke with its ball. Its name also carries what the notch row used to show: each notch's count locked in and at the end.
  - **Middle Ground:** the two Sides as atoms, upper left and upper right (a small ink nucleus, hidden when the inner ring holds people), with whoever stayed as electrons on their Side's orbit in that Side's fill. The avocado bowl between and below them holds whoever ended stepped in, in their own Side's fill, wholly inside the bowl in rows narrowing as it curves (all 16 fit).
  - **Surrounded:** the Center as the nucleus (a surface electron), the Chair on its ring at the top holding whoever was last in it (raised; an open dashed seat if nobody took it), and everyone else Playing as surface discs on the dashed outer shell.
- **Notch row** (`SpectrumSummary`, on the Stage's summary card only; the Recap leads with its atom instead): the orbit's five notches laid flat on a 2px ink line, ink-outlined leaf poles at the ends in the pole fills and ball starbursts between, each on a disc of its card's fill so the line stops at it. Under each, its label and "before → after" counts (the after count ink and bold, the before muted), keyed "Locked in → at the end" in ink at 14px. Your end notch is the small compass star (in place of its starburst, or on a pole's rim) with an underlined label. Labels are capped at 10ch so both Strongly labels wrap alike. It reads without colour: the poles differ in shape and lightness, and every count is a number.
- **Prompt by Prompt** (`RecapPanel`): Floor time (only once someone has had it) as teal bars with an ink edge; each Round under its Format glyph; each Prompt under its own title (no "Prompt N" kicker), led by its atom, then its lines with names run together and the commas drawn by CSS. Each move is told once: a Mood line ("Linus went 😮, then moved from Agree to Neutral") tells it, or else one line per person from where they started to where they ended. Its Moods inline as raised pills of only the Moods people picked, most first, and who felt what in order, without timestamps (the JSON keeps them). Spectators' Moods come last on their own "Spectators" line, apart from the Moods of people Playing: an anonymous tally in the same pills drawn as a Spectator's electron is, a 1.5px dashed ink outline with no fill. The live "Recap so far" is the same, with the save actions in its head.

### Mood, Timer, Menu, Toast

- **Mood:** seven 44px emoji toggles (😀 ❤️ 😂 😮 🤔 😢 😠) in one single-select row. The Mood Check-in keeps its card's padding on a phone: up to 480px it reaches space-2 into the Stage's padding so the seven fit at 390, and under 388px they sit four then three. A Spectator gets the same row while a Prompt is on, under a muted line saying nobody sees it live and it goes in the Recap, set space-1 under the Stage's own Spectator line so the two read as one note; it's never anyone's move, so nothing around it is the spark, and once the Prompt ends a muted line names their Mood instead.
- **Timer:** an atom whose orbit drains, the arc mustard on a 1.5px ink keyline (ink alone in the last 10 seconds); never the spark, since a countdown is nobody's move. Those last 10 seconds also carry a **"Wrap up" pill** (ink fill, ground text, 12px, still, so reduced motion keeps it, and never red): under the digits in the Floor strip, which clocks a Surrounded Exchange too, so the atom doesn't say it a second time. On the Floor the arc rings the speaker at the nucleus and its digits sit beside the atom at the Count size (`useTimer` in `src/lib/useTimer.ts` is what every countdown shares). The surfboard bar's stripe is on-teal on its teal board, the spark only on a Check-in still waiting on you. `role="timer"`, announcing only at 30s, 10s and 0.
- **Menu and Select:** a popover listbox with a sparkle on the selected item (a checked menu item too: the sparkle is the one "selected" mark); a bottom sheet under 420px. When a field's label alone is ambiguous (every Round has a "Format"), the list carries a Righteous title naming it ("Round 2 · Format"), which also names the listbox.
- **Toast:** short, warm status in a polite live region.

## Do's and Don'ts

### Do:

- **Do** keep the Prompt the largest thing on the Stage and readable in three seconds in a dark room at 50% brightness.
- **Do** give every shape its one job from the Shapes list, and keep ambient motion slow (10–20s cycles), decorative and stopped entirely under `prefers-reduced-motion` (no SMIL `<animate>`, transitions instant or a 150ms fade).
- **Do** use the glossary's words in copy (Room, Round, Prompt, Stage, the Floor, Lineup, Waiting Room) and speak like a good host: short, warm, telling people what they can do next ("11 of 11 locked in · you can move now").
- **Do** meet WCAG AA in both themes: 4.5:1 for text on its documented ground, 3:1 for meaningful graphics, a visible 3px focus ring offset 2px, and an accessible name on every Stage SVG summarising its counts.
- **Do** check a UI change against this file with `/impeccable critique` or `/impeccable audit`.

### Don't:

- **Don't** use burnt orange for anything but "your move", and don't show disagreement in red.
- **Don't** use gradients, blur or soft shadows, or put a third big shape on a screen.
- **Don't** let text cross a shape's edge, spine or hairline, or let a name break letter by letter.
- **Don't** leak hidden information. Before a reveal, someone Playing sees who has locked in or chosen, never where: names, "N of M locked in" and their own electron, and no other position or choice in the DOM, accessible names, ordering, per-notch counts or animation timing. A Spectator, and a Participant who joined mid-Prompt until the next Prompt, sees exactly the same. Only a Host or Co-Host who isn't Playing sees positions and choices before the reveal, marked as a peek (`is-peek`: a dashed outline and softer initials on the full pole fill, never a fill dimmed by opacity) with "Only you can see this". The server enforces this (ADR 0002).
- **Don't** introduce lobby, game, player or moderator in copy.
