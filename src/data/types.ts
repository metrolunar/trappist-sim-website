/*
 * Physical-data types for the bundled, cited data snapshot.
 *
 * TRAPPIST-1 inputs come from Agol et al. 2021; the Galilean-moon inputs come
 * from separately cited JPL data. The two are kept in independent modules
 * (trappist.ts, galilean.ts) and are never merged. Stored fields are the cited
 * inputs; kilometre diameters, surface gravity, and orbital radii in km are
 * derived in src/data/derive.ts so precision is retained until display.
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
   * Initial orbital phase in radians at model time T+0. An explicit, illustrative
   * assumption of this educational model — not a real-date ephemeris.
   */
  readonly phaseRad: number;
}

/** A TRAPPIST-1 planet: orbit given in AU, mass/radius in Earth units. */
export interface Planet extends OrbitingBody {
  readonly semiMajorAxisAu: number;
  /** Mass in Earth masses (Agol et al. 2021 dynamical value). */
  readonly massEarth: number;
  /** Radius in Earth radii (Agol et al. 2021). */
  readonly radiusEarth: number;
  /** Near-resonance ratio with the next planet out, e.g. "8:5", or null for h. */
  readonly resonanceWithNext: string | null;
}

/** A Galilean moon: orbit given in km around Jupiter. */
export interface Moon extends OrbitingBody {
  readonly semiMajorAxisKm: number;
}

/** A central body (star or planet) at the centre of a system. */
export interface CentralBody {
  readonly name: string;
  /** Physical radius in kilometres. */
  readonly radiusKm: number;
}

/** The TRAPPIST-1 star, with the few measured scalars the app cites. */
export interface Star extends CentralBody {
  /** Radius in solar radii (the cited input; radiusKm is derived from it). */
  readonly radiusSolar: number;
  /** Effective temperature in kelvin (illustrative artwork, not a visual colour). */
  readonly effectiveTempK: number;
}

/** Provenance for a data snapshot, surfaced in the UI and release notes. */
export interface DataProvenance {
  readonly source: string;
  readonly url: string;
  readonly version: string;
  readonly reviewedOn: string;
  /** Optional clarifying note (e.g. which table, or a recorded correction). */
  readonly note?: string;
}
