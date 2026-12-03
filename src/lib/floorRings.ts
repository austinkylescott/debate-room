// Each Floor ring is drawn once (DESIGN.md, the Spark Rule). The Room page keeps one
// registry; whatever draws people with their Floor marks (a Stage diagram, the Surrounded
// seats) reports the people it draws, and every other place a person appears (rows,
// lists, the Floor's Take back list) drops the ring for exactly those people. A holder no
// diagram draws (bundled into a "+N" electron, say) keeps the ring where they're listed.
// The name still says "has the Floor" wherever the ring is dropped.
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
import { ringOnce, type FloorMarks } from "./electron";

interface FloorRings {
  drawers: Map<symbol, ReadonlySet<string>>;
  drawn: ComputedRef<ReadonlySet<string>>;
}

const KEY: InjectionKey<FloorRings> = Symbol("floor-rings");
const NONE: ReadonlySet<string> = new Set();

/** On the page that holds the Stage and the Floor: one registry for both. */
export function provideFloorRings(): void {
  const drawers = reactive(new Map<symbol, ReadonlySet<string>>());
  const drawn = computed<ReadonlySet<string>>(
    () => new Set([...drawers.values()].flatMap((ids) => [...ids])),
  );
  provide(KEY, { drawers, drawn });
}

/** A diagram or seat reports the people it draws with their Floor ring. */
export function useDrawsRings(ids: () => Iterable<string>): void {
  const rings = inject(KEY, null);
  if (!rings) return;
  const key = Symbol("drawer");
  watchEffect(() => rings.drawers.set(key, new Set(ids())));
  onUnmounted(() => rings.drawers.delete(key));
}

/** Everyone some diagram or seat already rings. */
export function useRingsDrawn(): ComputedRef<ReadonlySet<string>> {
  const rings = inject(KEY, null);
  return computed(() => rings?.drawn.value ?? NONE);
}

/** Floor marks for a row: no ring for anyone a diagram or seat already rings. */
export function useRowMarks(
  marks: () => (personId: string) => FloorMarks,
): ComputedRef<(personId: string) => FloorMarks> {
  const drawn = useRingsDrawn();
  return computed(() => ringOnce(marks(), drawn.value));
}
