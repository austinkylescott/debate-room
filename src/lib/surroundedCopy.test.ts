import { describe, expect, it } from "vite-plus/test";
import type { SurroundedView } from "../room/surrounded";
import { endedLine, surroundedLine } from "./surroundedCopy";

const ref = (personId: string, nickname: string) => ({ personId, nickname });

const stage = (over: Partial<SurroundedView> = {}): SurroundedView => ({
  step: "exchanges",
  center: ref("p1", "Linus"),
  exchangeSeconds: 90,
  challengers: [ref("p2", "Ada"), ref("p3", "Grace"), ref("p4", "Dev")],
  chair: null,
  cooldown: null,
  exchanges: [],
  summary: null,
  ...over,
});

const seated = (votes: string[] = []) => ({
  challenger: ref("p2", "Ada"),
  startedAt: 0,
  endsAt: 90_000,
  votes: votes.map((id) => ref(id, id)),
  votesNeeded: 2,
});

describe("the line under the Surrounded atom", () => {
  it("says what the Center, the Chair and an Exchange are before anyone steps up", () => {
    const line = surroundedLine(stage({ center: null }), "p2");
    expect(line).toContain("The Center defends the Prompt");
    expect(line).toContain("take the Chair");
    expect(line).toContain("an Exchange each");
  });

  it("invites a Challenger to the open Chair, with how long an Exchange lasts", () => {
    expect(surroundedLine(stage(), "p2")).toBe(
      "Linus is the Center, defending the Prompt. The Chair is open: any Challenger can take it for a 1:30 Exchange.",
    );
  });

  it("tells the Center they're the Center", () => {
    expect(surroundedLine(stage(), "p1")).toMatch(/^You're the Center: defend the Prompt\./);
  });

  it("says how an Exchange ends and how many votes end it", () => {
    expect(surroundedLine(stage({ chair: seated() }), "p3")).toBe(
      "Ada is in an Exchange with Linus. It ends when time's up, either yields, or 2 other Challengers vote them out.",
    );
  });

  it("says when a single vote is enough", () => {
    const one = { ...seated(), votesNeeded: 1 };
    expect(surroundedLine(stage({ chair: one }), "p3")).toMatch(
      /or 1 other Challenger votes them out\.$/,
    );
  });

  it("counts the votes so far", () => {
    expect(surroundedLine(stage({ chair: seated(["p3"]) }), "p4")).toMatch(
      /vote them out \(1 so far\)\.$/,
    );
  });

  it("speaks to the Challenger in the Chair and to the Center as you", () => {
    expect(surroundedLine(stage({ chair: seated() }), "p2")).toMatch(
      /^You're in an Exchange with Linus\..*vote you out/,
    );
    expect(surroundedLine(stage({ chair: seated() }), "p1")).toMatch(
      /^Ada is in an Exchange with you\..*either of you yields/,
    );
  });

  it("names each of the Center and the Challenger once, however long their names", () => {
    const long = stage({
      center: ref("p1", "Bartholomew Fitzwick"),
      chair: { ...seated(), challenger: ref("p2", "Maximilianaxolotlton"), votesNeeded: 7 },
    });
    const line = surroundedLine(long, "p3");
    expect(line.split("Maximilianaxolotlton")).toHaveLength(2);
    expect(line.split("Bartholomew Fitzwick")).toHaveLength(2);
  });
});

describe("the line saying how the last Exchange ended", () => {
  const ended = (endedBy: "vote" | "timer" | "host" | "left", over: Partial<SurroundedView> = {}) =>
    stage({ exchanges: [{ challengerId: "p2", endedBy, nickname: "Ada" }], ...over });

  it("says nothing before any Exchange has ended, or once the Chair is taken again", () => {
    expect(endedLine(stage(), "p3")).toBeNull();
    expect(
      endedLine(ended("vote", { chair: { ...seated(), challenger: ref("p3", "Grace") } }), "p4"),
    ).toBeNull();
  });

  it("says who was voted out, or whose time ran out", () => {
    expect(endedLine(ended("vote"), "p3")).toBe("Ada was voted out.");
    expect(endedLine(ended("timer"), "p3")).toBe("Ada's time ran out.");
    expect(endedLine(ended("vote"), "p2")).toBe("You were voted out.");
  });

  it("says who yielded", () => {
    const yielded = (yieldedBy: "center" | "challenger") =>
      stage({ exchanges: [{ challengerId: "p2", endedBy: "yield", yieldedBy, nickname: "Ada" }] });
    expect(endedLine(yielded("challenger"), "p3")).toBe("Ada yielded the Chair.");
    expect(endedLine(yielded("center"), "p3")).toBe("The Center yielded to Ada.");
  });

  it("says the Challenger who just had the Chair sits out the next Exchange", () => {
    expect(endedLine(ended("timer", { cooldown: ref("p2", "Ada") }), "p3")).toBe(
      "Ada's time ran out. Ada sits out the next Exchange.",
    );
  });
});
