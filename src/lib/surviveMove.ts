// State that has to outlive a card moving between the Room's zones. Crossing 1024px puts some
// cards in the other zone (RoomPage.vue, useMediaQuery), and Vue mounts them anew there, so
// anything they hold themselves is gone: a half-typed nickname, the row it was typed on, the
// open menu, where focus was. The page makes this once and provides it (like `hostPlaying`,
// which the page owns for the same reason); a card made without a page (a unit test, say)
// falls back to its own.
import { inject, type InjectionKey, onBeforeUnmount, onMounted, provide, type Ref, ref } from "vue";

/** Where focus was in a card as it unmounted, as its place among the card's focusable parts. */
export interface FocusKeeper {
  index: number | null;
}

export interface MoveState {
  /** Renaming: the person whose row is open, and what's typed in it. */
  editingId: Ref<string | null>;
  draft: Ref<string>;
  /** The nickname sent and not yet landed, and whether the Room refused it. */
  saving: Ref<string | null>;
  refused: Ref<boolean>;
  /** The person whose ⋯ menu is open. */
  menuFor: Ref<string | null>;
  roster: FocusKeeper;
  upNext: FocusKeeper;
}

export function createMoveState(): MoveState {
  return {
    editingId: ref(null),
    draft: ref(""),
    saving: ref(null),
    refused: ref(false),
    menuFor: ref(null),
    roster: { index: null },
    upNext: { index: null },
  };
}

export const MOVE_STATE: InjectionKey<MoveState> = Symbol("moveState");

/** For the page that owns the zones. */
export function provideMoveState(): MoveState {
  const state = createMoveState();
  provide(MOVE_STATE, state);
  return state;
}

/** For a card that can move: the page's state, or its own when there is no page. */
export function useMoveState(): MoveState {
  return inject(MOVE_STATE, null) ?? createMoveState();
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Puts focus back where it was when this card is mounted anew in the same update that
 * unmounted its twin in the other zone. A card unmounted for any other reason (a Round
 * starting) leaves nothing behind: the keeper is cleared once the update is over.
 */
export function useRestoreFocus(root: Ref<HTMLElement | null>, keeper: FocusKeeper) {
  const focusable = () => [...(root.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
  onBeforeUnmount(() => {
    const at = focusable().indexOf(document.activeElement as HTMLElement);
    keeper.index = at >= 0 ? at : null;
    queueMicrotask(() => (keeper.index = null));
  });
  onMounted(() => {
    const at = keeper.index;
    keeper.index = null;
    if (at !== null) focusable()[at]?.focus();
  });
}
