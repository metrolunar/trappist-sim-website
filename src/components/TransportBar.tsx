/*
 * Shared transport, pinned below every tab: reset, step, play/pause, reverse,
 * the five speeds, and the elapsed-time readout. It reads and writes the one
 * shared clock, so playback state is identical across tabs.
 *
 * Stepping applies a documented fixed ±0.05 d nudge and pauses playback (see
 * STEP_DAYS in sim/clock.ts).
 */
import { useAppState } from '../state/store';
import {
  SPEEDS_DAYS_PER_SEC,
  STEP_DAYS,
  formatElapsed,
  formatOrbitsOfB,
} from '../sim/clock';

function speedLabel(v: number): string {
  return `${v < 1 ? v.toFixed(2) : v} d/s`;
}

export function TransportBar(): JSX.Element {
  const { state, dispatch } = useAppState();
  const { clock } = state;

  return (
    <div className="transport">
      <div className="transport-group" role="group" aria-label="Playback">
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          title="Reset to T+0"
          aria-label="Reset to T plus zero"
          onClick={() => dispatch({ type: 'reset' })}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M11.5 2v3h-3M11 5A5 5 0 1 0 12.5 8.5" />
          </svg>
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          title={`Step back ${STEP_DAYS} d (pauses)`}
          aria-label={`Step back ${STEP_DAYS} days`}
          onClick={() => dispatch({ type: 'step', dir: -1 })}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
            <path d="M4 3v9H2.5V3zM12 3v9L5.5 7.5z" />
          </svg>
        </button>
        <button
          type="button"
          className="btn btn-primary btn-icon"
          style={{ width: 42 }}
          title="Play / pause"
          aria-label={clock.playing ? 'Pause' : 'Play'}
          aria-pressed={clock.playing}
          onClick={() => dispatch({ type: 'togglePlay' })}
        >
          {clock.playing ? (
            <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
              <rect x="3" y="2.5" width="3" height="10" />
              <rect x="9" y="2.5" width="3" height="10" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
              <path d="M4 2.5l8 5-8 5z" />
            </svg>
          )}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          title={`Step forward ${STEP_DAYS} d (pauses)`}
          aria-label={`Step forward ${STEP_DAYS} days`}
          onClick={() => dispatch({ type: 'step', dir: 1 })}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
            <path d="M11 3v9h1.5V3zM3 3v9l6.5-4.5z" />
          </svg>
        </button>
      </div>

      <label className="radio" title="Run time backward">
        <input
          type="checkbox"
          checked={clock.reversed}
          onChange={() => dispatch({ type: 'toggleReverse' })}
        />
        <span className="dot" aria-hidden="true" />
        Reverse
      </label>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="speed-label">Speed</span>
        <div className="seg" role="group" aria-label="Speed">
          {SPEEDS_DAYS_PER_SEC.map((v, i) => (
            <label className="seg-opt" key={v}>
              <input
                type="radio"
                name="speed"
                checked={clock.speedIndex === i}
                onChange={() => dispatch({ type: 'setSpeed', index: i })}
              />
              {speedLabel(v)}
            </label>
          ))}
        </div>
      </div>

      <div className="clock">
        <span className="clock-label">Elapsed</span>
        <span className="clock-value">{formatElapsed(clock.simDays)}</span>
        <span className="clock-sub">{formatOrbitsOfB(clock.simDays)}</span>
      </div>
    </div>
  );
}
