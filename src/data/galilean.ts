/*
 * Jupiter's Galilean moons — JPL data snapshot.
 *
 * Physical radii: JPL Solar System Dynamics, "Planetary Satellite Physical
 * Parameters", https://ssd.jpl.nasa.gov/sats/phys_par/
 * Orbital elements (semi-major axis, period): JPL SSD, "Planetary Satellite
 * Mean Orbital Parameters", https://ssd.jpl.nasa.gov/sats/elem/
 *
 * Kept deliberately separate from the TRAPPIST-1 / Agol et al. 2021 module; the
 * two datasets are never merged. Kilometre diameters are derived in
 * src/data/derive.ts. Recorded corrections vs. the reviewed mockup, which uses
 * derivation from these JPL mean radii instead of the mockup's rounded values:
 *   Ganymede ⌀ 5,262 km (JPL 2,631.2 km radius; mockup showed 5,268),
 *   Callisto ⌀ 4,821 km (JPL 2,410.3 km radius; mockup showed 4,820),
 *   Io       ⌀ 3,643 km (JPL 1,821.6 km radius; mockup showed 3,642).
 */
import type { Moon, CentralBody, DataProvenance } from './types';

export const GALILEAN_PROVENANCE: DataProvenance = {
  source: 'JPL Solar System Dynamics — satellite physical & orbital parameters',
  url: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
  version: 'phys_par (mean radii) + elem (mean orbital elements)',
  reviewedOn: '2026-09-11',
  note: 'Orbital elements: https://ssd.jpl.nasa.gov/sats/elem/. Diameters derived from mean radii.',
};

/** Jupiter as the central body; radius is the JPL volumetric mean radius (km). */
export const JUPITER: CentralBody = {
  name: 'Jupiter',
  radiusKm: 69_911, // ⌀ 139,822 km
};

/**
 * `phaseRad`: explicit, illustrative initial orbital phase (radians) at model
 * time T+0 — chosen for a legible opening frame, not a real-date ephemeris.
 */
function makeMoon(
  id: string,
  semiMajorAxisKm: number,
  periodDays: number,
  radiusKm: number,
  phaseRad: number,
): Moon {
  return { id, name: id, periodDays, semiMajorAxisKm, radiusKm, phaseRad };
}

/** The four Galilean moons, inner to outer. */
export const GALILEAN_MOONS: readonly Moon[] = [
  makeMoon('Io', 421_800, 1.769138, 1821.6, 4.0),
  makeMoon('Europa', 671_100, 3.551181, 1560.8, 0.8),
  makeMoon('Ganymede', 1_070_400, 7.154553, 2631.2, 2.9),
  makeMoon('Callisto', 1_882_700, 16.689018, 2410.3, 5.5),
];
