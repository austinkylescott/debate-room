// A menu item that opens something which takes focus (a rename field, a confirm dialog)
// waits until the menu has closed and handed focus back to its trigger, so the new thing
// takes focus after it rather than having it taken away. Pass `settled` to the menu's
// @open-change-complete.
export function afterMenuCloses() {
  let pending: (() => void) | null = null;
  return {
    later(run: () => void) {
      pending = run;
    },
    settled(open: boolean) {
      if (open) return;
      const run = pending;
      pending = null;
      run?.();
    },
  };
}
