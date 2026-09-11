/*
 * AppStateProvider — wires the reducer to the shared-state context. All types,
 * the reducer, and the useAppState hook live in ./store.
 */
import { useMemo, useReducer, type ReactNode } from 'react';
import { AppStateContext, INITIAL_STATE, reducer } from './store';

export function AppStateProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
