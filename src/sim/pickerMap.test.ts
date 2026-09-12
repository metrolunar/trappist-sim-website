import { describe, it, expect } from 'vitest';
import {
  spotToDisk,
  diskToSpot,
  isDaySpot,
  mirrorHemisphere,
  mirrorToHemisphere,
  normalizeLon,
} from './pickerMap';

const DEG = Math.PI / 180;
const HALF_PI = Math.PI / 2;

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

describe('mirrorToHemisphere — hemisphere toggle honours the ±90° boundary', () => {
  it('reflects an interior spot to the requested hemisphere at the same latitude', () => {
    // 120° is on the night side; asking for day reflects it to 60° (day).
    const day = mirrorToHemisphere(120 * DEG, true);
    expect(isDaySpot(day)).toBe(true);
    expect(day).toBeCloseTo(60 * DEG, 9);
    // 60° is on the day side; asking for night reflects it to 120° (night).
    const night = mirrorToHemisphere(60 * DEG, false);
    expect(isDaySpot(night)).toBe(false);
    expect(night).toBeCloseTo(120 * DEG, 9);
  });

  it('leaves a spot already on the requested hemisphere unchanged', () => {
    expect(mirrorToHemisphere(30 * DEG, true)).toBeCloseTo(30 * DEG, 12);
    expect(mirrorToHemisphere(150 * DEG, false)).toBeCloseTo(150 * DEG, 12);
  });

  it('places +90° just inside the day hemisphere for Star-facing (was a no-op)', () => {
    // The exact terminator is a fixed point of the plain reflection, so a naive
    // mirror returns +90° again and never changes side. The nudge fixes this.
    expect(mirrorHemisphere(HALF_PI)).toBeCloseTo(HALF_PI, 9); // demonstrates the trap
    const lon = mirrorToHemisphere(HALF_PI, true);
    expect(isDaySpot(lon)).toBe(true);
    expect(lon).toBeGreaterThan(0);
    expect(lon).toBeLessThan(HALF_PI);
  });

  it('places −90° just inside the day hemisphere for Star-facing', () => {
    const lon = mirrorToHemisphere(-HALF_PI, true);
    expect(isDaySpot(lon)).toBe(true);
    expect(lon).toBeLessThan(0);
    expect(lon).toBeGreaterThan(-HALF_PI);
  });

  it('keeps ±90° on the night side for Dark-side', () => {
    // 90° classifies as night; Dark-side should keep it night, not flip it.
    expect(isDaySpot(mirrorToHemisphere(HALF_PI, false))).toBe(false);
    expect(isDaySpot(mirrorToHemisphere(-HALF_PI, false))).toBe(false);
  });
});
