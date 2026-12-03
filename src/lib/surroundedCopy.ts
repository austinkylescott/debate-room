// The one line under the Surrounded atom, in the Host's voice: who the Center and the Chair
// are, what an Exchange is, and how it ends, votes included (GLOSSARY: Center, Challenger,
// Chair, Exchange). It changes with the Stage, so a first-timer can learn the Format from it.
import type { SurroundedView } from "../room/surrounded";
import { clockDigits } from "./timer";

/** What the line says to `personId`, who may be the Center or in the Chair. */
export function surroundedLine(surrounded: SurroundedView, personId: string): string {
  const { center, chair } = surrounded;
  const exchange = `${clockDigits(surrounded.exchangeSeconds)} Exchange`;
  if (!center) {
    return "The Center defends the Prompt, and Challengers take the Chair one at a time to argue back, an Exchange each.";
  }
  const youCenter = center.personId === personId;
  if (!chair) {
    return youCenter
      ? `You're the Center: defend the Prompt. The Chair is open for any Challenger to take, for a ${exchange} with you.`
      : `${center.nickname} is the Center, defending the Prompt. The Chair is open: any Challenger can take it for a ${exchange}.`;
  }
  const challenger = chair.challenger.nickname;
  const youChair = chair.challenger.personId === personId;
  const soFar = chair.votes.length ? ` (${chair.votes.length} so far)` : "";
  const voteOut = (who: string) =>
    chair.votesNeeded === 1
      ? `one other Challenger votes ${who} out${soFar}`
      : `${chair.votesNeeded} of the other Challengers vote ${who} out${soFar}`;
  if (youChair) {
    return `You're in an Exchange with ${center.nickname}. It ends when time's up, when either of you yields, or when ${voteOut("you")}.`;
  }
  if (youCenter) {
    return `${challenger} is in an Exchange with you. It ends when time's up, when either of you yields, or when ${voteOut(challenger)}.`;
  }
  return `${challenger} is in an Exchange with ${center.nickname}. It ends when time's up, when either of them yields, or when ${voteOut(challenger)}.`;
}
