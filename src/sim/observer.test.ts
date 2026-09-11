import { describe, it, expect } from 'vitest';
import { AU_KM, SOLAR_RADIUS_KM, EARTH_RADIUS_KM } from '../data/constants';
import { vec3, dot, length } from './vec3';
import {
  NORTH,
  bodyPosition,
  substellarDir,
  eastRef,
  observerFrame,
  starView,
  targetView,
  angularRadius,
  altAz,
  orbitalPlaneTiltRad,
  DEG,
} from './observer';

// Constants recomputed independently from the cited snapshot, so these fixtures
// do not depend on the app's own derivation helpers.
const R_STAR_KM = 0.1192 * SOLAR_RADIUS_KM; // ≈ 82,927 km
const R_E_KM = 0.92 * EARTH_RADIUS_KM; // planet e physical radius
const R_C_KM = 1.097 * EARTH_RADIUS_KM; // planet c physical radius
const A_E_KM = 0.02925 * AU_KM; // e semi-major axis
const A_C_KM = 0.0158 * AU_KM; // c semi-major axis

describe('surface frame construction', () => {
  const center = vec3(A_E_KM, 0, 0); // put e on the +x axis
  const subDir = substellarDir(center);

  it('points the substellar direction from the planet toward the star', () => {
    expect(subDir.x).toBeCloseTo(-1, 12);
    expect(subDir.y).toBeCloseTo(0, 12);
    expect(subDir.z).toBeCloseTo(0, 12);
  });

  it('east reference is in-plane and orthogonal to up and north', () => {
    const east0 = eastRef(subDir);
    expect(east0.z).toBeCloseTo(0, 12);
    expect(dot(east0, subDir)).toBeCloseTo(0, 12);
    expect(length(east0)).toBeCloseTo(1, 12);
  });

  it('builds an orthonormal, right-handed (east, north, up) frame', () => {
    const f = observerFrame({ planetCenter: center, planetRadiusKm: R_E_KM, latRad: 0.4, lonRad: 0.7 });
    expect(length(f.up)).toBeCloseTo(1, 12);
    expect(length(f.north)).toBeCloseTo(1, 12);
    expect(length(f.east)).toBeCloseTo(1, 12);
    expect(dot(f.up, f.north)).toBeCloseTo(0, 10);
    expect(dot(f.up, f.east)).toBeCloseTo(0, 10);
    expect(dot(f.north, f.east)).toBeCloseTo(0, 10);
    // east × north = up
    const exn = vec3(
      f.east.y * f.north.z - f.east.z * f.north.y,
      f.east.z * f.north.x - f.east.x * f.north.z,
      f.east.x * f.north.y - f.east.y * f.north.x,
    );
    expect(exn.x).toBeCloseTo(f.up.x, 10);
    expect(exn.y).toBeCloseTo(f.up.y, 10);
    expect(exn.z).toBeCloseTo(f.up.z, 10);
  });

  it('handles the polar singularity without NaNs (observer at the north pole)', () => {
    const f = observerFrame({
      planetCenter: center,
      planetRadiusKm: R_E_KM,
      latRad: Math.PI / 2,
      lonRad: 0.3,
    });
    expect(f.up.x).toBeCloseTo(NORTH.x, 10);
    expect(f.up.z).toBeCloseTo(1, 10);
    for (const c of [f.north.x, f.north.y, f.north.z, f.east.x, f.east.y, f.east.z]) {
      expect(Number.isFinite(c)).toBe(true);
    }
    expect(length(f.north)).toBeCloseTo(1, 10);
    expect(dot(f.north, f.up)).toBeCloseTo(0, 10);
  });
});

describe('altitude is derived from local up, not from latitude', () => {
  const center = vec3(A_E_KM, 0, 0);

  it('substellar point: the star is at the zenith', () => {
    const f = observerFrame({ planetCenter: center, planetRadiusKm: R_E_KM, latRad: 0, lonRad: 0 });
    const s = starView(f, R_STAR_KM);
    expect(s.altAz.altRad * DEG).toBeCloseTo(90, 6);
    expect(s.fullyAboveHorizon).toBe(true);
  });

  it('antistellar point: the star is at the nadir, below the horizon', () => {
    const f = observerFrame({
      planetCenter: center,
      planetRadiusKm: R_E_KM,
      latRad: 0,
      lonRad: Math.PI,
    });
    const s = starView(f, R_STAR_KM);
    expect(s.altAz.altRad * DEG).toBeCloseTo(-90, 6);
    expect(s.anyAboveHorizon).toBe(false);
  });

  it('a spot at latitude 14° does NOT put the star at altitude 14°', () => {
    const f = observerFrame({
      planetCenter: center,
      planetRadiusKm: R_E_KM,
      latRad: 14 * (Math.PI / 180),
      lonRad: 0,
    });
    const s = starView(f, R_STAR_KM);
    // On the substellar meridian at lat 14°, the star is ~76° up, not 14°.
    expect(Math.abs(s.altAz.altRad * DEG - 14)).toBeGreaterThan(50);
    expect(s.altAz.altRad * DEG).toBeCloseTo(76, 0);
  });

  it('terminator: the star centre sits just below the horizon by the finite surface offset', () => {
    const f = observerFrame({
      planetCenter: center,
      planetRadiusKm: R_E_KM,
      latRad: 0,
      lonRad: Math.PI / 2,
    });
    const s = starView(f, R_STAR_KM);
    // Centre a fraction of a degree below, but the upper limb still peeks up.
    expect(s.altAz.altRad * DEG).toBeLessThan(0);
    expect(s.altAz.altRad * DEG).toBeGreaterThan(-0.5);
    expect(s.anyAboveHorizon).toBe(true);
    expect(s.fullyAboveHorizon).toBe(false);
  });

  it('orbital-plane tilt to the horizon is 90° − |latitude|, independent of longitude', () => {
    expect(orbitalPlaneTiltRad(14 * (Math.PI / 180)) * DEG).toBeCloseTo(76, 6);
    expect(orbitalPlaneTiltRad(0) * DEG).toBeCloseTo(90, 6);
    expect(orbitalPlaneTiltRad(Math.PI / 2) * DEG).toBeCloseTo(0, 6);
  });
});

