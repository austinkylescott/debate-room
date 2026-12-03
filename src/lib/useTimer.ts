// What every countdown shares (the Timer's dial and surfboard, the Floor's ring): the seconds
// left on a server-timed deadline, how much of it is left, its accessible name, and the words a
// polite live region says at 30s, 10s and 0. The server owns the deadline; this only reads it.
import { computed, nextTick, ref, watch } from "vue";
import { useCountdown } from "./serverClock";
import { clockDigits, timeRemaining, timerAnnouncement } from "./timer";

export interface Countdown {
  /** The server's deadline, in server time. */
  endsAt: number;
  /** The countdown's full length in seconds, for how much of it is left. */
  totalSeconds: number;
  /** What is being timed, to start the accessible name: "Exchange time". */
  label: string;
  /** The server says time is up, whatever this device's clock reads. */
  timeUp?: boolean;
}

/** A countdown, or none (`null`): then it's stopped, silent and reads as done. */
export function useTimer(countdown: () => Countdown | null) {
  const tick = useCountdown(() => {
    const current = countdown();
    return current !== null && !current.timeUp;
  });
  const secondsLeft = computed(() => {
    const current = countdown();
    return current === null || current.timeUp ? 0 : tick(current.endsAt);
  });
  const done = computed(() => secondsLeft.value === 0);
  /** The last 10 seconds. Not an error, so never red. */
  const low = computed(() => !done.value && secondsLeft.value <= 10);
  const fraction = computed(() => {
    const total = countdown()?.totalSeconds ?? 0;
    return total > 0 ? Math.min(1, secondsLeft.value / total) : 0;
  });
  const name = computed(() => `${countdown()?.label ?? ""}: ${timeRemaining(secondsLeft.value)}`);
  const digits = computed(() => (done.value ? "Time" : clockDigits(secondsLeft.value)));

  // Spoken only at 30s, 10s and 0, through a polite live region; the timer itself stays
  // silent (role="timer" is aria-live off), so it never reads every second. Only the same
  // countdown speaks: a new deadline, or none, isn't a countdown reaching zero.
  const announcement = ref("");
  watch(
    () => [countdown()?.endsAt ?? null, secondsLeft.value] as const,
    async ([deadline, current], [previousDeadline, previous]) => {
      if (deadline === null || deadline !== previousDeadline) return;
      const said = timerAnnouncement(previous, current);
      if (!said) return;
      // Cleared first, so the same words are announced again on a later countdown.
      announcement.value = "";
      await nextTick();
      announcement.value = `${countdown()?.label ?? ""}: ${said}`;
    },
  );

  return { secondsLeft, done, low, fraction, name, digits, announcement };
}
