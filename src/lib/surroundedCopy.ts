// What the Surrounded Stage says under its atom, in the Host's voice (GLOSSARY: Center,
// Challenger, Chair, Exchange). One line says who the Center and the Chair are, what an
// Exchange is and how it ends, so a first-timer can learn the Format from the Stage; another
// says how the last Exchange ended, until the next one starts.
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
  const soFar = chair.votes.length ? ` (${chair.votes.length} so far)` : "";
  const voteOut = (whom: string) =>
    chair.votesNeeded === 1
      ? `1 other Challenger votes ${whom} out${soFar}`
      : `${chair.votesNeeded} other Challengers vote ${whom} out${soFar}`;
  if (chair.challenger.personId === personId) {
    return `You're in an Exchange with ${center.nickname}. It ends when time's up, either of you yields, or ${voteOut("you")}.`;
  }
  const challenger = chair.challenger.nickname;
  if (youCenter) {
    return `${challenger} is in an Exchange with you. It ends when time's up, either of you yields, or ${voteOut("them")}.`;
  }
  return `${challenger} is in an Exchange with ${center.nickname}. It ends when time's up, either yields, or ${voteOut("them")}.`;
}

/**
 * How the last Exchange ended, said while the Chair stands open after it: null once someone
 * else takes the Chair, or before any Exchange has ended.
 */
export function endedLine(surrounded: SurroundedView, personId: string): string | null {
  const last = surrounded.exchanges.at(-1);
  if (!last || surrounded.chair) return null;
  const you = last.challengerId === personId;
  const name = you ? "You" : last.nickname;
  const their = you ? "Your" : `${last.nickname}'s`;
  const ended = {
    vote: you ? "You were voted out." : `${name} was voted out.`,
    timer: `${their} time ran out.`,
    yield:
      last.yieldedBy === "center"
        ? `The Center yielded to ${you ? "you" : name}.`
        : `${name} yielded the Chair.`,
    host: `The Host ended ${you ? "your" : their} Exchange.`,
    left: `${their} Exchange ended when someone left the Room.`,
  }[last.endedBy];
  // Whoever just had the Chair sits out the next Exchange; you're told so in your own part.
  const sitsOut = !you && surrounded.cooldown?.personId === last.challengerId;
  return sitsOut ? `${ended} ${last.nickname} sits out the next Exchange.` : ended;
}
