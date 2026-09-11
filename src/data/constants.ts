/*
 * Declared physical constants for the bundled data snapshot.
 *
 * Every kilometre diameter, surface gravity, and orbital radius in the app is
 * derived from the cited per-body inputs (Agol et al. 2021; JPL) and these
 * constants — never hand-entered. Full precision is retained here and through
 * the derivation helpers; rounding happens only at display. See
 * src/data/trappist.ts and src/data/galilean.ts for provenance.
 */

/** Astronomical unit, IAU 2012 exact definition (km). */
export const AU_KM = 149_597_870.7;

/** Earth volumetric mean radius (km), IAU / NASA fact sheet. */
export const EARTH_RADIUS_KM = 6371.0;

/** Earth mean diameter (km), derived. */
export const EARTH_DIAMETER_KM = 2 * EARTH_RADIUS_KM;

/** IAU 2015 nominal solar radius (km). */
export const SOLAR_RADIUS_KM = 695_700;
