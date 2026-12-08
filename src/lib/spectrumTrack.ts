// The Spectrum track as the Stage draws it. Pure helpers for SpectrumStage.vue.
import { SPECTRUM_NOTCHES } from "../room/spectrum";

const NOTCH_VALUES: number[] = SPECTRUM_NOTCHES.map((notch) => notch.value);

/** The next notch past `value` in `direction`: where Page Up (1) and Page Down (-1) jump to. */
export function nextNotch(value: number, direction: 1 | -1): number {
  const next =
    direction === 1
      ? NOTCH_VALUES.find((v) => v > value)
      : NOTCH_VALUES.filter((v) => v < value).at(-1);
  return next ?? value;
}

/** What a screen reader announces for a position: the notch on it, or the notches either side. */
export function describePosition(value: number): string {
  const on = SPECTRUM_NOTCHES.find((notch) => notch.value === value);
  if (on) return on.label;
  const below = SPECTRUM_NOTCHES.filter((notch) => notch.value < value).at(-1)!;
  const above = SPECTRUM_NOTCHES.find((notch) => notch.value > value)!;
  return `${value}, between ${below.label} and ${above.label}`;
}
