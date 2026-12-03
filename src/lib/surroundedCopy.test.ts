import { describe, expect, it } from "vite-plus/test";
import type { SurroundedView } from "../room/surrounded";
import { surroundedLine } from "./surroundedCopy";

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
      "Ada is in an Exchange with Linus. It ends when time's up, when either of them yields, or when 2 of the other Challengers vote Ada out.",
    );
  });

  it("says when a single vote is enough", () => {
    const one = { ...seated(), votesNeeded: 1 };
    expect(surroundedLine(stage({ chair: one }), "p3")).toMatch(
      /or when one other Challenger votes Ada out\.$/,
    );
  });

  it("counts the votes so far", () => {
    expect(surroundedLine(stage({ chair: seated(["p3"]) }), "p4")).toMatch(
      /vote Ada out \(1 so far\)\.$/,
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
});
