// The green room (GreenRoom.vue): the Waiting Room between Rounds as one atom. The calm
// centre holds what's up next; the Host and the Participants wait on the dashed outer shell
// as electrons, a "+N" standing in for the rest of a crowd; the Spectators sit on a fainter
// ring outside it, with their own "+N". Everyone is placed clockwise from 12 o'clock in the
// Waiting Room's own order, so the drawing and the list below it agree, and your own electron
// is always drawn, never bundled into a "+N". Drawn in a 320-unit box centred on 0,0, at
// 1 unit per CSS px at full size.

export const GREEN_ROOM = {
  /** The drawing's width and height, in units. */
  view: 320,
  /** The dashed outer shell, which holds the Host and the Participants. */
  shell: 112,
  /** The fainter ring outside it, which holds the Spectators. */
  spectatorRing: 144,
  personRadius: 15,
  spectatorRadius: 12,
  /** The most electrons on the shell, a "+N" included. */
  maxOnShell: 14,
  /** The most electrons on the Spectators' ring, a "+N" included. */
  maxSpectators: 16,
  /** The calm centre: a square this wide, clear of every electron on the shell. */
  calm: 130,
} as const;

export interface Placed {
  x: number;
  y: number;
  r: number;
}

/** Someone drawn, by their place in the list given; or a "+N" for the rest. */
export type GreenRoomElectron =
  | (Placed & { kind: "person"; index: number })
  | (Placed & { kind: "more"; count: number });

export interface GreenRoomLayout {
  people: GreenRoomElectron[];
  spectators: GreenRoomElectron[];
}

/**
 * Which of `count` people a ring draws when at most `max` electrons fit: everyone, or the
 * first `max - 1` (always including `keep`, your own place) and a "+N" for the rest.
 */
function drawn(count: number, max: number, keep: number): { indices: number[]; more: number } {
  const all = Array.from({ length: count }, (_, i) => i);
  if (count <= max) return { indices: all, more: 0 };
  const shown = all.slice(0, max - 1);
  if (keep >= max - 1) shown[shown.length - 1] = keep;
  return { indices: shown, more: count - shown.length };
}

function ring(
  count: number,
  {
    radius,
    max,
    r,
    keep,
    start,
  }: { radius: number; max: number; r: number; keep: number; start: number },
): GreenRoomElectron[] {
  const { indices, more } = drawn(count, max, keep);
  const kinds: (
    | { kind: "person"; index: number; r: number }
    | { kind: "more"; count: number; r: number }
  )[] = [
    ...indices.map((index) => ({ kind: "person" as const, index, r })),
    ...(more ? [{ kind: "more" as const, count: more, r }] : []),
  ];
  const step = 360 / Math.max(kinds.length, 1);
  return kinds.map((electron, i) => {
    const a = ((start + i * step) * Math.PI) / 180;
    return { ...electron, x: radius * Math.cos(a), y: radius * Math.sin(a) } as GreenRoomElectron;
  });
}

/**
 * Where everyone goes, for `people` (the Host and Participants) and `spectators` in the
 * Waiting Room's order. `you` is your place in whichever list holds you (-1 for neither).
 */
export function greenRoom(
  people: number,
  spectators: number,
  you: { list: "people" | "spectators"; index: number } | null = null,
): GreenRoomLayout {
  const { shell, spectatorRing, personRadius, spectatorRadius, maxOnShell, maxSpectators } =
    GREEN_ROOM;
  const onShell = ring(people, {
    radius: shell,
    max: maxOnShell,
    r: personRadius,
    keep: you?.list === "people" ? you.index : -1,
    start: -90,
  });
  return {
    people: onShell,
    // The first Spectator sits half a step past the first person, between the first two,
    // so the rings read as two rings rather than people stacked one behind another.
    spectators: ring(spectators, {
      radius: spectatorRing,
      max: maxSpectators,
      r: spectatorRadius,
      keep: you?.list === "spectators" ? you.index : -1,
      start: -90 + 180 / Math.max(onShell.length, 1),
    }),
  };
}
