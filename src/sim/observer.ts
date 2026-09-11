/*
 * Observer geometry on a tidally-locked planet, and the appearance of every
 * other body in that observer's sky. This is the scientific core of Milestone C.
 *
 * ── Coordinate frame (system) ────────────────────────────────────────────────
 * Right-handed, star at the origin, all orbits circular and coplanar in z = 0.
 * +x, +y span the orbital plane (matching sim/orbit.ts, which returns the same
 * angle); +z is the orbital north pole (out of the plane). Units are kilometres
 * throughout; angles are radians until a formatter rounds them for display.
 *
 * ── Assumptions (educational model, disclosed in the UI) ─────────────────────
 * • Circular, coplanar orbits (shared with Milestones A/B).
 * • Synchronous (tidal-lock) rotation: each planet keeps one face to the star,
 *   so its substellar point is fixed in the body frame.
 * • Zero obliquity: the spin axis is the orbital north (+z). The planet's
 *   equator therefore lies in the orbital plane.
 * These are modelling choices, NOT a real-date ephemeris.
 *
 * ── Surface coordinates ──────────────────────────────────────────────────────
 * A spot is (latitude φ, longitude λ). Latitude is measured from the equator
 * (+90° = north pole). Longitude is measured from the substellar meridian,
 * positive toward local east (the prograde-facing side); λ = 0 is the substellar
 * meridian, |λ| = 90° is the terminator, |λ| = 180° the antistellar meridian.
 * Crucially, latitude is NOT the star's altitude — altitude is derived from the
 * local-up direction and the actual star position (see altAz / starView).
 */
import type { OrbitingBody } from '../data/types';
import {
  type Vec3,
  vec3,
  add,
  sub,
  scale,
  dot,
  cross,
  length,
  normalize,
  safeAsin,
  safeAcos,
  clamp,
} from './vec3';
import { orbitAngle } from './orbit';

/** Orbital north pole of the system (zero-obliquity spin axis of every planet). */
export const NORTH: Vec3 = vec3(0, 0, 1);

/** Threshold (|cos| to a reference axis) past which a tangent basis is degenerate. */
const POLE_EPS = 1e-9;

/** 3D position of an orbiting body at model time `simDays`, in the z = 0 plane. */
export function bodyPosition(
  orbitKm: number,
  body: Pick<OrbitingBody, 'periodDays' | 'phaseRad'>,
  simDays: number,
): Vec3 {
  const a = orbitAngle(body.periodDays, body.phaseRad, simDays);
  return vec3(orbitKm * Math.cos(a), orbitKm * Math.sin(a), 0);
}

/**
 * The substellar unit direction for a planet at `planetCenter`: from the planet
 * toward the star (the origin). Defined for any planet not at the origin.
 */
export function substellarDir(planetCenter: Vec3): Vec3 {
  return normalize(scale(planetCenter, -1));
}

/**
 * Local-east reference at the substellar point: NORTH × substellar, normalised.
 * Lies in the orbital plane, perpendicular to the substellar direction, and
 * points in the planet's prograde-facing sense. Well defined because the
 * substellar direction is in-plane and hence never parallel to NORTH.
 */
export function eastRef(subDir: Vec3): Vec3 {
  return normalize(cross(NORTH, subDir));
}

/** The outward surface normal ("local up") at latitude φ, longitude λ (radians). */
export function localUp(subDir: Vec3, east0: Vec3, latRad: number, lonRad: number): Vec3 {
  const cosLat = Math.cos(latRad);
  return add(
    add(scale(subDir, cosLat * Math.cos(lonRad)), scale(east0, cosLat * Math.sin(lonRad))),
    scale(NORTH, Math.sin(latRad)),
  );
}

/** A right-handed local horizon frame at the observer: (east, north, up). */
export interface HorizonFrame {
  /** Observer position (planet centre + radius · up), in km. */
  readonly position: Vec3;
  /** Outward surface normal (zenith direction). */
  readonly up: Vec3;
  /** Local geographic north, tangent to the surface. */
  readonly north: Vec3;
  /** Local east, tangent to the surface; east × north = up. */
  readonly east: Vec3;
}

export interface ObserverInput {
  /** Centre of the planet the observer stands on (km). */
  readonly planetCenter: Vec3;
  /** Physical radius of that planet (km) — the observer stands on the surface. */
  readonly planetRadiusKm: number;
  readonly latRad: number;
  readonly lonRad: number;
}

/**
 * Build the observer's position and local horizon frame. Handles the polar
 * singularity: at |latitude| → 90° the "up" vector is (anti)parallel to NORTH
 * and the usual north-from-NORTH projection collapses, so a stable tangent
 * basis is derived from the substellar reference instead.
 */
export function observerFrame(input: ObserverInput): HorizonFrame {
  const { planetCenter, planetRadiusKm, latRad, lonRad } = input;
  const subDir = substellarDir(planetCenter);
  const east0 = eastRef(subDir);
  const up = normalize(localUp(subDir, east0, latRad, lonRad));
  const position = add(planetCenter, scale(up, planetRadiusKm));

  // Local north = the component of orbital NORTH tangent to the surface.
  const northUnproj = sub(NORTH, scale(up, dot(NORTH, up)));
  let north: Vec3;
  if (length(northUnproj) < POLE_EPS) {
    // At a pole "up" ∥ NORTH; geographic north is undefined. Pick a stable
    // tangent (toward the substellar meridian) so the frame stays orthonormal.
    const alt = sub(subDir, scale(up, dot(subDir, up)));
    north = length(alt) < POLE_EPS ? east0 : normalize(alt);
  } else {
    north = normalize(northUnproj);
  }
  const east = normalize(cross(north, up)); // east × north = up (right-handed)
  return { position, up, north, east };
}

