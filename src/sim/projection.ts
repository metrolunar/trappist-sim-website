/*
 * Camera and gnomonic (rectilinear) projection for the sky view.
 *
 * ── FOV declaration ──────────────────────────────────────────────────────────
 * The declared field of view is HORIZONTAL: the sky panel spans DEFAULT_HFOV_DEG
 * (40°) of azimuth across its full pixel width. The vertical extent follows from
 * the panel's aspect ratio (verticalFovRad), so the projection is isotropic — a
 * degree is the same number of pixels horizontally and vertically at the centre,
 * and disks stay circular on resize.
 *
 * ── Projection ───────────────────────────────────────────────────────────────
 * A gnomonic projection: each viewing direction is divided by its component
 * along the boresight, giving tangent-plane coordinates (units of tan θ). Great
 * circles (including the horizon) map to straight lines, and a small disk on the
 * optical axis projects to a circle of radius f · tan(ρ) for angular radius ρ,
 * where f is the focal length in pixels. Directions at or behind the image plane
 * (component along boresight ≤ 0) are not projectable and are reported as such.
 *
 * The camera keeps the horizon level: its up axis is the observer's local "up"
 * with the boresight component removed. Looking within a hair of the zenith or
 * nadir (up ∥ boresight) is degenerate, so a fallback reference axis is used.
 */
import { type Vec3, add, dot, scale, cross, length, normalize } from './vec3';

export const DEFAULT_HFOV_DEG = 40;

/** Below this |cos| between boresight and the up reference, roll is degenerate. */
const ROLL_EPS = 1e-6;

/**
 * Minimum boresight component for a direction to be projectable. A direction on
 * (or a hair off) the image plane has a near-zero denominator; dividing by it
 * yields enormous tangent-plane coordinates. Treating anything below this as
 * "not in front" keeps the horizon and disks finite when the camera looks at (or
 * a fraction of a degree from) the zenith or nadir.
 */
const FRONT_EPS = 1e-6;

/** Orthonormal camera basis. Screen +x follows `right`, screen +y follows `up`. */
export interface Camera {
  /** Boresight: the viewing direction at the centre of the panel (unit). */
  readonly boresight: Vec3;
  /** Screen-right axis (unit), horizontal in the image. */
  readonly right: Vec3;
  /** Screen-up axis (unit); its dot with the world up reference is ≥ 0. */
  readonly up: Vec3;
}

/**
 * Build a camera looking along `boresight`, rolled so `upRef` (the observer's
 * local up) appears upright. Falls back to `fallbackRef` when the boresight is
 * (anti)parallel to `upRef` — i.e. looking near the zenith or nadir.
 */
export function makeCamera(boresight: Vec3, upRef: Vec3, fallbackRef: Vec3): Camera {
  const b = normalize(boresight);
  let ref = upRef;
  if (Math.abs(dot(b, normalize(upRef))) > 1 - ROLL_EPS) ref = fallbackRef;
  // right = b × up-reference (perpendicular to both, horizontal in the image).
  let right = cross(b, ref);
  if (length(right) < ROLL_EPS) {
    // Extremely defensive: pick any axis not parallel to b.
    const seed: Vec3 = Math.abs(b.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    right = cross(b, seed);
  }
  right = normalize(right);
  const up = normalize(cross(right, b)); // up · ref ≥ 0 by construction
  return { boresight: b, right, up };
}

/**
 * Focal length in pixels for a horizontal field of view across `viewWidthPx`.
 * f = (width / 2) / tan(HFOV / 2): a point at the horizontal FOV edge lands at
 * the panel edge.
 */
export function focalLengthPx(viewWidthPx: number, hfovRad: number): number {
  return viewWidthPx / 2 / Math.tan(hfovRad / 2);
}

/** Vertical field of view (radians) implied by the panel aspect ratio. */
export function verticalFovRad(viewWidthPx: number, viewHeightPx: number, hfovRad: number): number {
  const f = focalLengthPx(viewWidthPx, hfovRad);
  return 2 * Math.atan(viewHeightPx / 2 / f);
}

/** A projected screen point, or a flag that the direction is not projectable. */
export interface Projected {
  readonly x: number;
  readonly y: number;
  /** True if the direction is in front of the image plane (projectable). */
  readonly inFront: boolean;
}

export interface Viewport {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly focalPx: number;
}

export function makeViewport(widthPx: number, heightPx: number, hfovRad: number): Viewport {
  return { widthPx, heightPx, focalPx: focalLengthPx(widthPx, hfovRad) };
}

/**
 * Gnomonic projection of a direction to panel pixel coordinates (origin at the
 * top-left, +y down). Directions at, behind, or within FRONT_EPS of the image
 * plane are flagged `inFront: false` and given the centre coordinates as a
 * harmless placeholder (dividing by the near-zero denominator would otherwise
 * blow up).
 */
export function project(dir: Vec3, camera: Camera, viewport: Viewport): Projected {
  const cx = viewport.widthPx / 2;
  const cy = viewport.heightPx / 2;
  const denom = dot(dir, camera.boresight);
  if (denom <= FRONT_EPS) return { x: cx, y: cy, inFront: false };
  const sx = dot(dir, camera.right) / denom;
  const sy = dot(dir, camera.up) / denom;
  return {
    x: cx + sx * viewport.focalPx,
    y: cy - sy * viewport.focalPx, // screen +y is down
    inFront: true,
  };
}

/**
 * On-axis projected radius (px) of a disk of angular radius `angRadiusRad`:
 * f · tan(ρ). Off-axis a disk is very slightly larger and elliptical; at the
 * ≤ ~1° disk sizes and 40° FOV here that departure is sub-pixel, so disks are
 * drawn as circles of this radius positioned at their projected centre.
 */
export function projectedRadiusPx(angRadiusRad: number, viewport: Viewport): number {
  return viewport.focalPx * Math.tan(angRadiusRad);
}

/**
 * Sample the horizon great circle (directions perpendicular to `up`) around a
 * central azimuth, returning projected points for those in front of the camera.
 * Used to draw the horizon line and fill the ground below it. `centerAz` is the
 * boresight azimuth (radians from north toward east); `north`/`east` are the
 * observer's tangent axes.
 */
export function horizonPoints(
  camera: Camera,
  viewport: Viewport,
  north: Vec3,
  east: Vec3,
  centerAz: number,
  spanRad: number,
  samples: number,
): Projected[] {
  const out: Projected[] = [];
  for (let i = 0; i <= samples; i++) {
    const az = centerAz - spanRad / 2 + (spanRad * i) / samples;
    // Direction on the horizon at azimuth `az`: north·cos + east·sin, alt = 0.
    const d = add(scale(north, Math.cos(az)), scale(east, Math.sin(az)));
    out.push(project(d, camera, viewport));
  }
  return out;
}
