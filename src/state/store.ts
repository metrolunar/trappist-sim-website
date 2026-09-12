/*
 * Shared application state — types, reducer, context, and the access hook.
 * The provider component lives in AppState.tsx. Keeping the non-component
 * exports here keeps Fast Refresh happy and the boundary explicit.
 *
 * This is the single boundary through which every tab and the transport bar
 * read and mutate cross-cutting state (active tab + the shared clock/transport),
 * so all three tabs observe one clock and switching tabs never resets it.
 *
 * The reducer owns all clock math (tick, step, reverse, reset). The single
 * animation loop that feeds it real-time frame deltas lives in AppState.tsx.
 */
import { createContext, useContext, type Dispatch } from 'react';
import {
  INITIAL_CLOCK,
  SPEEDS_DAYS_PER_SEC,
  STEP_DAYS,
  frameDeltaDays,
  type ClockState,
} from '../sim/clock';
import type { ScaleMode } from '../sim/scale';

export type TabId = 'topdown' | 'known' | 'spec';

/**
 * The observer's scene selection, shared by both surface tabs. It lives here —
 * above the conditionally mounted tabs — so leaving a surface tab for Top-Down
 * and returning does not discard the chosen planet, target, and spot (the tabs
 * are unmounted on switch and would otherwise lose their local state).
 */
export interface SurfaceState {
  readonly onPlanet: string;
  readonly lookAt: string;
  /** Latitude (degrees) and longitude east of the substellar meridian. */
  readonly latDeg: number;
  readonly lonDeg: number;
}

export const INITIAL_SURFACE: SurfaceState = {
  onPlanet: 'e',
  lookAt: 'star',
  latDeg: 6,
  lonDeg: 82,
};

export interface AppState {
  readonly tab: TabId;
  readonly clock: ClockState;
  /** Top-Down scale toggle — also above the tabs so it survives a tab switch. */
  readonly scaleMode: ScaleMode;
  readonly surface: SurfaceState;
}

export const INITIAL_STATE: AppState = {
  tab: 'topdown',
  clock: INITIAL_CLOCK,
  scaleMode: 'same',
  surface: INITIAL_SURFACE,
};

export type Action =
  | { type: 'setTab'; tab: TabId }
  | { type: 'togglePlay' }
  | { type: 'toggleReverse' }
  | { type: 'setSpeed'; index: number }
  | { type: 'reset' }
  /** One real-time animation frame; advances model time when playing. */
  | { type: 'tick'; dtSeconds: number }
  /** Fixed step of the model clock; pauses playback (dir = +1 or −1). */
  | { type: 'step'; dir: 1 | -1 }
  /** Top-Down scale mode (persists across tab switches). */
  | { type: 'setScaleMode'; mode: ScaleMode }
  /** Patch one or more surface selections (persists across tab switches). */
  | { type: 'setSurface'; patch: Partial<SurfaceState> };

export function reducer(state: AppState, action: Action): AppState {
  const { clock } = state;
  switch (action.type) {
    case 'setTab':
      return state.tab === action.tab ? state : { ...state, tab: action.tab };
    case 'togglePlay':
      return { ...state, clock: { ...clock, playing: !clock.playing } };
    case 'toggleReverse':
      // Reversing changes direction only; model time does not jump.
      return { ...state, clock: { ...clock, reversed: !clock.reversed } };
    case 'setSpeed': {
      if (action.index < 0 || action.index >= SPEEDS_DAYS_PER_SEC.length) return state;
      return { ...state, clock: { ...clock, speedIndex: action.index } };
    }
    case 'reset':
      // Return model time to T+0 and stop playback, keeping the selected speed.
      return { ...state, clock: { ...INITIAL_CLOCK, speedIndex: clock.speedIndex } };
    case 'tick': {
      // Ignore stray frames while paused (the loop should not dispatch these,
      // but guarding keeps the reducer correct on its own).
      if (!clock.playing) return state;
      const delta = frameDeltaDays(action.dtSeconds, clock.speedIndex, clock.reversed);
      if (delta === 0) return state;
      return { ...state, clock: { ...clock, simDays: clock.simDays + delta } };
    }
    case 'step':
      // A documented, repeatable nudge that pauses playback.
      return {
        ...state,
        clock: { ...clock, playing: false, simDays: clock.simDays + action.dir * STEP_DAYS },
      };
    case 'setScaleMode':
      return state.scaleMode === action.mode ? state : { ...state, scaleMode: action.mode };
    case 'setSurface':
      return { ...state, surface: { ...state.surface, ...action.patch } };
    default:
      return state;
  }
}

export interface AppStateContextValue {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

export const AppStateContext = createContext<AppStateContextValue | null>(null);

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within an AppStateProvider');
  return ctx;
}
