import { vi } from "vite-plus/test";

/** A window 1024px wide or more, as far as the page's media queries can tell. Undo with `vi.unstubAllGlobals()`. */
export const onALaptop = () =>
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("min-width: 1024px"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
