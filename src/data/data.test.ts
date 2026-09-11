import { describe, it, expect } from 'vitest';
import { TRAPPIST_PLANETS, TRAPPIST_STAR, TRAPPIST_B_PERIOD_DAYS } from './trappist';
import { GALILEAN_MOONS } from './galilean';
import { RESONANCE_CHAIN } from './bodies';
import {
  diameterKm,
  surfaceGravityG,
  orbitRadiusKm,
} from './derive';

function planet(id: string) {
  const p = TRAPPIST_PLANETS.find((x) => x.id === id);
  if (!p) throw new Error(`no planet ${id}`);
  return p;
}

function moon(id: string) {
  const m = GALILEAN_MOONS.find((x) => x.id === id);
  if (!m) throw new Error(`no moon ${id}`);
  return m;
}

describe('TRAPPIST-1 snapshot (Agol et al. 2021)', () => {
  it('has all seven planets in inner-to-outer order', () => {
    expect(TRAPPIST_PLANETS.map((p) => p.id)).toEqual(['b', 'c', 'd', 'e', 'f', 'g', 'h']);
    // Semi-major axes strictly increase outward.
    const a = TRAPPIST_PLANETS.map((p) => p.semiMajorAxisAu);
    expect(a).toEqual([...a].sort((x, y) => x - y));
  });

  it('carries the adopted orbital periods (days)', () => {
    expect(planet('b').periodDays).toBeCloseTo(1.510826, 6);
    expect(planet('e').periodDays).toBeCloseTo(6.101013, 6);
    expect(planet('h').periodDays).toBeCloseTo(18.772866, 6);
    expect(TRAPPIST_B_PERIOD_DAYS).toBe(planet('b').periodDays);
  });

  it('derives diameters from radius (Earth radii) and Earth diameter', () => {
    // b: 1.116 R⊕ → ⌀ 14,220 km; e: 0.920 → 11,723 km.
    expect(Math.round(diameterKm(planet('b')))).toBe(14220);
    expect(Math.round(diameterKm(planet('e')))).toBe(11723);
  });

  it('derives surface gravity as M / R² in Earth g', () => {
    expect(surfaceGravityG(planet('b'))).toBeCloseTo(1.1, 2);
    expect(surfaceGravityG(planet('d'))).toBeCloseTo(0.62, 2);
    expect(surfaceGravityG(planet('e'))).toBeCloseTo(0.82, 2);
    expect(surfaceGravityG(planet('h'))).toBeCloseTo(0.57, 2);
  });

  it('adopts the cited star size (0.1192 R_sun ≈ ⌀ 165,855 km)', () => {
    expect(TRAPPIST_STAR.radiusSolar).toBe(0.1192);
    expect(Math.round(diameterKm(TRAPPIST_STAR))).toBe(165855);
    expect(TRAPPIST_STAR.effectiveTempK).toBe(2566);
  });

  it('generates a six-link seven-planet resonant chain from the data', () => {
    expect(RESONANCE_CHAIN).toEqual([
      'b–c 8:5',
      'c–d 5:3',
      'd–e 3:2',
      'e–f 3:2',
      'f–g 4:3',
      'g–h 3:2',
    ]);
  });
});

describe('Galilean moons (JPL snapshot)', () => {
  it('has the four moons in inner-to-outer order', () => {
    expect(GALILEAN_MOONS.map((m) => m.id)).toEqual(['Io', 'Europa', 'Ganymede', 'Callisto']);
  });

  it('carries the adopted periods and derives diameters from JPL mean radii', () => {
    expect(moon('Io').periodDays).toBeCloseTo(1.769138, 6);
    expect(moon('Callisto').periodDays).toBeCloseTo(16.689018, 6);
    expect(Math.round(diameterKm(moon('Ganymede')))).toBe(5262);
    expect(Math.round(diameterKm(moon('Callisto')))).toBe(4821);
  });
});

describe('cross-system orbital scale (Gate B — overview)', () => {
  it('has an h / Callisto orbital-radius ratio of ≈ 4.92', () => {
    const ratio = orbitRadiusKm(planet('h')) / orbitRadiusKm(moon('Callisto'));
    expect(ratio).toBeCloseTo(4.92, 2);
  });
});
