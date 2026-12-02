// An element's rendered size, measured once it mounts and again whenever it changes (a
// narrower screen, a font loading in). Used by every Stage diagram (useDiagram) and the
// Prompt amoeba. Before mounting, and where ResizeObserver is missing (the server renderer,
// jsdom), the size is `initial`.
import { onBeforeUnmount, onMounted, ref, type Ref, type ShallowRef } from "vue";

export function useMeasured(
  target: Readonly<ShallowRef<Element | null>>,
  initial: { width: number; height: number } = { width: 0, height: 0 },
): { width: Ref<number>; height: Ref<number> } {
  const width = ref(initial.width);
  const height = ref(initial.height);
  let observer: ResizeObserver | null = null;

  onMounted(() => {
    const element = target.value;
    if (!element) return;
    const box = element.getBoundingClientRect();
    width.value = box.width;
    height.value = box.height;
    if (typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      width.value = entry.contentRect.width;
      height.value = entry.contentRect.height;
    });
    observer.observe(element);
  });
  onBeforeUnmount(() => observer?.disconnect());

  return { width, height };
}
