import { describe, it, expect } from 'vitest';
import { spotToDisk, diskToSpot, isDaySpot, mirrorHemisphere, normalizeLon } from './pickerMap';

const DEG = Math.PI / 180;

describe('picker coordinate mapping', () => {
  it('substellar and antistellar map to the disk centre', () => {
    expect(spotToDisk(0, 0)).toMatchObject({ u: 0, v: 0, day: true });
    const anti = spotToDisk(0, Math.PI);
    expect(anti.u).toBeCloseTo(0, 12);
    expect(anti.v).toBeCloseTo(0, 12);
    expect(anti.day).toBe(false);
  });

  it('the north pole maps to the top of the disk on either hemisphere', () => {
    expect(spotToDisk(Math.PI / 2, 0)).toMatchObject({ v: 1 });
    expect(spotToDisk(Math.PI / 2, Math.PI).v).toBeCloseTo(1, 12);
  });

  it('the terminator maps to the rim (radius 1)', () => {
    const d = spotToDisk(0, Math.PI / 2);
    expect(Math.hypot(d.u, d.v)).toBeCloseTo(1, 12);
  });

  it('round-trips spot → disk → spot for day-side points', () => {
    for (const lat of [-60, -14, 0, 20, 55]) {
      for (const lon of [-80, -30, 0, 25, 75]) {
        const d = spotToDisk(lat * DEG, lon * DEG);
        const back = diskToSpot(d.u, d.v, d.day);
        expect(back.latRad).toBeCloseTo(lat * DEG, 9);
        expect(back.lonRad).toBeCloseTo(lon * DEG, 9);
      }
    }
  });

  it('round-trips spot → disk → spot for night-side points', () => {
    for (const lat of [-40, 0, 30]) {
      for (const lon of [100, 150, -120, -170]) {
        const d = spotToDisk(lat * DEG, lon * DEG);
        expect(d.day).toBe(false);
        const back = diskToSpot(d.u, d.v, d.day);
        expect(back.latRad).toBeCloseTo(lat * DEG, 9);
        expect(normalizeLon(back.lonRad)).toBeCloseTo(normalizeLon(lon * DEG), 9);
      }
    }
  });

  it('clamps clicks outside the disk to the terminator', () => {
    const back = diskToSpot(2, 0, true); // way off the right edge
    const d = spotToDisk(back.latRad, back.lonRad);
    expect(Math.hypot(d.u, d.v)).toBeCloseTo(1, 9);
  });

  it('classifies hemispheres and mirrors across the terminator', () => {
    expect(isDaySpot(30 * DEG)).toBe(true);
    expect(isDaySpot(120 * DEG)).toBe(false);
    // Mirroring preserves the "distance past the terminator" and flips the side.
    expect(mirrorHemisphere(60 * DEG)).toBeCloseTo(120 * DEG, 9);
    expect(mirrorHemisphere(-60 * DEG)).toBeCloseTo(-120 * DEG, 9);
    expect(isDaySpot(mirrorHemisphere(60 * DEG))).toBe(false);
  });
});
