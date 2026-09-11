/*
 * Shared application state — types, reducer, context, and the access hook.
 * The provider component lives in AppState.tsx. Keeping the non-component
 * exports here keeps Fast Refresh happy and the boundary explicit.
 *
 * This is the single boundary through which every tab and the transport bar
 * read and mutate cross-cutting state (active tab + the shared clock/transport),
 * so all three tabs observe one clock and switching tabs never resets it.
 *
 * In the Milestone A shell the transport toggles are live but time does not yet
 * advance — the deterministic integration loop lands in Milestone B. See
 * docs/design-audit.md ("Temporary placeholders").
 */
import { createContext, useContext, type Dispatch } from 'react';
import { INITIAL_CLOCK, SPEEDS_DAYS_PER_SEC, type ClockState } from '../sim/clock';

export type TabId = 'topdown' | 'known' | 'spec';

export interface AppState {
  readonly tab: TabId;
  readonly clock: ClockState;
}

export const INITIAL_STATE: AppState = {
  tab: 'topdown',
  clock: INITIAL_CLOCK,
};

export type Action =
  | { type: 'setTab'; tab: TabId }
  | { type: 'togglePlay' }
  | { type: 'toggleReverse' }
  | { type: 'setSpeed'; index: number }
  | { type: 'reset' };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'setTab':
      return state.tab === action.tab ? state : { ...state, tab: action.tab };
    case 'togglePlay':
      return { ...state, clock: { ...state.clock, playing: !state.clock.playing } };
    case 'toggleReverse':
      return { ...state, clock: { ...state.clock, reversed: !state.clock.reversed } };
    case 'setSpeed': {
      if (action.index < 0 || action.index >= SPEEDS_DAYS_PER_SEC.length) return state;
      return { ...state, clock: { ...state.clock, speedIndex: action.index } };
    }
    case 'reset':
      // Clock integration (and thus a non-zero simDays) arrives in Milestone B;
      // reset returns the clock to T+0 and stops playback, keeping the speed.
      return { ...state, clock: { ...INITIAL_CLOCK, speedIndex: state.clock.speedIndex } };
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
