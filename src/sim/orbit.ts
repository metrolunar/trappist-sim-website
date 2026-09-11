/*
 * Deterministic circular-orbit geometry.
 *
 * The educational model assumes circular, coplanar orbits. A body's angular
 * position is a linear function of model time: it advances by a full turn per
 * orbital period, starting from an explicit initial phase. This is a
 * time-parameterised model, not a real-date ephemeris.
 *
 * Positions are returned in a right-handed 2D plane (x right, y up) as seen from
 * "above" the system; the drawing layer handles any screen-axis flip. All
 * bodies orbit in the same (prograde) sense.
 */
import type { OrbitingBody } from '../data/types';

export const TWO_PI = Math.PI * 2;

/**
 * Orbital angle (radians) of a body at a given model time, measured from the
 * +x axis, increasing counter-clockwise.
 */
export function orbitAngle(periodDays: number, phaseRad: number, simDays: number): number {
  return phaseRad + TWO_PI * (simDays / periodDays);
}

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/**
 * Position of a body on a circular orbit of the given radius at model time
 * `simDays`. Radius units are arbitrary (km, AU, or screen units) and are
 * passed straight through, so the same function serves geometry and drawing.
 */
export function orbitPosition(
  radius: number,
  body: Pick<OrbitingBody, 'periodDays' | 'phaseRad'>,
  simDays: number,
): Vec2 {
  const a = orbitAngle(body.periodDays, body.phaseRad, simDays);
  return { x: radius * Math.cos(a), y: radius * Math.sin(a) };
}
