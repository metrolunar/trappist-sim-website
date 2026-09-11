import { describe, it, expect } from 'vitest';
import { orbitAngle, orbitPosition, TWO_PI } from './orbit';

describe('circular orbit geometry', () => {
  const body = { periodDays: 6.101013, phaseRad: 1.3 };

  it('starts at the initial phase at T+0', () => {
    expect(orbitAngle(body.periodDays, body.phaseRad, 0)).toBe(1.3);
    const p = orbitPosition(10, body, 0);
    expect(p.x).toBeCloseTo(10 * Math.cos(1.3), 10);
    expect(p.y).toBeCloseTo(10 * Math.sin(1.3), 10);
  });

  it('advances one full turn per orbital period', () => {
    expect(orbitAngle(body.periodDays, body.phaseRad, body.periodDays)).toBeCloseTo(
      1.3 + TWO_PI,
      10,
    );
    // Position repeats after exactly one period.
    const a = orbitPosition(10, body, 0);
    const b = orbitPosition(10, body, body.periodDays);
    expect(b.x).toBeCloseTo(a.x, 8);
    expect(b.y).toBeCloseTo(a.y, 8);
  });

  it('reaches the opposite point at half a period', () => {
    const a = orbitPosition(10, body, 0);
    const half = orbitPosition(10, body, body.periodDays / 2);
    expect(half.x).toBeCloseTo(-a.x, 8);
    expect(half.y).toBeCloseTo(-a.y, 8);
  });

  it('advances counter-clockwise (prograde) with increasing time', () => {
    // From phase 0, a small positive time increases the angle into the +y half.
    const p = orbitPosition(10, { periodDays: 4, phaseRad: 0 }, 0.001);
    expect(p.y).toBeGreaterThan(0);
  });

  it('runs backward for negative time (reverse)', () => {
    const fwd = orbitPosition(10, { periodDays: 4, phaseRad: 0 }, 0.5);
    const back = orbitPosition(10, { periodDays: 4, phaseRad: 0 }, -0.5);
    // Mirror image across the x-axis for ±equal time from phase 0.
    expect(back.x).toBeCloseTo(fwd.x, 10);
    expect(back.y).toBeCloseTo(-fwd.y, 10);
  });
});
