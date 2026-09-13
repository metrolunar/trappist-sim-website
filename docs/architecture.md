# Architecture

A small, layered single-page app. The guiding rule is a clean separation between
**data**, **pure math**, **rendering**, and **shared state**, so the scientific
engine can be unit-tested without a DOM and the three tabs can share one clock and
one geometry pipeline.

## Layers

```
src/
  data/      Physical snapshot (cited, versioned) + derivation helpers.
  sim/       Pure functions: clock, orbits, observer geometry, projection, scale.
  render/    SVG components that draw sim output; no simulation logic of their own.
  state/     One reducer + one React context + one requestAnimationFrame loop.
  components/  App chrome (NavBar, TransportBar) and the three tab views.
  styles/    Design tokens and layout CSS (adapted from the "Industry" system).
```

### `data/` — the snapshot

- `constants.ts` — declared physical constants (AU, Earth/solar radii). Every km
  figure derives from these; nothing is hand-entered.
- `trappist.ts` — Agol et al. 2021 inputs (periods, semi-major axes, radii,
  masses, stellar radius/T_eff) with a `TRAPPIST_PROVENANCE` stamp.
- `galilean.ts` — JPL moon inputs with a separate `GALILEAN_PROVENANCE` stamp.
  The two datasets are **never merged**.
- `derive.ts` — diameter, surface gravity (g = M/R²), Earth-ratio, orbital-radius,
  and display formatters. Full precision is kept until a `format*` call rounds.
- `types.ts` — the shared record types.

### `sim/` — deterministic math (no React, no DOM)

Pure, individually unit-tested modules:

- `vec3.ts` — minimal 3D vector algebra.
- `clock.ts` — speed constants, `clampFrameDt` (caps a frame at
  `MAX_FRAME_DT_SEC = 0.05` to defuse background-tab catch-up), model-time delta,
  and the elapsed-time formatter.
- `orbit.ts` — position on a circular, coplanar orbit from period + initial phase.
- `observer.ts` — the observer's position on a planet's surface (including the
  planet radius), the local up/east/north frame, substellar mapping, target
  vectors, altitude from the local-up dot product, angular diameter
  `2·asin(R/d)`, and phase, all with clamped inverse-trig inputs and polar-
  singularity handling.
- `pickerMap.ts` — maps the polar surface-picker coordinates ↔ latitude/longitude,
  the keyboard alternative's shared source of truth.
- `projection.ts` — projects a 3D sky direction into the 2D field of view at the
  declared **40° horizontal** FOV and aspect ratio; preserves on-axis and
  off-axis apparent size.
- `scale.ts` — km/pixel for the top-down view: one shared scale across both
  systems ("Same scale") or independent, disclosed scales ("Fit each"); nice
  scale-bar rounding.
- `skyScene.ts` — assembles the full sky scene (visible bodies, ordering,
  clipping, phase) that both sky tabs render from identical geometry.

### `render/` — SVG drawing

Components consume sim output and draw; they hold no orbital math. `Orrery.tsx`
(top-down), `SkyView.tsx` (the sky), `SurfacePicker.tsx` (polar picker),
`SightMinimap.tsx` (line-of-sight overview), `Blueprint.tsx` (the framed panel),
`Placeholder.tsx`, and `useElementSize.ts` (a ResizeObserver hook so scale bars
and angular readouts stay correct on resize). SVG (not Canvas/WebGL) satisfies the
phase-one constraint while preserving apparent size and occlusion.

## State and the single clock

`state/store.ts` holds the reducer and all clock math (`tick`, `step`, `reset`,
`toggleReverse`, `setSpeed`, `setTab`, `setSurface`, `setScaleMode`).
`state/AppState.tsx` wires the reducer to one React context and owns **one**
`requestAnimationFrame` loop:

- **Single-loop guarantee** — the loop lives in one effect keyed on `playing`.
  Starting playback mounts exactly one loop; pausing or unmounting (including React
  StrictMode's dev double-invoke) cancels it in cleanup before any new loop starts,
  so loops cannot accumulate.
- **No autoplay** — initial state is paused (`playing: false`); nothing moves
  until the user presses play (also friendlier to reduced-motion users).
- **Background-resume guard** — while the tab is hidden the browser freezes
  `requestAnimationFrame`; on return, `last` was re-initialised at loop start and
  every frame delta is clamped by `clampFrameDt`, so a backgrounded tab never
  credits a large time jump. Covered by a store test (`dtSeconds: 30 → clamped`).
- **Tab persistence** — the clock and the scene selections (surface spot, look-at,
  scale mode) live in this one store, so switching tabs never resets playback or
  the chosen viewpoint. Covered by store tests.

Both sky tabs (What We Know, Speculation) render from the *same* `skyScene`
geometry at the same state; only the artwork differs.

## Determinism

Given the same model time and the same selections, output is identical every run
(no randomness, no wall-clock/date input, no network). Reloading restores the T+0
opening scene; **Reset** returns to it at any time. This is what makes the event
scene reproducible and the sim unit-testable.

## Build output

Vite produces a static bundle in `dist/`: one hashed JS chunk, one hashed CSS
file, self-hosted font files under `/assets`, and `index.html`. Content hashes are
stable across clean rebuilds of the same source (verified at Gate E). No code
splitting, no service worker, no runtime data fetch.
