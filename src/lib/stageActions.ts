// What the orbit menu (#88) needs to act on someone from the Stage, handed down from the Room
// page to the Stage's diagrams. It exists only for a Host or Co-Host: for everyone else the
// diagrams get null, and draw no tap targets at all.
import { computed, inject, provide, type ComputedRef, type InjectionKey } from "vue";
import type { Intent, WaitingRoomPerson } from "../room/room";

export interface StageActions {
  /** The Participants and the Host, as the Waiting Room lists them. */
  people: readonly WaitingRoomPerson[];
  /** Who has the Floor. */
  holders: readonly string[];
  /** Co-Host controls are the Host's alone. */
  isHost: boolean;
  /** The Room refused the rename just sent. */
  renameError: string | null;
  send: (intent: Intent) => void;
}

const KEY: InjectionKey<ComputedRef<StageActions | null>> = Symbol("stage-actions");

export function provideStageActions(actions: () => StageActions | null): void {
  provide(KEY, computed(actions));
}

export function useStageActions(): ComputedRef<StageActions | null> {
  return inject(
    KEY,
    computed(() => null),
  );
}
