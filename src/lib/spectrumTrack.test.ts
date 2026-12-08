// The Spectrum track as the Stage draws it: notch jumps, what a screen reader
// hears, and how markers stack so names stay legible.
import { describe, expect, it } from "vite-plus/test";
import { describePosition, nextNotch } from "./spectrumTrack";

describe("jumping notches (Page Up / Page Down)", () => {
  it("goes to the next notch up or down from between notches", () => {
    expect(nextNotch(62, 1)).toBe(75);
    expect(nextNotch(62, -1)).toBe(50);
  });

  it("moves on to the neighbouring notch when already on one", () => {
    expect(nextNotch(25, 1)).toBe(50);
    expect(nextNotch(25, -1)).toBe(0);
  });

  it("stays put at either end", () => {
    expect(nextNotch(100, 1)).toBe(100);
    expect(nextNotch(0, -1)).toBe(0);
  });
});

describe("what a screen reader hears for a position", () => {
  it("names the notch when the position is on one", () => {
    expect(describePosition(0)).toBe("Strongly Disagree");
    expect(describePosition(75)).toBe("Agree");
  });

  it("gives the number and the notches either side when between them", () => {
    expect(describePosition(62)).toBe("62, between Neutral and Agree");
    expect(describePosition(1)).toBe("1, between Strongly Disagree and Disagree");
  });
});
