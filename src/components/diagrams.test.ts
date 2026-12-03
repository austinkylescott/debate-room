// The diagrams as they really render: every piece of text in the Spectrum orbit, Middle
// Ground's atoms, the Surrounded atom and the Floor's dial takes its size from the drawing's
// --dr-text-* properties (design/diagramText.ts), and at 390 that is 12px or more. Rendered
// with Vue's server renderer, which is also each diagram's first paint before it measures
// itself: so this checks there's no flash of small text on a phone either.
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vite-plus/test";
import { PHONE_DIAGRAM_WIDTH } from "../design/diagramText";
import type { FloorMarks } from "../lib/electron";
import FloorPanel from "./FloorPanel.vue";
import MiddleGroundAtoms from "./MiddleGroundAtoms.vue";
import SpectrumOrbit from "./SpectrumOrbit.vue";
import SurroundedAtom from "./SurroundedAtom.vue";

const sheets = Object.values(
  import.meta.glob<string>("../styles/components/*.css", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).join("\n");

/** Every rule's selector and body, comments dropped. */
const rules = [...sheets.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, selector = "", body = ""]) => ({ selector: selector.trim(), body }),
);

/** The font size a class sets: a --dr-text-* property's name, or a size in px. */
function fontSizeOf(className: string): { kind: string } | { px: number } {
  const own = rules.filter((rule) =>
    rule.selector.split(",").some((part) => part.trim().split(/\s+/).at(-1) === `.${className}`),
  );
  for (const rule of own.reverse()) {
    const kind = rule.body.match(/font(?:-size)?:[^;]*var\(--dr-text-([\w-]+)/)?.[1];
    if (kind) return { kind };
    const px = rule.body.match(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/)?.[1];
    if (px) return { px: Number(px) };
  }
  throw new Error(`No font size for .${className}`);
}

async function render(component: Component, props: Record<string, unknown>): Promise<string> {
  return renderToString(createSSRApp({ render: () => h(component, props) }));
}

/** The diagram root's --dr-text-* sizes, in drawing units. */
function textVars(html: string): Map<string, number> {
  const style = html.match(/style="([^"]*--dr-text-unit[^"]*)"/)?.[1] ?? "";
  return new Map(
    [...style.matchAll(/--dr-text-([\w-]+):\s*([\d.]+)px/g)].map(([, kind = "", size = ""]) => [
      kind,
      Number(size),
    ]),
  );
}

/** Each text element's own (BEM element) class, with its text, inside the drawing. */
function texts(html: string): { className: string; text: string }[] {
  return [...html.matchAll(/<(?:text|tspan)[^>]*class="([^"]*)"[^>]*>([^<]*)/g)]
    .map(([, classes = "", text = ""]) => ({
      className: classes.split(/\s+/).find((c) => c.includes("__")) ?? classes,
      text: text.trim(),
    }))
    .filter((t) => t.text);
}

/** Checks every text element renders at 12px or more on a drawing `view` units wide at 390. */
function expectLegible(html: string, view: number) {
  const vars = textVars(html);
  const found = texts(html);
  expect(found.length).toBeGreaterThan(0);
  for (const { className, text } of found) {
    const size = fontSizeOf(className);
    expect("kind" in size, `.${className} sizes its text with --dr-text-*`).toBe(true);
    if (!("kind" in size)) continue;
    const units = vars.get(size.kind);
    expect(units, `--dr-text-${size.kind}`).toBeDefined();
    const px = (units ?? 0) * (PHONE_DIAGRAM_WIDTH / view);
    expect(px, `${text} (.${className})`).toBeGreaterThanOrEqual(11.995);
  }
}

const hands = new Map([
  ["p2", 1],
  ["p5", 2],
]);
const marks = (personId: string): FloorMarks => ({
  speaking: personId === "p1",
  hand: hands.get(personId) ?? null,
});
const names = ["Ada Lovelace", "Bartholomew Fitzwick", "Grace Hopper", "Kiki", "Linus", "Margaret"];
const moods = { p1: "amused", p3: "thinking" } as const;

describe("diagram text at 390", () => {
  it("renders the Spectrum orbit's initials, labels, counts and hand numbers at 12px or more", async () => {
    const html = await render(SpectrumOrbit, {
      people: names.map((nickname, i) => ({
        personId: `p${i}`,
        nickname,
        position: [0, 20, 50, 50, 80, 100][i],
      })),
      youId: "p2",
      yourPosition: 50,
      moods,
      marks,
      crossedNotch: null,
    });
    expect(html).toContain("dr-glyph--you");
    expectLegible(html, 358);
  });

  it("renders Middle Ground's initials and hand numbers at 12px or more", async () => {
    const html = await render(MiddleGroundAtoms, {
      middle: {
        sides: ["Cat people", "Dog people"],
        step: "revealed",
        choicesVisible: true,
        people: names.map((nickname, i) => ({
          personId: `p${i}`,
          nickname,
          side: i % 2,
          playing: true,
          chosen: true,
          inMiddle: i === 5,
        })),
        yours: null,
        summary: null,
      },
      moods,
      marks,
      peeking: false,
      youId: "p1",
    });
    expect(html).toContain("dr-glyph--you");
    expectLegible(html, 358);
  });

  it("renders the Surrounded atom's initials, hand numbers and votes at 12px or more", async () => {
    const ref = (i: number) => ({ personId: `p${i}`, nickname: names[i] ?? "" });
    const html = await render(SurroundedAtom, {
      surrounded: {
        step: "exchange",
        center: ref(0),
        exchangeSeconds: 60,
        challengers: [1, 2, 3, 4, 5].map(ref),
        chair: {
          challenger: ref(1),
          startedAt: 0,
          endsAt: 1,
          votes: [ref(3), ref(4)],
          votesNeeded: 3,
        },
        cooldown: null,
        exchanges: [],
        summary: null,
      },
      moods,
      marks,
      youId: "p2",
    });
    expect(html).toContain("dr-glyph--you");
    expect(html).toContain("dr-atoms__votes-number");
    expectLegible(html, 358);
  });

  it("draws an empty Chair as an open seat", async () => {
    const html = await render(SurroundedAtom, {
      surrounded: {
        step: "exchange",
        center: { personId: "p0", nickname: "Ada" },
        exchangeSeconds: 60,
        challengers: [],
        chair: null,
        cooldown: null,
        exchanges: [],
        summary: null,
      },
      moods: {},
      marks,
    });
    expect(html).toContain("dr-atoms__seat");
  });

  it("renders the Floor dial's queue at 12px or more, with your place starred", async () => {
    const html = await render(FloorPanel, {
      floor: {
        holders: [],
        timerSeconds: null,
        raisedHands: [
          { personId: "p1", nickname: "Ada Lovelace" },
          { personId: "p2", nickname: "Grace Hopper" },
        ],
      },
      youId: "p2",
      isHost: false,
    });
    expect(html.match(/dr-floor__queued/g)).toHaveLength(2);
    expect(html).toContain("dr-glyph--you");
    for (const kind of ["dr-floor__queued", "dr-floor__initials"]) {
      const size = fontSizeOf(kind);
      expect("px" in size && size.px).toBeGreaterThanOrEqual(12);
    }
  });
});
