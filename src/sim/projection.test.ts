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

describe('sub-pixel disk fixture — the render must not inflate it', () => {
  it('a 0.08° planet in a 348 px panel projects to ~0.335 px radius', () => {
    // Independent recomputation of the reviewer's fixture (observer e, target D,
    // 348 px panel): f = (w/2)/tan(HFOV/2); a disk of angular *diameter* 0.08°
    // has angular *radius* 0.04°, projecting to f·tan(ρ).
    const viewport = makeViewport(348, 300, HFOV);
    const fIndependent = 174 / Math.tan(HFOV / 2);
    expect(viewport.focalPx).toBeCloseTo(fIndependent, 6);

    const angRadius = 0.04 * (Math.PI / 180); // half of the 0.08° diameter
    const rPx = projectedRadiusPx(angRadius, viewport);
    expect(rPx).toBeCloseTo(fIndependent * Math.tan(angRadius), 9);
    expect(rPx).toBeCloseTo(0.335, 2); // ~0.33 px, matching the model radius
    // The disk is genuinely sub-pixel; the renderer draws it at this radius and
    // never forces a larger (e.g. 1.6 px) disk that would belie the readout.
    expect(rPx).toBeLessThan(1);
  });
});

describe('near-singular directions are guarded, not projected to huge coords', () => {
  const up = vec3(0, 0, 1);
  // Boresight at the nadir (looking straight down): the horizon great circle lies
  // exactly on the image plane, the case that made the ground vanish.
  const boresight = vec3(0, 0, -1);
  const camera = makeCamera(boresight, up, vec3(1, 0, 0));
  const viewport = makeViewport(348, 300, HFOV);

  it('flags a direction exactly on the image plane as not projectable', () => {
    const onPlane = vec3(1, 0, 0); // perpendicular to the boresight
    const p = project(onPlane, camera, viewport);
    expect(p.inFront).toBe(false);
  });

  it('flags a hair-off-plane direction instead of returning enormous coords', () => {
    // A horizon direction a micro-radian above the plane: denom ≈ 1e-7 < eps.
    const nearPlane = normalize(vec3(1, 0, -1e-7));
    const p = project(nearPlane, camera, viewport);
    expect(p.inFront).toBe(false);
    // Coordinates stay at the harmless centre placeholder, never blow up.
    expect(Number.isFinite(p.x)).toBe(true);
    expect(Math.abs(p.x - viewport.widthPx / 2)).toBeLessThan(1);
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
