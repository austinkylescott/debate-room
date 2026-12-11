// The saved Recap in words people read: a plain-text file that opens anywhere, telling the
// night as the Recap on screen does (recapCopy.ts). The JSON file stays as the full record.
import { endCard } from "../room/recap-card";
import type { RecapPrompt, RecapSummary } from "../room/recap";
import { FORMAT_NAMES } from "../room/lineup";
import { SPECTRUM_NOTCHES } from "../room/spectrum";
import {
  centerMove,
  duration,
  exchange,
  headline,
  middleSteps,
  moodLine,
  moodOf,
  notchLabel,
  notRevealed,
  promptMoods,
  revealed,
  sideMove,
  spectatorTally,
  spectrumMoves,
  standoutReason,
} from "./recapCopy";

/**
 * The Recap as plain text. `endedOn` is the date the Room ended, already written out
 * ("December 3, 2026"), or null while it's Live.
 */
export function recapText(summary: RecapSummary, endedOn: string | null): string {
  const card = endCard(summary);
  const lines: string[] = [
    "Debate Room · Recap",
    endedOn ? `Ended ${endedOn}` : "So far",
    headline(card.counts),
    "",
  ];

  if (card.standout) {
    lines.push(`The night's standout: “${card.standout.text}”`, standoutReason(card.standout), "");
  }

  if (card.cast.length > 0) {
    const cast = card.cast.map((p) => {
      const notes = [p.isHost ? "Host" : null, p.mood ? moodOf(p.mood).emoji : null].filter(
        Boolean,
      );
      return notes.length ? `${p.nickname} (${notes.join(" ")})` : p.nickname;
    });
    lines.push(`Cast: ${cast.join(", ")}`, "");
  }

  if (summary.floorTime.length > 0) {
    lines.push("Floor time");
    for (const p of summary.floorTime) lines.push(`  ${p.nickname}: ${duration(p.ms)}`);
    lines.push("");
  }

  summary.rounds.forEach((round, r) => {
    lines.push(`Round ${r + 1} · ${FORMAT_NAMES[round.format]}`);
    for (const pick of round.sides) lines.push(`  ${pick.nickname} ${sideMove(pick)}`);
    for (const center of round.centers) lines.push(`  ${center.nickname} ${centerMove(center)}`);
    for (const prompt of round.prompts) lines.push(...promptLines(prompt));
    lines.push("");
  });

  return `${lines.join("\n").trimEnd()}\n`;
}

function promptLines(prompt: RecapPrompt): string[] {
  const lines = [`  Prompt ${prompt.promptNumber}: ${prompt.text}`];
  const say = (line: string) => lines.push(`    ${line}`);

  if (prompt.spectrum) {
    const { revealed: shown, summary } = prompt.spectrum;
    if (!shown) say(notRevealed(prompt));
    else {
      const positions = shown.positions.map((p) => `${p.nickname} (${notchLabel(p.position)})`);
      say(`${revealed(shown.by)}: ${positions.join(", ") || "nobody"}`);
      for (const line of spectrumMoves(prompt)) say(`${line.nickname} ${line.did}`);
    }
    if (summary) {
      const notches = SPECTRUM_NOTCHES.map(
        (notch, i) => `${notch.label} ${summary.before[i]} → ${summary.after[i]}`,
      );
      say(`Locked in → at the end: ${notches.join(", ")}`);
    }
  }

  if (prompt.middleGround) {
    const { revealed: shown, summary } = prompt.middleGround;
    if (!shown) say(notRevealed(prompt));
    else {
      const middle = shown.choices
        .filter((c) => c.steppedIn)
        .map((c) => (c.side ? `${c.nickname} (${c.side})` : c.nickname));
      say(`${revealed(shown.by)}. In the middle: ${middle.join(", ") || "nobody"}`);
      for (const line of middleSteps(prompt)) say(`${line.nickname} ${line.did}`);
    }
    for (const side of summary?.sides ?? [])
      say(`${side.name}: ${side.steppedIn} of ${side.onSide} stepped in`);
  }

  if (prompt.surrounded) {
    const { exchanges } = prompt.surrounded;
    if (exchanges.length === 0) say("Nobody took the Chair.");
    for (const e of exchanges) {
      const votes = e.votes.filter((v) => v.remove).map((v) => v.nickname);
      say(
        `${e.nickname} ${exchange(e)}${votes.length ? ` (votes to remove: ${votes.join(", ")})` : ""}`,
      );
    }
  }

  for (const link of prompt.moods.links) say(`${link.nickname} ${moodLine(link)}`);
  const moods = promptMoods(prompt);
  if (moods.length > 0) say(`Moods: ${tallyText(moods)}`);
  const spectators = spectatorTally(prompt);
  if (spectators.length > 0) say(`Spectators' Moods: ${tallyText(spectators)}`);
  return lines;
}

const tallyText = (moods: ReturnType<typeof promptMoods>) =>
  moods.map((m) => `${moodOf(m.mood).emoji} ${m.count}`).join(" · ");
