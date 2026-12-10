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

# Design System: Debate Room

<!-- impeccable:design-map -->

Name: Debate Room
Colors: primary: primary #f2733a; secondary: mustard #f5b82e; tertiary: avocado #a3c255; neutral: ground #132229; primary: on-primary #1a0f08; primary: primary-text #ff9a63 (+48 more in the sidecar)
Fonts: Righteous (prompt, count, title); Jost (body-text, label)
Spacing: space-1 4px, space-2 8px, space-3 12px, space-4 16px, space-6 24px, space-8 32px
Radius: radius 14px, radius-lg 28px, radius-pill 999px
North Star: "The Atomic Living Room"
Rules:

- The Spark Rule. Burnt orange means "your move" and nothing else.
- The Never-Red Rule. Disagreeing is part of the fun, not an alarm: disagree is always the cool teal-blue.
- The Fill-Only Rule. mustard, teal, avocado, pink and sky never colour text.
- The Varying Fill Rule. A shape's job is fixed; its fill varies.
- The 12px Floor Rule. Names, notch labels and tags never go below 12px.
- The Whole-Name Rule. Names never break letter by letter: one line, `white-space: nowrap`, an ellipsis, and the full name in `title` and the accessible name.
- The Print Layer Rule. No gradients, no blur, no soft drop shadows.
- The Two Big Shapes Rule. At most two big shapes per screen.
- The Calm Centre Rule. Text sits only in a shape's fixed inner area, never across an edge, a spine or a hairline.
  Don't:
- Don't use burnt orange for anything but "your move", and don't show disagreement in red.
- Don't use gradients, blur or soft shadows, or put a third big shape on a screen.
- Don't let text cross a shape's edge, spine or hairline, or let a name break letter by letter.
- Don't leak hidden information.
- Don't introduce lobby, game, player or moderator in copy.
  Do:
- Do keep the Prompt the largest thing on the Stage and readable in three seconds in a dark room at 50% brightness.
- Do give every shape its one job from the Shapes list, and keep ambient motion slow (10–20s cycles), decorative and stopped entirely under `prefers-reduced-motion` (no SMIL `<animate>`, transitions instant or a 150ms fade).
- (+3 more)
  Map: src/lib/floorRings.ts
  Map: src/design/shapes.ts
  Map: src/design/promptAmoeba.ts
  Map: src/design/floorAtom.ts
  Map: src/lib/greenRoom.ts
  Map: src/design/diagramText.ts
  Map: src/lib/useTimer.ts
  Full: .impeccable/design-full.md (read a section when you need its detail)
