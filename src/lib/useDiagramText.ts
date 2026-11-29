// Measures a diagram as it renders and hands its text sizes to CSS (design/diagramText.ts),
// so its initials, labels and numbers never render below 12px however small it's drawn.
import { computed, onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { diagramTextVars, textUnit } from "../design/diagramText";

export function useDiagramText(el: Ref<Element | null>, viewWidth: number) {
  const width = ref(0);
  let observer: ResizeObserver | null = null;

  onMounted(() => {
    const target = el.value;
    if (!target) return;
    width.value = target.getBoundingClientRect().width;
    if (typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(([entry]) => {
      if (entry) width.value = entry.contentRect.width;
    });
    observer.observe(target);
  });
  onBeforeUnmount(() => observer?.disconnect());

  return {
    /** Drawing units per CSS px of text: scale a mark that holds text by this. */
    unit: computed(() => textUnit(viewWidth, width.value)),
    /** Custom properties for the diagram's root: --dr-text-unit and --dr-text-<kind>. */
    vars: computed(() => diagramTextVars(viewWidth, width.value)),
  };
}
