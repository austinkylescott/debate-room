import { describe, expect, it } from "vite-plus/test";
import { GREEN_ROOM, greenRoom, type GreenRoomElectron } from "./greenRoom";

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const people = (electrons: GreenRoomElectron[]) =>
  electrons.flatMap((e) => (e.kind === "person" ? [e.index] : []));
const more = (electrons: GreenRoomElectron[]) =>
  electrons.find((e) => e.kind === "more")?.count ?? 0;

describe("the green room", () => {
  it("puts the Host and Participants on the dashed outer shell, in the Waiting Room's order", () => {
    const room = greenRoom(4, 0);
    expect(people(room.people)).toEqual([0, 1, 2, 3]);
    for (const e of room.people) expect(distance(e, { x: 0, y: 0 })).toBeCloseTo(GREEN_ROOM.shell);
    // The first (the Host) at 12 o'clock.
    expect(room.people[0].x).toBeCloseTo(0);
    expect(room.people[0].y).toBeLessThan(0);
  });

  it("puts the Spectators on their own ring, outside the shell", () => {
    const room = greenRoom(3, 2);
    expect(people(room.spectators)).toEqual([0, 1]);
    for (const e of room.spectators) {
      expect(distance(e, { x: 0, y: 0 })).toBeCloseTo(GREEN_ROOM.spectatorRing);
    }
  });

  it("sets the first Spectator between the first two people, not behind one", () => {
    const room = greenRoom(4, 1);
    const angle = (e: { x: number; y: number }) => (Math.atan2(e.y, e.x) * 180) / Math.PI;
    expect(angle(room.spectators[0])).toBeCloseTo(angle(room.people[0]) + 45);
  });

  it("draws nobody when nobody's there", () => {
    expect(greenRoom(0, 0)).toEqual({ people: [], spectators: [] });
  });

  it("caps a crowd with one '+N' electron, and the counts add up to everyone", () => {
    const room = greenRoom(50, 25);
    expect(room.people).toHaveLength(GREEN_ROOM.maxOnShell);
    expect(room.spectators).toHaveLength(GREEN_ROOM.maxSpectators);
    expect(people(room.people).length + more(room.people)).toBe(50);
    expect(people(room.spectators).length + more(room.spectators)).toBe(25);
    expect(room.people.at(-1)?.kind).toBe("more");
  });

  it("always draws your own electron, even deep in a crowd", () => {
    expect(people(greenRoom(50, 0, { list: "people", index: 40 }).people)).toContain(40);
    expect(people(greenRoom(3, 30, { list: "spectators", index: 29 }).spectators)).toContain(29);
    expect(people(greenRoom(50, 0, { list: "spectators", index: 0 }).people)).not.toContain(40);
  });

  it("keeps every electron clear of every other, inside the drawing", () => {
    for (const [p, s] of [
      [1, 0],
      [2, 1],
      [7, 3],
      [14, 16],
      [15, 17],
      [50, 25],
    ]) {
      const { people, spectators } = greenRoom(p, s);
      const all = [...people, ...spectators];
      for (const [i, a] of all.entries()) {
        expect(distance(a, { x: 0, y: 0 }) + a.r).toBeLessThanOrEqual(GREEN_ROOM.view / 2);
        for (const b of all.slice(i + 1)) expect(distance(a, b)).toBeGreaterThan(a.r + b.r + 4);
      }
    }
  });

  it("keeps the calm centre clear of the shell's electrons", () => {
    const corner = Math.SQRT2 * (GREEN_ROOM.calm / 2);
    for (const e of greenRoom(14, 0).people) {
      expect(distance(e, { x: 0, y: 0 }) - e.r).toBeGreaterThan(corner);
    }
  });
});
