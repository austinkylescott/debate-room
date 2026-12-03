import { describe, expect, it } from "vite-plus/test";
import { JOIN_ATOM, joinAtom } from "./joinAtom";

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe("the Join atom", () => {
  it("puts the Host on the Room's orbit even before anyone has joined", () => {
    const atom = joinAtom(0);
    expect(atom.electrons).toHaveLength(1);
    expect(atom.electrons[0].kind).toBe("host");
    expect(distance(atom.electrons[0], { x: 0, y: 0 })).toBeCloseTo(JOIN_ATOM.orbit);
  });

  it("draws one electron per Participant who has joined, after the Host", () => {
    const atom = joinAtom(4);
    expect(atom.electrons.map((e) => e.kind)).toEqual([
      "host",
      "participant",
      "participant",
      "participant",
      "participant",
    ]);
  });

  it("leaves the place on the outer shell where you'd arrive (upper right, as on the poster)", () => {
    const { you } = joinAtom(3);
    expect(distance(you, { x: 0, y: 0 })).toBeCloseTo(JOIN_ATOM.shell);
    expect(you.x).toBeGreaterThan(0);
    expect(you.y).toBeLessThan(0);
  });

  it("keeps every electron clear of every other, and of your place", () => {
    for (const joined of [0, 1, 2, 7, 15, 50]) {
      const { electrons, you } = joinAtom(joined);
      for (const [i, a] of electrons.entries()) {
        expect(distance(a, you)).toBeGreaterThan(a.r + JOIN_ATOM.youRadius + 4);
        for (const b of electrons.slice(i + 1)) {
          expect(distance(a, b)).toBeGreaterThan(a.r + b.r + 4);
        }
      }
    }
  });

  it("stands one '+N' electron in for the rest of a crowd", () => {
    const atom = joinAtom(50);
    expect(atom.electrons.length).toBeLessThanOrEqual(JOIN_ATOM.maxElectrons);
    const more = atom.electrons.at(-1);
    expect(more?.kind).toBe("more");
    const drawnParticipants = atom.electrons.filter((e) => e.kind === "participant").length;
    expect(drawnParticipants + (more?.kind === "more" ? more.count : 0)).toBe(50);
  });

  it("draws everyone when they fit, with no '+N'", () => {
    const joined = JOIN_ATOM.maxElectrons - 1;
    const atom = joinAtom(joined);
    expect(atom.electrons.some((e) => e.kind === "more")).toBe(false);
    expect(atom.electrons).toHaveLength(joined + 1);
  });
});
