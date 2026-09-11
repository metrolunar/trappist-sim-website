import { describe, it, expect } from 'vitest';
import { buildScene, SUN_ANG_DIAM_DEG, type SceneInput } from './skyScene';

const RAD = Math.PI / 180;

function baseInput(overrides: Partial<SceneInput> = {}): SceneInput {
  return {
    onPlanetId: 'e',
    lookAtId: 'star',
    latRad: 0,
    lonRad: 0,
    simDays: 0,
    viewWidthPx: 720,
    viewHeightPx: 480,
    hfovRad: 40 * RAD,
    ...overrides,
  };
}

describe('buildScene — observer facts', () => {
  it('at e substellar the star is at the zenith with the fixture angular size', () => {
    const scene = buildScene(baseInput());
    expect(scene.facts.starAltDeg).toBeCloseTo(90, 4);
    expect(scene.facts.starAngDiamDeg).toBeCloseTo(2.175, 2);
    expect(scene.facts.starTimesSun).toBeCloseTo(2.175 / SUN_ANG_DIAM_DEG, 2);
    expect(scene.facts.starTimesSun).toBeCloseTo(4.08, 1);
  });

  it('reports e physical facts derived from the cited snapshot', () => {
    const f = buildScene(baseInput()).facts;
    expect(f.planetName).toBe('TRAPPIST-1 e');
    expect(Math.round(f.diameterKm)).toBe(11723);
    expect(f.diameterEarths).toBeCloseTo(0.92, 3);
    expect(f.surfaceGravityG).toBeCloseTo(0.82, 2);
    expect(f.periodDays).toBeCloseTo(6.101013, 6);
    expect(f.distanceAu).toBeCloseTo(0.02925, 5);
    expect(f.orbitalPlaneTiltDeg).toBeCloseTo(90, 4); // lat 0
  });
});

describe('buildScene — targets and depth', () => {
  it('excludes the observer’s own planet as a sky target', () => {
    const scene = buildScene(baseInput({ onPlanetId: 'e' }));
    expect(scene.bodies.some((b) => b.id === 'e')).toBe(false);
    // The other six planets, the star, and the Earth point are candidates.
    expect(scene.bodies.filter((b) => b.kind === 'planet')).toHaveLength(6);
    expect(scene.bodies.some((b) => b.kind === 'star')).toBe(true);
    expect(scene.bodies.some((b) => b.kind === 'earth')).toBe(true);
  });

  it('orders bodies far → near for the painter’s algorithm', () => {
    const scene = buildScene(baseInput());
    for (let i = 1; i < scene.bodies.length; i++) {
      expect(scene.bodies[i - 1]!.distanceKm).toBeGreaterThanOrEqual(scene.bodies[i]!.distanceKm);
    }
  });

  it('centres the projected look-at target in the panel', () => {
    const scene = buildScene(baseInput({ lookAtId: 'star' }));
    const star = scene.bodies.find((b) => b.id === 'star')!;
    expect(star.screen.inFront).toBe(true);
    expect(star.screen.x).toBeCloseTo(360, 3);
    expect(star.screen.y).toBeCloseTo(240, 3);
  });
});

describe('buildScene — visibility recomputes without stale values', () => {
  it('lists only bodies with any part above the horizon, star included at substellar', () => {
    const scene = buildScene(baseInput());
    const aboveCount = scene.bodies.filter((b) => b.anyAboveHorizon).length;
    expect(scene.visible).toHaveLength(aboveCount);
    for (const v of scene.visible) {
      const body = scene.bodies.find((b) => b.id === v.id)!;
      expect(body.anyAboveHorizon).toBe(true);
    }
    expect(scene.visible.some((v) => v.id === 'star')).toBe(true);
  });

  it('a body below the horizon is absent from "Visible right now"', () => {
    // At the antistellar point the star is at the nadir and must not be listed.
    const scene = buildScene(baseInput({ lonRad: Math.PI }));
    expect(scene.visible.some((v) => v.id === 'star')).toBe(false);
  });

  it('recomputes fresh state per call (no shared/stale arrays)', () => {
    const a = buildScene(baseInput({ simDays: 0 }));
    const b = buildScene(baseInput({ simDays: 3.05 }));
    expect(b.bodies).not.toBe(a.bodies);
    // Sibling planet directions change with time, so the scenes differ.
    const aC = a.bodies.find((x) => x.id === 'c')!;
    const bC = b.bodies.find((x) => x.id === 'c')!;
    expect(aC.azDeg === bC.azDeg && aC.altDeg === bC.altDeg).toBe(false);
  });
});

describe('buildScene — both sky tabs share geometry', () => {
  it('is a pure function of its inputs (identical geometry for known and spec)', () => {
    // The scene takes no artwork mode, so What We Know and Speculation, calling
    // it with identical inputs, receive byte-identical geometry.
    const a = buildScene(baseInput({ simDays: 12.5, lookAtId: 'c' }));
    const b = buildScene(baseInput({ simDays: 12.5, lookAtId: 'c' }));
    expect(a.bodies).toEqual(b.bodies);
    expect(a.facts).toEqual(b.facts);
    expect(a.visible).toEqual(b.visible);
  });
});
