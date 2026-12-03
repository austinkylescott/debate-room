// Each Floor ring is drawn once (DESIGN.md, the Spark Rule). The Room page keeps one
// registry; whatever draws people with their Floor marks reports the people it draws, and
// every other place a person appears drops the ring for exactly those people. The Floor
// itself leads: its nucleus rings the speaker, so the Stage's diagrams and seats draw the
// speaker without one (`useDiagramMarks`) and ring only the holders the nucleus doesn't
// show; a holder no diagram or seat draws (a Host who isn't Playing, or anyone between
// Rounds) is ringed on the Floor's strip, beside the speaker. Rows and lists (and anything else below a diagram) drop the ring for everyone a
// nucleus, diagram or seat already rings (`useRowMarks`). A holder no drawing shows (bundled
// into a "+N" electron, say) keeps the ring where they're listed. The name still says "has
// the Floor" wherever the ring is dropped.
import {
  computed,
  inject,
  onUnmounted,
  provide,
  reactive,
  watchEffect,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import { floorMarks, ringOnce, type FloorMarks } from "./electron";
import type { FloorView } from "../room/floor";

interface Drawer {
  ids: ReadonlySet<string>;
  /** The Floor's nucleus: drawn before the diagrams, which leave its people unringed. */
  lead: boolean;
}

interface FloorRings {
  drawers: Map<symbol, Drawer>;
  /** Everyone some nucleus, diagram or seat rings. */
  drawn: ComputedRef<ReadonlySet<string>>;
  /** Everyone the Floor's nucleus rings. */
  led: ComputedRef<ReadonlySet<string>>;
}

const KEY: InjectionKey<FloorRings> = Symbol("floor-rings");
const NONE: ReadonlySet<string> = new Set();

const union = (drawers: Iterable<Drawer>): ReadonlySet<string> =>
  new Set([...drawers].flatMap((drawer) => [...drawer.ids]));

/** On the page that holds the Stage and the Floor: one registry for both. */
export function provideFloorRings(): void {
  const drawers = reactive(new Map<symbol, Drawer>());
  const drawn = computed(() => union(drawers.values()));
  const led = computed(() => union([...drawers.values()].filter((drawer) => drawer.lead)));
  provide(KEY, { drawers, drawn, led });
}

/**
 * A diagram or seat reports the people it draws with their Floor ring; the Floor's nucleus
 * reports its speaker with `lead`. `key` names the drawer, so it can ask what the others ring
 * (`useRingsDrawnElsewhere`) without counting itself.
 */
export function useDrawsRings(
  ids: () => Iterable<string>,
  { lead = false, key = Symbol("drawer") }: { lead?: boolean; key?: symbol } = {},
): void {
  const rings = inject(KEY, null);
  if (!rings) return;
  watchEffect(() => rings.drawers.set(key, { ids: new Set(ids()), lead }));
  onUnmounted(() => rings.drawers.delete(key));
}

/**
 * Everyone a diagram or seat rings, leaving out the nucleus and the drawer named `self`: the
 * Floor's strip rings its further holders only where nothing else on the page does.
 */
export function useRingsDrawnElsewhere(self: symbol): ComputedRef<ReadonlySet<string>> {
  const rings = inject(KEY, null);
  return computed(() =>
    rings
      ? union(
          [...rings.drawers.entries()]
            .filter(([key, drawer]) => key !== self && !drawer.lead)
            .map(([, drawer]) => drawer),
        )
      : NONE,
  );
}

/** Everyone some nucleus, diagram or seat already rings. */
export function useRingsDrawn(): ComputedRef<ReadonlySet<string>> {
  const rings = inject(KEY, null);
  return computed(() => rings?.drawn.value ?? NONE);
}

/**
 * Floor marks for a Stage's diagrams and seats, and the rows under them: no ring for the
 * speaker the Floor's nucleus already rings, and no raised-hand diamonds, since the queue
 * shows once, on the Floor's outer orbit right under the Prompt.
 */
export function useDiagramMarks(
  floor: () => FloorView | null | undefined,
): ComputedRef<(personId: string) => FloorMarks> {
  const rings = inject(KEY, null);
  return computed(() => {
    const marks = ringOnce(floorMarks(floor() ?? null), rings?.led.value ?? NONE);
    return (personId) => ({ ...marks(personId), hand: null });
  });
}

/** Floor marks for a row: no ring for anyone a nucleus, diagram or seat already rings. */
export function useRowMarks(
  marks: () => (personId: string) => FloorMarks,
): ComputedRef<(personId: string) => FloorMarks> {
  const drawn = useRingsDrawn();
  return computed(() => ringOnce(marks(), drawn.value));
}
