/*
 * Top-Down scale math (pure).
 *
 * The orrery is drawn in a fixed SVG viewBox, so one "unit" is a constant
 * fraction of the rendered image at any pixel size. A scale is therefore a
 * kilometres-per-unit value; because the whole SVG (orbits, markers, and scale
 * bar together) scales uniformly with the container, a scale bar drawn in units
 * stays correct on resize without recomputation.
 *
 *  - "same"  → ONE kilometres-per-unit shared by both systems, so identical
 *              km/pixel across TRAPPIST-1 and Jupiter (the larger system sets it).
 *  - "fit"   → each system independently fills its box, so the two scales differ;
 *              this must be disclosed and each system gets its own scale bar.
 */
import { orbitRadiusKm } from '../data/derive';
import { TRAPPIST_PLANETS } from '../data/trappist';
import { GALILEAN_MOONS } from '../data/galilean';

export type ScaleMode = 'same' | 'fit';

/** Largest orbital radius (km) drawn in each system — the outermost body. */
export const TRAPPIST_OUTER_KM = Math.max(...TRAPPIST_PLANETS.map(orbitRadiusKm));
export const JUPITER_OUTER_KM = Math.max(...GALILEAN_MOONS.map(orbitRadiusKm));

/** Units the outermost orbit is drawn at (leaves margin inside a ~250-unit cell). */
export const MAX_ORBIT_UNITS = 210;

export interface Scales {
  /** Kilometres per viewBox unit for each system. */
  readonly trappistKmPerUnit: number;
  readonly jupiterKmPerUnit: number;
  /** True when both systems share one scale (mode "same"). */
  readonly shared: boolean;
}

/** Kilometres-per-unit for each system under the chosen mode. */
export function computeScales(mode: ScaleMode, maxUnits = MAX_ORBIT_UNITS): Scales {
  const trappistKmPerUnit = TRAPPIST_OUTER_KM / maxUnits;
  if (mode === 'same') {
    // The larger system sets the shared scale; both use it.
    return { trappistKmPerUnit, jupiterKmPerUnit: trappistKmPerUnit, shared: true };
  }
  return { trappistKmPerUnit, jupiterKmPerUnit: JUPITER_OUTER_KM / maxUnits, shared: false };
}

export interface ScaleBar {
  /** Round distance the bar represents (km). */
  readonly km: number;
  /** Bar length in viewBox units at the given scale. */
  readonly units: number;
}

/**
 * A "nice" round scale bar (1/2/5 × 10ⁿ km) whose length is close to targetUnits.
 */
export function niceScaleBar(kmPerUnit: number, targetUnits = 80): ScaleBar {
  const targetKm = targetUnits * kmPerUnit;
  const pow = Math.pow(10, Math.floor(Math.log10(targetKm)));
  const candidates = [1, 2, 5, 10].map((m) => m * pow);
  const km = candidates.reduce((best, c) =>
    Math.abs(Math.log(c / targetKm)) < Math.abs(Math.log(best / targetKm)) ? c : best,
  );
  return { km, units: km / kmPerUnit };
}

/** Human label for a scale-bar distance, e.g. "2 million km" or "500,000 km". */
export function formatScaleKm(km: number): string {
  if (km >= 1_000_000) {
    const millions = km / 1_000_000;
    const text = Number.isInteger(millions) ? String(millions) : millions.toFixed(1);
    return `${text} million km`;
  }
  return `${Math.round(km).toLocaleString('en-US')} km`;
}
