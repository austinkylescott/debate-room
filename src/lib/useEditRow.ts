// A row whose button swaps for a one-field form (renaming someone, editing a Prompt).
// Opening focuses the field; closing focuses the row's trigger again, found under `root`
// by `trigger(id)`, since the button the person pressed was unmounted with the row.
import { nextTick, type Ref, ref, useTemplateRef } from "vue";

/** `field` is the template ref name on the row's field (inside a v-for, so an array of one). */
export function useEditRow(
  root: Ref<HTMLElement | null>,
  trigger: (id: string) => string,
  field: string,
) {
  const editingId = ref<string | null>(null);
  const draft = ref("");
  const fields = useTemplateRef<{ focus(): void }[]>(field);

  async function open(id: string, text: string) {
    editingId.value = id;
    draft.value = text;
    await nextTick();
    fields.value?.[0]?.focus();
  }

  async function close() {
    const id = editingId.value;
    editingId.value = null;
    if (id === null) return;
    await nextTick();
    root.value?.querySelector<HTMLElement>(trigger(id))?.focus();
  }

  return { editingId, draft, open, close };
}
