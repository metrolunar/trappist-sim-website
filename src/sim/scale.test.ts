import { describe, it, expect } from 'vitest';
import {
  computeScales,
  niceScaleBar,
  formatScaleKm,
  TRAPPIST_OUTER_KM,
  JUPITER_OUTER_KM,
  MAX_ORBIT_UNITS,
} from './scale';

describe('Top-Down scale modes', () => {
  it('"same" uses one identical km/unit for both systems', () => {
    const s = computeScales('same');
    expect(s.shared).toBe(true);
    expect(s.trappistKmPerUnit).toBe(s.jupiterKmPerUnit);
    // The larger (TRAPPIST-1) system sets the shared scale.
    expect(s.trappistKmPerUnit).toBeCloseTo(TRAPPIST_OUTER_KM / MAX_ORBIT_UNITS, 6);
  });

  it('"fit" discloses independent, different scales per system', () => {
    const s = computeScales('fit');
    expect(s.shared).toBe(false);
    expect(s.trappistKmPerUnit).toBeCloseTo(TRAPPIST_OUTER_KM / MAX_ORBIT_UNITS, 6);
    expect(s.jupiterKmPerUnit).toBeCloseTo(JUPITER_OUTER_KM / MAX_ORBIT_UNITS, 6);
    // Jupiter is the smaller system, so fitting it zooms in (smaller km/unit).
    expect(s.jupiterKmPerUnit).toBeLessThan(s.trappistKmPerUnit);
  });

  it('draws both systems to their box edge in fit mode', () => {
    const s = computeScales('fit');
    expect(TRAPPIST_OUTER_KM / s.trappistKmPerUnit).toBeCloseTo(MAX_ORBIT_UNITS, 6);
    expect(JUPITER_OUTER_KM / s.jupiterKmPerUnit).toBeCloseTo(MAX_ORBIT_UNITS, 6);
  });
});

describe('scale bar', () => {
  it('picks a round 1/2/5×10ⁿ distance and a correct unit length', () => {
    const kmPerUnit = 44_000;
    const bar = niceScaleBar(kmPerUnit);
    const mantissa = bar.km / Math.pow(10, Math.floor(Math.log10(bar.km)));
    expect([1, 2, 5]).toContain(Math.round(mantissa));
    // Unit length must reflect the same scale: units = km / kmPerUnit.
    expect(bar.units).toBeCloseTo(bar.km / kmPerUnit, 6);
  });

  it('formats million-scale and sub-million distances', () => {
    expect(formatScaleKm(2_000_000)).toBe('2 million km');
    expect(formatScaleKm(5_000_000)).toBe('5 million km');
    expect(formatScaleKm(500_000)).toBe('500,000 km');
  });
});
