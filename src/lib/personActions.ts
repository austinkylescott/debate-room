// What a person's menu offers, and how its two risky or typed actions go, wherever the menu is:
// their Waiting Room row, or their electron on the Stage (the orbit menu, #88).
import { ask } from "./ask";
import type { WaitingRoomPerson } from "../room/room";

/** Make or revoke Co-Host: the Host only, never for the Host. Spectators can't be one: whoever
 * lists them leaves these items out (PersonMenuItems' `canBeCoHosts`). */
export const canCoHost = (person: WaitingRoomPerson, isHost: boolean) => isHost && !person.isHost;

/** Only the Host removes a Co-Host; nobody removes the Host. */
export const canRemove = (person: WaitingRoomPerson, isHost: boolean) =>
  !person.isHost && (!person.isCoHost || isHost);

/** Removing someone can't be undone, so it's asked first. */
export function confirmRemove(nickname: string): Promise<boolean> {
  return ask({
    title: `Remove ${nickname}?`,
    description: "They leave the Room and can't join it again.",
    confirmLabel: "Remove from Room",
  });
}

export const RENAME_MESSAGES = { invalid: "Give them a nickname so people know who they are." };

/** A nickname as the Room stores it. */
export const asStored = (nickname: string) => nickname.trim().replace(/\s+/g, " ");
