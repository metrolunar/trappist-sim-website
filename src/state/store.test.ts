import { describe, it, expect } from 'vitest';
import { reducer, INITIAL_STATE, type AppState } from './store';
import { SPEEDS_DAYS_PER_SEC, STEP_DAYS, MAX_FRAME_DT_SEC } from '../sim/clock';

const playing: AppState = { ...INITIAL_STATE, clock: { ...INITIAL_STATE.clock, playing: true } };

describe('clock reducer — playback', () => {
  it('advances by dt × speed while playing', () => {
    // speedIndex 2 → 0.5 d/s; 1 s of frames → 0.5 d.
    const s = reducer(playing, { type: 'tick', dtSeconds: 0.02 });
    expect(s.clock.simDays).toBeCloseTo(0.02 * SPEEDS_DAYS_PER_SEC[2]!, 10);
  });

  it('does not advance while paused', () => {
    const s = reducer(INITIAL_STATE, { type: 'tick', dtSeconds: 0.02 });
    expect(s).toBe(INITIAL_STATE);
    expect(s.clock.simDays).toBe(0);
  });

  it('clamps a large background-resume frame delta', () => {
    const s = reducer(playing, { type: 'tick', dtSeconds: 30 });
    // 30 s is clamped to MAX_FRAME_DT_SEC before scaling by speed.
    expect(s.clock.simDays).toBeCloseTo(MAX_FRAME_DT_SEC * SPEEDS_DAYS_PER_SEC[2]!, 10);
  });

  it('runs time backward under reverse', () => {
    const rev: AppState = { ...playing, clock: { ...playing.clock, reversed: true } };
    const s = reducer(rev, { type: 'tick', dtSeconds: 0.02 });
    expect(s.clock.simDays).toBeLessThan(0);
    expect(s.clock.simDays).toBeCloseTo(-0.02 * SPEEDS_DAYS_PER_SEC[2]!, 10);
  });

  it('reverse toggles direction without jumping model time', () => {
    const moved: AppState = { ...playing, clock: { ...playing.clock, simDays: 5 } };
    const s = reducer(moved, { type: 'toggleReverse' });
    expect(s.clock.simDays).toBe(5);
    expect(s.clock.reversed).toBe(true);
  });
});

describe('clock reducer — step and reset', () => {
  it('steps a fixed amount and pauses playback', () => {
    const fwd = reducer(playing, { type: 'step', dir: 1 });
    expect(fwd.clock.simDays).toBeCloseTo(STEP_DAYS, 10);
    expect(fwd.clock.playing).toBe(false);

    const back = reducer(fwd, { type: 'step', dir: -1 });
    expect(back.clock.simDays).toBeCloseTo(0, 10);
    expect(back.clock.playing).toBe(false);
  });

  it('reset returns to T+0 and stops, keeping the selected speed', () => {
    const moved: AppState = {
      ...playing,
      clock: { ...playing.clock, simDays: 42, reversed: true, speedIndex: 4 },
    };
    const s = reducer(moved, { type: 'reset' });
    expect(s.clock.simDays).toBe(0);
    expect(s.clock.playing).toBe(false);
    expect(s.clock.reversed).toBe(false);
    expect(s.clock.speedIndex).toBe(4);
  });

  it('setSpeed ignores out-of-range indices', () => {
    expect(reducer(INITIAL_STATE, { type: 'setSpeed', index: -1 })).toBe(INITIAL_STATE);
    expect(reducer(INITIAL_STATE, { type: 'setSpeed', index: 99 })).toBe(INITIAL_STATE);
    const s = reducer(INITIAL_STATE, { type: 'setSpeed', index: 4 });
    expect(s.clock.speedIndex).toBe(4);
  });
});

describe('clock reducer — tab persistence', () => {
  it('switching tabs preserves the shared clock', () => {
    const moved: AppState = {
      ...playing,
      clock: { ...playing.clock, simDays: 12.5, speedIndex: 3 },
    };
    const s = reducer(moved, { type: 'setTab', tab: 'known' });
    expect(s.tab).toBe('known');
    expect(s.clock).toEqual(moved.clock);
  });
});

describe('reducer — scene selections persist across tab switches', () => {
  it('setSurface patches the observer selection and setScaleMode the scale', () => {
    const withSurface = reducer(INITIAL_STATE, {
      type: 'setSurface',
      patch: { onPlanet: 'f', lookAt: 'b', lonDeg: -100 },
    });
    expect(withSurface.surface).toEqual({ onPlanet: 'f', lookAt: 'b', latDeg: 6, lonDeg: -100 });
    const withScale = reducer(withSurface, { type: 'setScaleMode', mode: 'fit' });
    expect(withScale.scaleMode).toBe('fit');
    // The surface patch is untouched by the scale change.
    expect(withScale.surface.onPlanet).toBe('f');
  });

  it('these selections survive a round trip through another tab', () => {
    // Choose a surface spot and a scale, leave for Top-Down, come back.
    let s = reducer(INITIAL_STATE, { type: 'setTab', tab: 'known' });
    s = reducer(s, { type: 'setSurface', patch: { onPlanet: 'f', lookAt: 'b', latDeg: -12 } });
    s = reducer(s, { type: 'setScaleMode', mode: 'fit' });
    s = reducer(s, { type: 'setTab', tab: 'topdown' });
    s = reducer(s, { type: 'setTab', tab: 'known' });
    expect(s.surface).toEqual({ onPlanet: 'f', lookAt: 'b', latDeg: -12, lonDeg: 82 });
    expect(s.scaleMode).toBe('fit');
  });
});
