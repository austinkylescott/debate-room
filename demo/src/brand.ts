// Colours and fonts from the app's own tokens (src/styles/tokens.css in debate-room).
export const LIGHT = {
  ground: "#f5e8cf",
  surface: "#fffaf0",
  raised: "#eedcbc",
  ink: "#1d2b33",
  muted: "#55605f",
  primary: "#e3602a",
  primaryText: "#a3401a",
  mustard: "#f2ad1d",
  teal: "#2f8f8a",
  avocado: "#8c9a2e",
  pink: "#e2739f",
  sky: "#4aa3d8",
};
export const DARK = {
  ground: "#132229",
  surface: "#1b2f38",
  raised: "#26414c",
  ink: "#fbf1dc",
  muted: "#b5c3c0",
  primary: "#f2733a",
  primaryText: "#ff9a63",
  mustard: "#f5b82e",
  teal: "#3fb8a9",
  avocado: "#a3c255",
  pink: "#ef86b4",
  sky: "#5bb4e4",
};
export type Palette = typeof LIGHT;
export const DISPLAY = "Righteous, sans-serif";
export const BODY = "Jost, sans-serif";

// The Atomic shape vocabulary (docs/design/shapes.ts), each path in a 100x100 box centred on 0,0.
export const SHAPES = {
  amoeba:
    "M-44,-6 C-48,-34 -10,-46 18,-40 C44,-34 52,-8 40,12 C30,28 34,40 16,44 C-4,48 -10,30 -26,30 C-42,30 -42,12 -44,-6Z",
  kidney:
    "M-40,-6 C-44,-30 -14,-40 8,-34 C34,-28 48,-6 42,14 C36,34 10,40 -6,32 C-14,28 -12,16 -22,16 C-34,16 -38,8 -40,-6Z",
  boomerang:
    "M-50,-22 C-47,-32 -37,-32 -31,-25 C-19,-11 -9,-2 2,-1 C14,-2 26,-14 38,-32 C43,-40 53,-38 51,-28 C45,-6 24,26 2,28 C-20,28 -42,2 -50,-22Z",
  sparkle: "M0,-50 C4,-8 8,-4 50,0 C8,4 4,8 0,50 C-4,8 -8,4 -50,0 C-8,-4 -4,-8 0,-50Z",
  leaf: "M0,-48 C26,-26 30,18 0,48 C-30,18 -26,-26 0,-48Z",
  bowl: "M-48,-12 A48,48 0 0 0 48,-12Z",
  diamond: "M0,-48 L20,0 L0,48 L-20,0Z",
};
