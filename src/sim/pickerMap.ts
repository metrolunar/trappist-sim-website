/*
 * Pure mapping between a surface spot (latitude, longitude-from-substellar) and
 * the surface picker's unit-disk coordinates. The picker is an orthographic view
 * of one hemisphere: the day disk is seen from the star (centre = substellar),
 * the night disk from the antistellar direction (centre = antistellar), with
 * north up in both. Distance from the centre is sin(angle from the sub-point),
 * so the rim is the terminator and a concentric ring marks a star-altitude line.
 *
 * Kept separate from React so the coordinate round-trip can be unit-tested — the
 * "robust picker coordinates" the acceptance matrix calls for.
 */
import { clamp, safeAsin } from './vec3';

const HALF_PI = Math.PI / 2;

/** A spot is on the day hemisphere when it is within 90° of the substellar point. */
export function isDaySpot(lonRad: number): boolean {
  return Math.abs(normalizeLon(lonRad)) < HALF_PI;
}

/** Wrap a longitude into (−π, π]. */
export function normalizeLon(lonRad: number): number {
  let l = lonRad;
  while (l > Math.PI) l -= 2 * Math.PI;
  while (l <= -Math.PI) l += 2 * Math.PI;
  return l;
}

/**
 * Reflect a spot across the terminator to the opposite hemisphere at the same
 * latitude (substellar ↔ antistellar). Used by the hemisphere toggle so the
 * chosen latitude is preserved when switching sides.
 */
export function mirrorHemisphere(lonRad: number): number {
  const l = normalizeLon(lonRad);
  return l >= 0 ? Math.PI - l : -Math.PI - l;
}

export interface DiskCoord {
  /** Horizontal position in the unit disk, +1 = right (east on the day disk). */
  readonly u: number;
  /** Vertical position in the unit disk, +1 = up (north). */
  readonly v: number;
  readonly day: boolean;
}

/** Project a spot to its unit-disk position on whichever hemisphere it lies. */
export function spotToDisk(latRad: number, lonRad: number): DiskCoord {
  const day = isDaySpot(lonRad);
  const sign = day ? 1 : -1;
  const cosLat = Math.cos(latRad);
  return {
    u: sign * cosLat * Math.sin(lonRad),
    v: Math.sin(latRad),
    day,
  };
}

/**
 * Invert a unit-disk click to a spot on the given hemisphere. Points outside the
 * unit disk are clamped to the rim (the terminator), so a click anywhere in the
 * picker frame resolves to a valid spot.
 */
export function diskToSpot(u: number, v: number, day: boolean): { latRad: number; lonRad: number } {
  let uu = u;
  let vv = v;
  const r2 = uu * uu + vv * vv;
  if (r2 > 1) {
    const r = Math.sqrt(r2);
    uu /= r;
    vv /= r;
  }
  const sign = day ? 1 : -1;
  const latRad = safeAsin(vv);
  const depth = sign * Math.sqrt(clamp(1 - uu * uu - vv * vv, 0, 1)); // substellar component
  const east = sign * uu; // east component (cosLat·sinLon)
  const lonRad = Math.atan2(east, depth);
  return { latRad, lonRad };
}
