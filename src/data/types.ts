/*
 * Physical-data types for the bundled, cited data snapshot.
 *
 * The concrete sourced dataset (Agol et al. 2021 for TRAPPIST-1; JPL for the
 * Galilean moons), with provenance and version metadata, lands in Milestone B.
 * This file defines the shared shapes so the data, simulation, and drawing
 * layers stay decoupled from the start.
 */

/** A body on a circular, coplanar orbit around a central body. */
export interface OrbitingBody {
  /** Stable short id, e.g. "e" or "Io". */
  readonly id: string;
  /** Display name, e.g. "TRAPPIST-1 e". */
  readonly name: string;
  /** Orbital period in days (drives the deterministic clock). */
  readonly periodDays: number;
  /** Physical radius in kilometres (rounded only for display). */
  readonly radiusKm: number;
  /**
   * Initial orbital phase in radians at model time T+0. An explicit assumption
   * of this educational model — not a real-date ephemeris.
   */
  readonly phaseRad: number;
}

/** A TRAPPIST-1 planet: orbit given in AU. */
export interface Planet extends OrbitingBody {
  readonly semiMajorAxisAu: number;
  readonly massEarth: number;
  readonly radiusEarth: number;
  readonly surfaceGravityG: number;
  /** Near-resonance ratio with the next planet out, e.g. "8:5", or null for h. */
  readonly resonanceWithNext: string | null;
}

/** A Galilean moon: orbit given in km around Jupiter. */
export interface Moon extends OrbitingBody {
  readonly semiMajorAxisKm: number;
}

/** Provenance for a data snapshot, surfaced in the UI and release notes. */
export interface DataProvenance {
  readonly source: string;
  readonly url: string;
  readonly version: string;
  readonly reviewedOn: string;
}