/** Altitude and azimuth of a direction in an observer's horizon frame. */
export interface AltAz {
  /** Altitude above the horizon (radians): +π/2 zenith, 0 horizon, −π/2 nadir. */
  readonly altRad: number;
  /** Azimuth (radians) measured from local north toward local east, in [0, 2π). */
  readonly azRad: number;
}

/** Altitude/azimuth of a unit (or any) direction `dir` seen in `frame`. */
export function altAz(frame: HorizonFrame, dir: Vec3): AltAz {
  const d = normalize(dir);
  const altRad = safeAsin(dot(d, frame.up));
  let azRad = Math.atan2(dot(d, frame.east), dot(d, frame.north));
  if (azRad < 0) azRad += 2 * Math.PI;
  return { altRad, azRad };
}

/** Angular radius (radians) of a sphere of radius `radiusKm` at `distanceKm`. */
export function angularRadius(radiusKm: number, distanceKm: number): number {
  if (distanceKm <= 0) return Math.PI / 2;
  // True angular *radius*; the diameter is 2·this. asin (not atan) is the exact
  // half-angle subtended by a sphere. Clamped so a body at/inside the surface
  // does not overflow asin.
  return safeAsin(clamp(radiusKm / distanceKm, 0, 1));
}

/** How a target body appears in the observer's sky. */
export interface SkyTarget {
  /** Direction from observer to the target centre (unit). */
  readonly dir: Vec3;
  readonly altAz: AltAz;
  /** Distance from observer to target centre (km). */
  readonly distanceKm: number;
  /** Angular radius of the disk (radians); angular *diameter* is twice this. */
  readonly angRadiusRad: number;
  /** Illuminated fraction seen by the observer, 0 (new) … 1 (full). */
  readonly illumFraction: number;
  /** Phase angle star–target–observer (radians), 0 … π. */
  readonly phaseAngleRad: number;
  /**
   * True if any part of the disk is above the horizon
   * (altitude + angular radius > 0), accounting for the finite disk size.
   */
  readonly anyAboveHorizon: boolean;
  /** True if the whole disk clears the horizon (altitude − angular radius > 0). */
  readonly fullyAboveHorizon: boolean;
}

/**
 * Appearance of a target sphere (planet) of radius `targetRadiusKm` centred at
 * `targetCenter`, seen by `frame`, lit by the star at the origin. The phase is
 * the star–target–observer geometry; the illuminated fraction is (1 + cos α)/2.
 */
export function targetView(
  frame: HorizonFrame,
  targetCenter: Vec3,
  targetRadiusKm: number,
): SkyTarget {
  const toTarget = sub(targetCenter, frame.position);
  const distanceKm = length(toTarget);
  const dir = normalize(toTarget);
  const aa = altAz(frame, dir);
  const angRadiusRad = angularRadius(targetRadiusKm, distanceKm);

  // Phase angle at the target: between "target → star" and "target → observer".
  const toStar = normalize(scale(targetCenter, -1)); // star at origin
  const toObs = normalize(sub(frame.position, targetCenter));
  const phaseAngleRad = safeAcos(dot(toStar, toObs));
  const illumFraction = (1 + Math.cos(phaseAngleRad)) / 2;

  return {
    dir,
    altAz: aa,
    distanceKm,
    angRadiusRad,
    illumFraction,
    phaseAngleRad,
    anyAboveHorizon: aa.altRad + angRadiusRad > 0,
    fullyAboveHorizon: aa.altRad - angRadiusRad > 0,
  };
}

/** How the star itself appears (self-luminous: always "fully lit"). */
export interface StarView {
  readonly dir: Vec3;
  readonly altAz: AltAz;
  readonly distanceKm: number;
  readonly angRadiusRad: number;
  readonly anyAboveHorizon: boolean;
  readonly fullyAboveHorizon: boolean;
}

/** Appearance of the star (at the origin, radius `starRadiusKm`) for `frame`. */
export function starView(frame: HorizonFrame, starRadiusKm: number): StarView {
  const toStar = scale(frame.position, -1); // origin − position
  const distanceKm = length(toStar);
  const dir = normalize(toStar);
  const aa = altAz(frame, dir);
  const angRadiusRad = angularRadius(starRadiusKm, distanceKm);
  return {
    dir,
    altAz: aa,
    distanceKm,
    angRadiusRad,
    anyAboveHorizon: aa.altRad + angRadiusRad > 0,
    fullyAboveHorizon: aa.altRad - angRadiusRad > 0,
  };
}

/**
 * Dihedral angle (radians) between the orbital plane and the local horizon at
 * latitude φ. Equals π/2 − |φ| because the horizon normal is "up" and the
 * orbital-plane normal is NORTH, with up · NORTH = sin φ. Independent of
 * longitude. Surfaced as the "orbital plane tilts N° to the horizon" fact.
 */
export function orbitalPlaneTiltRad(latRad: number): number {
  return Math.PI / 2 - Math.abs(latRad);
}

export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;
