// The atom on Join (JoinAtom.vue): the Room is the nucleus, with the welcome in its calm
// centre; the Host and every Participant who has joined are electrons on the Room's orbit;
// and the dashed outer shell (people waiting) holds your place, upper right, where the
// Preview's poster kept its one live electron, so the hand-off from the poster reads as
// that electron becoming you. Counts only: the Participants' electrons are anonymous, so
// the door learns how many are in and nothing more (the Host's name is public there).
// Drawn in a 320-unit box centred on 0,0, at 1 unit per CSS px at full size.

export const JOIN_ATOM = {
  /** The drawing's width and height, in units. */
  view: 320,
  /** The dashed outer shell, which holds your place. */
  shell: 136,
  /** The Room's orbit, which the people inside sit on. */
  orbit: 104,
  /** Your place on the shell, in degrees clockwise from 3 o'clock: upper right. */
  youAngle: -45,
  youRadius: 16,
  /** No electron on the orbit sits within this many degrees of your place. */
  youClearance: 24,
  /** The Host's electron and the "+N" carry text, so they're bigger than a Participant's. */
  labelledRadius: 15,
  participantRadius: 11,
  /** The most electrons drawn on the orbit, a "+N" included. */
  maxElectrons: 16,
} as const;

interface Placed {
  x: number;
  y: number;
  r: number;
}

export type JoinElectron =
  | (Placed & { kind: "host" })
  | (Placed & { kind: "participant"; index: number })
  | (Placed & { kind: "more"; count: number });

/** An electron before it's placed: what it is, and its size. */
type Unplaced = JoinElectron extends infer E
  ? E extends Placed
    ? Omit<E, "x" | "y">
    : never
  : never;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function at(radius: number, degrees: number) {
  const a = toRadians(degrees);
  return { x: radius * Math.cos(a), y: radius * Math.sin(a) };
}

/** Where everyone goes when `joined` Participants are in the Room. */
export function joinAtom(joined: number): { electrons: JoinElectron[]; you: Placed } {
  const {
    orbit,
    shell,
    youAngle,
    youRadius,
    youClearance,
    labelledRadius,
    participantRadius,
    maxElectrons,
  } = JOIN_ATOM;
  const fits = joined + 1 <= maxElectrons;
  const drawn = fits ? joined : maxElectrons - 2;
  const kinds: Unplaced[] = [
    { kind: "host", r: labelledRadius },
    ...Array.from({ length: drawn }, (_, index) => ({
      kind: "participant" as const,
      index,
      r: participantRadius,
    })),
    ...(fits ? [] : [{ kind: "more" as const, count: joined - drawn, r: labelledRadius }]),
  ];
  // Spread evenly round the orbit, clockwise from just past your place, leaving it clear.
  const start = youAngle + youClearance;
  const span = 360 - 2 * youClearance;
  const electrons = kinds.map(
    (electron, i) =>
      ({ ...electron, ...at(orbit, start + (span * (i + 0.5)) / kinds.length) }) as JoinElectron,
  );
  return { electrons, you: { ...at(shell, youAngle), r: youRadius } };
}
