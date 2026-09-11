import { describe, it, expect } from 'vitest';
import {
  formatElapsed,
  formatOrbitsOfB,
  SPEEDS_DAYS_PER_SEC,
  PLANET_B_PERIOD_DAYS,
} from './clock';

describe('clock formatters', () => {
  it('formats positive elapsed time', () => {
    expect(formatElapsed(0)).toBe('T + 0.00 d');
    expect(formatElapsed(124.523)).toBe('T + 124.52 d');
  });

  it('uses a minus sign for reversed (negative) time', () => {
    expect(formatElapsed(-3)).toBe('T − 3.00 d');
  });

  it('counts orbits of b from the adopted period', () => {
    expect(formatOrbitsOfB(0)).toBe('0.0 orbits of b');
    expect(formatOrbitsOfB(PLANET_B_PERIOD_DAYS)).toBe('1.0 orbits of b');
    expect(formatOrbitsOfB(-PLANET_B_PERIOD_DAYS * 2)).toBe('2.0 orbits of b');
  });

  it('exposes the five documented playback speeds', () => {
    expect(SPEEDS_DAYS_PER_SEC).toEqual([0.02, 0.1, 0.5, 2, 8]);
  });
});
