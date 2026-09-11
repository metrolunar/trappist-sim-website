/*
 * Shared simulation-clock primitives.
 *
 * One deterministic clock drives both systems and all tabs. Its mutable state
 * (below) lives in the app reducer (src/state/store.ts); the single animation
 * loop that advances it lives in the provider (src/state/AppState.tsx). This
 * module holds the constants and pure helpers that the reducer and the readout
 * share, so the time math is testable in isolation.
 */
import { TRAPPIST_B_PERIOD_DAYS } from '../data/trappist';

/** Discrete playback speeds in simulated days per real second. */
export const SPEEDS_DAYS_PER_SEC: readonly number[] = [0.02, 0.1, 0.5, 2, 8];

/**
 * Fixed step (days) applied by the step-forward / step-back controls. The design
 * mockup stepped ±0.05 d without pausing; per the plan we adopt the same
 * magnitude but PAUSE playback on a step, so stepping is a deliberate,
 * repeatable nudge rather than a perturbation of live playback.
 */
export const STEP_DAYS = 0.05;

/**
 * Maximum real-time delta (seconds) credited to a single animation frame. Frames
 * are normally ~0.016 s; when a background tab is resumed the browser may report
 * a multi-second gap. Clamping guards against a large "catch-up" jump in model
 * time (and keeps stepping/period behaviour deterministic under load).
 */
export const MAX_FRAME_DT_SEC = 0.05;

/** Reference period (days) for the "orbits of b" readout, from the cited data. */
export const PLANET_B_PERIOD_DAYS = TRAPPIST_B_PERIOD_DAYS;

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

/** Clamp a raw frame delta (seconds) to the maximum credited per frame. */
export function clampFrameDt(dtSeconds: number): number {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return 0;
  return Math.min(dtSeconds, MAX_FRAME_DT_SEC);
}

/**
 * Model-time delta (days) for a real-time frame at the given clock settings.
 * dtSeconds is clamped first, then scaled by the selected speed and direction.
 */
export function frameDeltaDays(dtSeconds: number, speedIndex: number, reversed: boolean): number {
  const speed = SPEEDS_DAYS_PER_SEC[speedIndex] ?? 0;
  const dir = reversed ? -1 : 1;
  return clampFrameDt(dtSeconds) * speed * dir;
}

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
