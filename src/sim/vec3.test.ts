import { describe, it, expect } from 'vitest';
import {
  vec3,
  add,
  sub,
  scale,
  dot,
  cross,
  length,
  normalize,
  clamp,
  safeAsin,
  safeAcos,
} from './vec3';

describe('vec3 primitives', () => {
  it('adds, subtracts, and scales componentwise', () => {
    expect(add(vec3(1, 2, 3), vec3(4, 5, 6))).toEqual(vec3(5, 7, 9));
    expect(sub(vec3(4, 5, 6), vec3(1, 2, 3))).toEqual(vec3(3, 3, 3));
    expect(scale(vec3(1, -2, 3), 2)).toEqual(vec3(2, -4, 6));
  });

  it('computes dot and length', () => {
    expect(dot(vec3(1, 0, 0), vec3(0, 1, 0))).toBe(0);
    expect(dot(vec3(1, 2, 2), vec3(1, 2, 2))).toBe(9);
    expect(length(vec3(3, 4, 0))).toBe(5);
  });

  it('cross product is right-handed', () => {
    expect(cross(vec3(1, 0, 0), vec3(0, 1, 0))).toEqual(vec3(0, 0, 1));
    expect(cross(vec3(0, 1, 0), vec3(0, 0, 1))).toEqual(vec3(1, 0, 0));
  });

  it('normalize returns a unit vector and rejects the zero vector', () => {
    const n = normalize(vec3(0, 0, 5));
    expect(length(n)).toBeCloseTo(1, 12);
    expect(n).toEqual(vec3(0, 0, 1));
    expect(() => normalize(vec3(0, 0, 0))).toThrow();
  });

  it('clamp and the safe inverse-trig helpers guard their range', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    // Overshoot past ±1 must not produce NaN.
    expect(safeAsin(1.0000001)).toBeCloseTo(Math.PI / 2, 12);
    expect(safeAsin(-1.0000001)).toBeCloseTo(-Math.PI / 2, 12);
    expect(safeAcos(1.0000001)).toBeCloseTo(0, 12);
    expect(safeAcos(-1.0000001)).toBeCloseTo(Math.PI, 12);
  });
});