describe('angular diameter (2·asin R/d) and clamping', () => {
  it('uses asin and clamps a target at or inside the surface', () => {
    // Exactly at the distance where R = d, the half-angle is 90° (clamped input).
    expect(angularRadius(100, 100) * DEG).toBeCloseTo(90, 6);
    // Closer than the radius must not overflow asin.
    expect(Number.isFinite(angularRadius(100, 10))).toBe(true);
    expect(angularRadius(100, 10) * DEG).toBeCloseTo(90, 6);
  });
});

describe('Gate C angular fixture — c between the star and e, observer at e substellar', () => {
  // Construct the constructed alignment: e on +x, c on the same ray (between the
  // star at the origin and e), observer at e's substellar surface point.
  const eCenter = vec3(A_E_KM, 0, 0);
  const cCenter = vec3(A_C_KM, 0, 0);
  const frame = observerFrame({ planetCenter: eCenter, planetRadiusKm: R_E_KM, latRad: 0, lonRad: 0 });

  it('star ≈ 2.175°, c ≈ 0.400°, ratio ≈ 0.184', () => {
    const s = starView(frame, R_STAR_KM);
    const c = targetView(frame, cCenter, R_C_KM);

    const starDiamDeg = 2 * s.angRadiusRad * DEG;
    const cDiamDeg = 2 * c.angRadiusRad * DEG;

    expect(starDiamDeg).toBeCloseTo(2.175, 2);
    expect(cDiamDeg).toBeCloseTo(0.4, 2);
    expect(cDiamDeg / starDiamDeg).toBeCloseTo(0.184, 3);
  });

  it('c is at the zenith, in transit, and shows a new (0% lit) phase', () => {
    const s = starView(frame, R_STAR_KM);
    const c = targetView(frame, cCenter, R_C_KM);
    expect(c.altAz.altRad * DEG).toBeCloseTo(90, 4);
    // c is nearer than the star and aligned with it → transiting.
    expect(c.distanceKm).toBeLessThan(s.distanceKm);
    const sep = Math.acos(dot(c.dir, s.dir));
    expect(sep).toBeLessThan(c.angRadiusRad + s.angRadiusRad);
    // Back-lit: we see its unlit face.
    expect(c.illumFraction).toBeCloseTo(0, 6);
  });
});

describe('phase geometry', () => {
  const center = vec3(A_E_KM, 0, 0);
  const frame = observerFrame({ planetCenter: center, planetRadiusKm: R_E_KM, latRad: 0, lonRad: 0 });

  it('a body on the far side of the star from us appears full', () => {
    // Place a target beyond the star along −x (star between us and it).
    const far = vec3(-A_C_KM, 0, 0);
    const v = targetView(frame, far, R_C_KM);
    expect(v.illumFraction).toBeCloseTo(1, 6);
  });

  it('a body at quadrature is exactly half lit', () => {
    // Choose T on c's orbit so the star–target–observer angle is exactly 90°:
    // that needs |T|² = T_x · d, where d is the observer's distance from the star.
    const d = A_E_KM - R_E_KM;
    const tx = (A_C_KM * A_C_KM) / d;
    const ty = Math.sqrt(A_C_KM * A_C_KM - tx * tx);
    const v = targetView(frame, vec3(tx, ty, 0), R_C_KM);
    expect(v.phaseAngleRad * DEG).toBeCloseTo(90, 3);
    expect(v.illumFraction).toBeCloseTo(0.5, 3);
  });

  it('an off-star-line body shows a partial phase strictly between new and full', () => {
    const v = targetView(frame, vec3(0, A_C_KM, 0), R_C_KM);
    expect(v.illumFraction).toBeGreaterThan(0.01);
    expect(v.illumFraction).toBeLessThan(0.99);
  });
});

describe('bodyPosition places a body on its circular orbit', () => {
  it('is at radius from the origin in the z = 0 plane', () => {
    const p = bodyPosition(A_E_KM, { periodDays: 6.101013, phaseRad: 1.3 }, 12.3);
    expect(length(p)).toBeCloseTo(A_E_KM, 3);
    expect(p.z).toBe(0);
  });

  it('altAz azimuth is measured from north toward east in [0, 2π)', () => {
    const f = observerFrame({ planetCenter: vec3(A_E_KM, 0, 0), planetRadiusKm: R_E_KM, latRad: 0.3, lonRad: 0.2 });
    const aEast = altAz(f, f.east);
    const aNorth = altAz(f, f.north);
    // Due north is 0°; floating-point round-off may wrap it to 360°.
    const northAz = (aNorth.azRad * DEG) % 360;
    expect(Math.min(northAz, 360 - northAz)).toBeCloseTo(0, 4);
    expect(aEast.azRad * DEG).toBeCloseTo(90, 4);
  });
});
