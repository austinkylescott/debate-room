import { describe, expect, it } from "vite-plus/test";
import { actionsName, menuFace, stageTargets, TARGET_SIZE, type TargetSeat } from "./stageTargets";

const person = (id: string) => ({ personId: id, nickname: id.toUpperCase() });
const seat = (id: string, x: number, y: number, more: Partial<TargetSeat> = {}): TargetSeat => ({
  group: "g",
  x,
  y,
  radius: 14,
  people: [person(id)],
  ...more,
});

describe("the Stage's tap targets", () => {
  it("makes up the difference round a small electron, in rendered px", () => {
    // Half a drawing unit per px: a 28-unit electron renders 56px, so it needs no padding.
    const [big] = stageTargets([seat("a", 100, 100)], 2);
    expect([big!.width, big!.height]).toEqual([28, 28]);
    // Drawn smaller, the same electron gets a 44px target.
    const [small] = stageTargets([seat("a", 100, 100)], 0.8);
    expect(small!.width * 0.8).toBeCloseTo(TARGET_SIZE);
    expect(small!.height * 0.8).toBeCloseTo(TARGET_SIZE);
    expect([small!.x, small!.y]).toEqual([100, 100]);
  });

  it("keeps electrons whose targets don't collide apart", () => {
    const targets = stageTargets([seat("a", 100, 100), seat("b", 100 + TARGET_SIZE, 100)], 1);
    expect(targets.map((t) => t.people.map((p) => p.personId))).toEqual([["a"], ["b"]]);
  });

  it("makes one target of a crowd, chained neighbour to neighbour, listing everyone", () => {
    const targets = stageTargets(
      [seat("a", 100, 100), seat("b", 130, 100), seat("c", 160, 100), seat("d", 300, 100)],
      1,
    );
    expect(targets.map((t) => t.people.map((p) => p.personId))).toEqual([["a", "b", "c"], ["d"]]);
    // The crowd's one target covers each member's own.
    const [crowd] = targets;
    expect(crowd!.x - crowd!.width / 2).toBeCloseTo(100 - TARGET_SIZE / 2);
    expect(crowd!.x + crowd!.width / 2).toBeCloseTo(160 + TARGET_SIZE / 2);
    expect(crowd!.height).toBeCloseTo(TARGET_SIZE);
  });

  it("never gathers people from two orbits into one crowd", () => {
    const targets = stageTargets([seat("a", 100, 100), seat("b", 110, 100, { group: "other" })], 1);
    expect(targets).toHaveLength(2);
  });

  it("lists everyone behind a +N electron", () => {
    const rest = { people: [person("x"), person("y")] };
    const targets = stageTargets([seat("a", 100, 100), seat("+2", 125, 100, rest)], 1);
    expect(targets).toHaveLength(1);
    expect(targets[0]!.people.map((p) => p.personId)).toEqual(["a", "x", "y"]);
  });

  it("carries a floor-only seat's limit", () => {
    const [target] = stageTargets([seat("a", 1, 1, { floorOnly: true })], 1);
    expect(target!.floorOnly).toBe(true);
  });

  it("names a target by who it opens", () => {
    expect(actionsName([person("ada")])).toBe("ADA, actions");
    expect(actionsName([person("ada"), person("linus")])).toBe("ADA and LINUS, actions");
    expect(actionsName([person("a"), person("b"), person("c")])).toBe("A, B and C, actions");
  });
});

describe("which side of a target its menu opens on", () => {
  const MIDDLE = 200;
  const at = (x: number, y: number, hub: { x: number; y: number }, scale = 1) =>
    stageTargets([seat("a", x, y, { hub })], scale)[0]!;
  const always = () => true;

  it("goes away from what a lone electron goes round", () => {
    expect(menuFace(at(50, 100, { x: 90, y: 100 }), MIDDLE, always)).toBe("left");
    expect(menuFace(at(130, 100, { x: 90, y: 100 }), MIDDLE, always)).toBe("right");
    expect(menuFace(at(95, 140, { x: 90, y: 100 }), MIDDLE, always)).toBe("bottom");
  });

  it("goes toward the middle with nothing to go away from", () => {
    expect(menuFace(at(90, 100, { x: 90, y: 100 }), MIDDLE, always)).toBe("right");
    expect(menuFace(at(300, 100, { x: 300, y: 100 }), MIDDLE, always)).toBe("left");
  });

  it("falls back to below, then toward the middle, when there's no room", () => {
    const edge = at(20, 100, { x: 60, y: 100 });
    expect(menuFace(edge, MIDDLE, (face) => face !== "left")).toBe("bottom");
    expect(menuFace(edge, MIDDLE, (face) => face === "right")).toBe("right");
    expect(menuFace(edge, MIDDLE, () => false)).toBe("right");
  });

  it("opens a crowd's list beside the cluster, away from the middle", () => {
    const crowd = (x: number) => stageTargets([seat("a", x, 100), seat("b", x + 10, 100)], 1)[0]!;
    expect(menuFace(crowd(60), MIDDLE, always)).toBe("left");
    expect(menuFace(crowd(300), MIDDLE, always)).toBe("right");
  });
});
