import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

const FACES: [family: string, file: string, weight: string][] = [
  ["Righteous", "righteous-latin-400-normal.woff2", "400"],
  ["Jost", "jost-latin-400-normal.woff2", "400"],
  ["Jost", "jost-latin-500-normal.woff2", "500"],
  ["Jost", "jost-latin-600-normal.woff2", "600"],
  ["Jost", "jost-latin-700-normal.woff2", "700"],
];

/** Holds the render until the app's fonts have loaded, so no frame shows a fallback face. */
export function useBrandFonts() {
  const [handle] = useState(() => delayRender("Loading Righteous and Jost"));
  useEffect(() => {
    Promise.all(
      FACES.map(async ([family, file, weight]) => {
        const face = new FontFace(family, `url(${staticFile(`fonts/${file}`)})`, { weight });
        document.fonts.add(await face.load());
      }),
    ).then(() => continueRender(handle));
  }, [handle]);
}
