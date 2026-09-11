/*
 * TRAPPIST-1 data snapshot — Agol et al. 2021.
 *
 * Source: Agol, Dorn, Grimm, et al. (2021), "Refining the Transit-Timing and
 * Photometric Analysis of TRAPPIST-1", Planetary Science Journal 2:1.
 * https://arxiv.org/html/2010.01074v2
 *
 * Adopted inputs: orbital periods, semi-major axes (AU), planet radii (Earth
 * radii), and dynamical masses (Earth masses) are the paper's posterior values.
 * The star radius (0.1192 R_sun) and effective temperature (~2,566 K) are the
 * adopted stellar parameters. Kilometre diameters, surface gravity, and orbital
 * radii in km are DERIVED (see src/data/derive.ts), not tabulated here.
 *
 * This module is kept separate from the Galilean-moon data (galilean.ts) and the
 * two are never merged. Values are stored at full precision; display code rounds.
 */
import { SOLAR_RADIUS_KM, EARTH_RADIUS_KM } from './constants';
import type { Planet, Star, DataProvenance } from './types';

export const TRAPPIST_PROVENANCE: DataProvenance = {
  source: 'Agol, Dorn, Grimm et al. 2021 (PSJ 2:1)',
  url: 'https://arxiv.org/html/2010.01074v2',
  version: 'Posterior periods, semi-major axes, radii, and dynamical masses',
  reviewedOn: '2026-09-11',
  note: 'Stellar radius 0.1192 R_sun and T_eff ~2,566 K adopted from the same analysis.',
};

/** The host star. radiusKm is derived from the cited radius in solar radii. */
export const TRAPPIST_STAR: Star = {
  name: 'TRAPPIST-1',
  radiusSolar: 0.1192,
  radiusKm: 0.1192 * SOLAR_RADIUS_KM, // ≈ 82,927 km (⌀ ≈ 165,855 km)
  effectiveTempK: 2566,
};

/**
 * `phaseRad`: explicit, illustrative initial orbital phase (radians) at model
 * time T+0 — chosen to spread the worlds for a legible opening frame, NOT a
 * real-date ephemeris and carrying no observational meaning.
 */
function makePlanet(
  id: string,
  semiMajorAxisAu: number,
  periodDays: number,
  radiusEarth: number,
  massEarth: number,
  phaseRad: number,
  resonanceWithNext: string | null,
): Planet {
  return {
    id,
    name: `TRAPPIST-1 ${id}`,
    periodDays,
    semiMajorAxisAu,
    radiusEarth,
    massEarth,
    radiusKm: radiusEarth * EARTH_RADIUS_KM,
    phaseRad,
    resonanceWithNext,
  };
}

/**
 * The seven planets, inner to outer. The resonanceWithNext ratios describe the
 * near-commensurability of consecutive-pair orbital periods — a seven-planet
 * resonant chain (not a claim about any single superlative).
 */
export const TRAPPIST_PLANETS: readonly Planet[] = [
  makePlanet('b', 0.01154, 1.510826, 1.116, 1.374, 0.6, '8:5'),
  makePlanet('c', 0.0158, 2.421937, 1.097, 1.308, 2.5, '5:3'),
  makePlanet('d', 0.02227, 4.049219, 0.788, 0.388, 5.2, '3:2'),
  makePlanet('e', 0.02925, 6.101013, 0.92, 0.692, 1.3, '3:2'),
  makePlanet('f', 0.03849, 9.20754, 1.045, 1.039, 3.7, '4:3'),
  makePlanet('g', 0.04683, 12.352446, 1.129, 1.321, 5.9, '3:2'),
  makePlanet('h', 0.06189, 18.772866, 0.755, 0.326, 2.0, null),
];

const PLANET_B = TRAPPIST_PLANETS.find((p) => p.id === 'b');
if (!PLANET_B) throw new Error('TRAPPIST-1 b is required for the clock reference');

/** Planet b's period — the reference for the "orbits of b" clock readout. */
export const TRAPPIST_B_PERIOD_DAYS = PLANET_B.periodDays;
