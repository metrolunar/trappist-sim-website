import { describe, it, expect } from 'vitest';
import { vec3, normalize } from './vec3';
import {
  makeCamera,
  makeViewport,
  focalLengthPx,
  verticalFovRad,
  project,
  projectedRadiusPx,
} from './projection';

const DEG = 180 / Math.PI;
const HFOV = 40 * (Math.PI / 180);

describe('gnomonic projection', () => {
  const up = vec3(0, 0, 1);
  const boresight = vec3(1, 0, 0);
  const camera = makeCamera(boresight, up, vec3(0, 1, 0));
  const viewport = makeViewport(720, 480, HFOV);

  it('places the boresight direction exactly at the panel centre', () => {
    const p = project(boresight, camera, viewport);
    expect(p.inFront).toBe(true);
    expect(p.x).toBeCloseTo(360, 9);
    expect(p.y).toBeCloseTo(240, 9);
  });

  it('maps the horizontal FOV edge to the panel edge', () => {
    // A direction rotated +HFOV/2 about the up axis lands at the right edge.
    const half = HFOV / 2;
    const edge = vec3(Math.cos(half), Math.sin(half), 0);
    const p = project(edge, camera, viewport);
    // camera.right for boresight +x, up +z is −y, so +y direction projects left.
    expect(Math.abs(p.x - 720) < 1 || Math.abs(p.x - 0) < 1).toBe(true);
    expect(p.y).toBeCloseTo(240, 6);
  });

  it('reports directions behind the image plane as not projectable', () => {
    const behind = vec3(-1, 0, 0);
    expect(project(behind, camera, viewport).inFront).toBe(false);
  });

  it('keeps world up pointing up in the image', () => {
    // A direction tilted toward world up should project above centre (y < cy).
    const tilted = normalize(vec3(1, 0, 0.2));
    const p = project(tilted, camera, viewport);
    expect(p.y).toBeLessThan(240);
  });
});

describe('on-axis projected disk size — independent fixture', () => {
  it('matches f · tan(ρ) within one pixel of an independent computation', () => {
    const viewport = makeViewport(720, 480, HFOV);
    // Independent focal length: f = (w/2) / tan(HFOV/2).
    const fIndependent = 360 / Math.tan(HFOV / 2);
    expect(viewport.focalPx).toBeCloseTo(fIndependent, 6);

    const rho = 1.0874 * (Math.PI / 180); // ~ the star's angular radius at e
    const expectedPx = fIndependent * Math.tan(rho);
    expect(projectedRadiusPx(rho, viewport)).toBeCloseTo(expectedPx, 6);

    // Small-angle sanity: f · tan(ρ) and f · ρ agree to well under a pixel here.
    expect(Math.abs(projectedRadiusPx(rho, viewport) - fIndependent * rho)).toBeLessThan(1);
  });

  it('focal length and vertical FOV follow the declared horizontal FOV', () => {
    expect(focalLengthPx(720, HFOV)).toBeCloseTo(360 / Math.tan(HFOV / 2), 9);
    const vfov = verticalFovRad(720, 480, HFOV) * DEG;
    expect(vfov).toBeGreaterThan(0);
    expect(vfov).toBeLessThan(40); // shorter panel ⇒ smaller vertical FOV
  });
});

describe('resizing preserves angular readouts', () => {
  it('a wider panel enlarges the disk in pixels but not its angular size', () => {
    const small = makeViewport(360, 240, HFOV);
    const large = makeViewport(720, 480, HFOV);
    const rho = 1 * (Math.PI / 180);
    // Angular size is independent of the viewport (it is not a function of px).
    // Pixel size scales with width; the ratio equals the width ratio.
    const ratio = projectedRadiusPx(rho, large) / projectedRadiusPx(rho, small);
    expect(ratio).toBeCloseTo(2, 6);
  });
});
