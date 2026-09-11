/*
 * Derived quantities and display formatters.
 *
 * All of these compute from the cited inputs at full precision; only the
 * `format*` helpers round, and only for display. Keeping derivation here (rather
 * than baking rounded numbers into the data modules) is what lets the tables and
 * facts stay consistent with the geometry.
 */
import { AU_KM, EARTH_DIAMETER_KM } from './constants';
import type { Planet, Moon } from './types';

/** Physical diameter in km (any body with a physical radius, incl. star/planet). */
export function diameterKm(body: { readonly radiusKm: number }): number {
  return 2 * body.radiusKm;
}

/**
 * Surface gravity in Earth g's, derived from mass and radius in Earth units:
 * g = M / R² (both in Earth units yields a multiple of Earth surface gravity).
 */
export function surfaceGravityG(planet: Planet): number {
  return planet.massEarth / (planet.radiusEarth * planet.radiusEarth);
}

/** Diameter expressed in Earth diameters (explicitly an Earth-relative ratio). */
export function diameterEarths(body: { readonly radiusKm: number }): number {
  return diameterKm(body) / EARTH_DIAMETER_KM;
}

/** Orbital (semi-major-axis) radius in km, shared across both systems. */
export function orbitRadiusKm(body: Planet | Moon): number {
  return 'semiMajorAxisAu' in body ? body.semiMajorAxisAu * AU_KM : body.semiMajorAxisKm;
}

// — display formatters (rounding happens only here) —

/** Whole-kilometre string with thousands separators, e.g. "14,220 km". */
export function formatKm(km: number): string {
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

/** Fixed-decimal number, e.g. formatFixed(1.5108, 2) → "1.51". */
export function formatFixed(value: number, digits: number): string {
  return value.toFixed(digits);
}
