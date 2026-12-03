// The Timer's dial draws the time left on an ink keyline, so its mustard arc holds on the
// teal kidney and on cream paper (#100): the keyline comes first, under the arc, the same length.
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vite-plus/test";
import Timer from "./Timer.vue";

async function dial(): Promise<string> {
  return renderToString(
    createSSRApp({
      render: () =>
        h(Timer, { endsAt: Date.now() + 60_000, totalSeconds: 120, label: "Your speaking time" }),
    }),
  );
}

describe("the Timer dial", () => {
  it("draws the speaking time's arc over an ink keyline of the same length", async () => {
    const html = await dial();
    const keyline = html.match(/<circle class="dr-timer__keyline"[^>]*>/)?.[0];
    const arc = html.match(/<circle class="dr-timer__arc"[^>]*>/)?.[0];
    expect(keyline).toBeDefined();
    expect(arc).toBeDefined();
    expect(html.indexOf(keyline!)).toBeLessThan(html.indexOf(arc!));
    const dash = (circle: string) => circle.match(/stroke-dasharray:([^;"]*)/)?.[1];
    expect(dash(keyline!)).toBe(dash(arc!));
  });
});
