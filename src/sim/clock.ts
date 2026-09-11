/*
 * Shared simulation-clock boundary.
 *
 * The single deterministic clock that drives both systems and all tabs is
 * implemented in Milestone B (integration with pause/play, reverse, stepping,
 * and the five speeds, guarding against duplicate loops and background-resume
 * jumps). This file fixes the shape the drawing and control layers depend on.
 */

/** Discrete playback speeds in simulated days per real second. */
export const SPEEDS_DAYS_PER_SEC: readonly number[] = [0.02, 0.1, 0.5, 2, 8];

/** Reference period (days) used for the "orbits of b" readout. */
export const PLANET_B_PERIOD_DAYS = 1.510826;

export interface ClockState {
  /** Elapsed model time in days since T+0 (may be negative under reverse). */
  readonly simDays: number;
  readonly playing: boolean;
  readonly reversed: boolean;
  /** Index into SPEEDS_DAYS_PER_SEC. */
  readonly speedIndex: number;
}

export const INITIAL_CLOCK: ClockState = {
  simDays: 0,
  playing: false,
  reversed: false,
  speedIndex: 2,
};

/** Format the elapsed-time readout, e.g. "T + 124.52 d" or "T − 3.00 d". */
export function formatElapsed(simDays: number): string {
  const sign = simDays < 0 ? '−' : '+';
  return `T ${sign} ${Math.abs(simDays).toFixed(2)} d`;
}

/** Format the "N orbits of b" subtitle. */
export function formatOrbitsOfB(simDays: number): string {
  const orbits = Math.abs(simDays) / PLANET_B_PERIOD_DAYS;
  return `${orbits.toFixed(1)} orbits of b`;
}
