/*
 * Minimal 3D vector helpers for the observer / sky geometry.
 *
 * Milestone C works in 3D even though the final drawing is 2D: positions,
 * local frames, and sight lines are computed as 3D vectors and only projected
 * to the screen at the very end (see sim/projection.ts). Keeping the vector
 * math here — pure, immutable, and unit-tested — lets the geometry be validated
 * independently of React and SVG.
 *
 * Convention: the system frame is right-handed with the orbital plane at z = 0
 * and +z the orbital north (out of the plane). See sim/observer.ts.
 */

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function length(a: Vec3): number {
  return Math.sqrt(dot(a, a));
}

/**
 * Unit vector in the direction of `a`. Throws on the zero vector rather than
 * silently returning NaNs — callers guarding singularities must do so before
 * normalising (see the pole handling in sim/observer.ts).
 */
export function normalize(a: Vec3): Vec3 {
  const len = length(a);
  if (len === 0) throw new Error('cannot normalize a zero-length vector');
  return scale(a, 1 / len);
}

/** Clamp a scalar to [lo, hi]. Used to keep asin/acos inputs in range. */
export function clamp(value: number, lo: number, hi: number): number {
  return value < lo ? lo : value > hi ? hi : value;
}

/** asin with its argument clamped to [-1, 1], guarding floating-point overshoot. */
export function safeAsin(value: number): number {
  return Math.asin(clamp(value, -1, 1));
}

/** acos with its argument clamped to [-1, 1], guarding floating-point overshoot. */
export function safeAcos(value: number): number {
  return Math.acos(clamp(value, -1, 1));
}
