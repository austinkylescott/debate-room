// Diagram text is sized apart from the drawing (DESIGN.md's 12px Floor Rule): an SVG scales
// its text with it, so text set in drawing units shrinks when the drawing does.
import { describe, expect, it } from "vite-plus/test";
import {
  DIAGRAM_TEXT,
  PHONE_DIAGRAM_WIDTH,
  diagramTextVars,
  renderedPx,
  textUnit,
} from "./diagramText";

/** Every diagram, its drawing's width, and how wide it renders in a 358px content column. */
const DIAGRAMS = [
  { name: "Spectrum orbit", view: 358 },
  { name: "Middle Ground atoms", view: 358 },
  { name: "Surrounded atom", view: 358 },
  { name: "Floor dial", view: 86 },
];
/** At 390, the content column is 358px; a card's padding takes it down to about 326. */
const WIDTHS_AT_390 = [358, 326, 310, 290];

describe("diagram text", () => {
  it("sets every initial, notch label, hand number and count at 12px or more", () => {
    for (const [kind, px] of Object.entries(DIAGRAM_TEXT)) {
      expect(px, kind).toBeGreaterThanOrEqual(12);
    }
  });

  it.each(DIAGRAMS)("never renders below 12px at 390 on the $name", ({ view }) => {
    for (const width of WIDTHS_AT_390) {
      // The Floor dial is drawn at a fixed 86px, whatever the column.
      const rendered = view === 86 ? 86 : width;
      for (const [kind, px] of Object.entries(DIAGRAM_TEXT)) {
        expect(renderedPx(px, view, rendered), `${kind} at ${width}`).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it("keeps its design size when the drawing renders at full size or larger", () => {
    expect(textUnit(358, 358)).toBe(1);
    expect(textUnit(358, 420)).toBe(1);
    expect(renderedPx(12, 358, 420)).toBeCloseTo(12 * (420 / 358));
  });

  it("grows in drawing units as the drawing shrinks, so it renders at its design size", () => {
    expect(textUnit(358, 326)).toBeCloseTo(358 / 326);
    expect(renderedPx(12, 358, 326)).toBeCloseTo(12);
  });

  it("assumes the phone's width before the drawing has been measured, so 390 never flashes small", () => {
    expect(textUnit(358, 0)).toBeCloseTo(358 / PHONE_DIAGRAM_WIDTH);
    const unmeasured = parseFloat(diagramTextVars(358, 0)["--dr-text-initials"] ?? "0");
    expect(unmeasured * (PHONE_DIAGRAM_WIDTH / 358)).toBeCloseTo(12);
    expect(textUnit(86, 0)).toBe(1);
  });

  it("hands each size to CSS as a custom property in drawing units", () => {
    const vars = diagramTextVars(358, 326);
    expect(vars["--dr-text-unit"]).toBe((358 / 326).toFixed(4));
    expect(vars["--dr-text-initials"]).toBe(`${((12 * 358) / 326).toFixed(2)}px`);
    expect(Object.keys(vars)).toHaveLength(Object.keys(DIAGRAM_TEXT).length + 1);
  });
});
