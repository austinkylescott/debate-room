// What every diagram (the Spectrum orbit, Middle Ground's atoms, the Surrounded atom) shares:
// it measures itself as it renders and hands its text sizes to CSS (design/diagramText.ts),
// so initials, labels and numbers never render below 12px however small it's drawn; it
// provides the text unit to the AtomElectrons inside it, whose marks scale with their text;
// and it knows which electron is the viewer's, for the you star.
import {
  computed,
  inject,
  provide,
  useTemplateRef,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import { diagramTextVars, textUnit } from "../design/diagramText";
import { useMeasured } from "./useMeasured";

/** A drawing coordinate as a percentage of `of`, to lay HTML over the drawing. */
export const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;

const DIAGRAM_UNIT: InjectionKey<ComputedRef<number>> = Symbol("diagram text unit");

export function useDiagram(viewWidth: number, youId: () => string | null | undefined) {
  // The element the drawing fills: give it ref="diagram".
  const root = useTemplateRef<Element>("diagram");
  const { width } = useMeasured(root);

  const unit = computed(() => textUnit(viewWidth, width.value));
  provide(DIAGRAM_UNIT, unit);

  return {
    /** CSS px one drawing unit renders at; its width at 390 until measured. */
    scale: computed(() => (width.value > 0 ? width.value / viewWidth : 1 / unit.value)),
    /** Drawing units per CSS px of text: scale a mark that holds text by this. */
    unit,
    /** Custom properties for the diagram's root: --dr-text-unit and --dr-text-<kind>. */
    vars: computed(() => diagramTextVars(viewWidth, width.value)),
    isYou: (personId: string) => personId === youId(),
  };
}

/** The text unit of the diagram this component is drawn in; 1 outside one. */
export function useDiagramUnit(): ComputedRef<number> {
  return inject(
    DIAGRAM_UNIT,
    computed(() => 1),
  );
}
