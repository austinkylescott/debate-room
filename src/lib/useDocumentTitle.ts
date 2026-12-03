// The browser tab follows the page's state ("Room not found · Debate Room"), so a tab left
// in the background, and a screen reader arriving on it, says where it is. A page with
// nothing to add says plain "Debate Room", and leaving the page puts that back.
import { onBeforeUnmount, watchEffect } from "vue";

export const APP_TITLE = "Debate Room";

export function useDocumentTitle(state: () => string | null) {
  watchEffect(() => {
    const part = state();
    document.title = part ? `${part} · ${APP_TITLE}` : APP_TITLE;
  });
  onBeforeUnmount(() => {
    document.title = APP_TITLE;
  });
}
