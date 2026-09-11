/*
 * AppStateProvider — wires the reducer to the shared-state context and owns the
 * single animation loop that advances the shared clock. All types, the reducer,
 * and the useAppState hook live in ./store.
 *
 * Single-loop guarantee: the requestAnimationFrame loop is created by one effect
 * keyed on `playing`. Starting playback mounts exactly one loop; pausing (or
 * unmounting, including React StrictMode's dev double-invoke) cancels it in the
 * cleanup before any new loop starts — so duplicate loops cannot accumulate.
 *
 * Background-resume guard: `last` is re-initialised whenever the loop (re)starts,
 * and each frame's delta is clamped in the reducer (see clampFrameDt), so
 * returning to a backgrounded tab never credits a large catch-up jump.
 */
import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { AppStateContext, INITIAL_STATE, reducer } from './store';

export function AppStateProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const playing = state.clock.playing;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number): void => {
      dispatch({ type: 'tick', dtSeconds: (now - last) / 1000 });
      last = now;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
