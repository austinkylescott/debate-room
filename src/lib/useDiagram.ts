// What every diagram (the Spectrum orbit, Middle Ground's atoms, the Surrounded atom) shares:
// it measures itself as it renders and hands its text sizes to CSS (design/diagramText.ts),
// so initials, labels and numbers never render below 12px however small it's drawn; it
// provides the text unit to the AtomElectrons inside it, whose marks scale with their text;
// and it knows which electron is the viewer's, for the you star.
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useTemplateRef,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import { diagramTextVars, textUnit } from "../design/diagramText";

const DIAGRAM_UNIT: InjectionKey<ComputedRef<number>> = Symbol("diagram text unit");

export function useDiagram(viewWidth: number, youId: () => string | null | undefined) {
  // The element the drawing fills: give it ref="diagram".
  const root = useTemplateRef<Element>("diagram");
  const width = ref(0);
  let observer: ResizeObserver | null = null;

  onMounted(() => {
    const target = root.value;
    if (!target) return;
    width.value = target.getBoundingClientRect().width;
    if (typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(([entry]) => {
      if (entry) width.value = entry.contentRect.width;
    });
    observer.observe(target);
  });
  onBeforeUnmount(() => observer?.disconnect());

  const unit = computed(() => textUnit(viewWidth, width.value));
  provide(DIAGRAM_UNIT, unit);

  return {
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
