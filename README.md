# TRAPPIST-1 Orrery

An educational, deterministic orrery of the **TRAPPIST-1** planetary system —
its seven worlds compared with Jupiter's Galilean moons, and the sky as it would
appear from each planet's surface. Built as a capability demonstration.

> **Educational model, not an ephemeris.** Orbits are treated as circular and
> coplanar with synchronous rotation and explicit initial phases. Simulated time
> is **not** a real-date ephemeris. Sizes and periods are measured, sourced
> values; sky geometry (altitude, angular size, phase, visibility) is *modeled*.
> Speculation-tab surfaces are illustrative and not confirmed by observation.

## Status

Milestone **A** (design audit + standalone three-tab shell) is complete. The
scientific engine and interactive visualizations land in later milestones:

| Milestone | Scope |
| --- | --- |
| **A** ✅ | Design audit; three-tab responsive shell; separated data/sim/render/controls layers; production build. |
| B | Sourced dataset + shared deterministic clock + animated Top-Down orrery and comparison tables. |
| C | Observer geometry and the sky-from-surface experience (What We Know + Speculation). |
| D | AWS S3 + CloudFront hosting definition. |
| E | Release candidate: cross-browser, accessibility, docs, license, offline fallback. |
| F | Publish, verify, and rehearse rollback. |

The three tabs render today; every not-yet-built visualization and data table
is a **labeled placeholder** naming the milestone that implements it (see
`docs/design-audit.md`). No placeholder presents fabricated data as real.

## Tech

React 18 · TypeScript · Vite 5 · **SVG** rendering (no Three.js / WebGL, per the
phase-one constraint). The deployed site is a static bundle with **no runtime
dependency** on any AI/MCP or live-data service, and self-hosted fonts (no
font-CDN dependency).

## Requirements

- **Node ≥ 18.18** (see `.nvmrc`; developed on 18.18.0). npm.

## Commands

```bash
npm install       # install dependencies (lockfile committed)
npm run dev        # start the Vite dev server
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build locally
npm run typecheck  # tsc --noEmit
npm run lint       # eslint (0 warnings allowed)
npm test           # run the Vitest suite once
```

## Architecture

Separation of concerns is established up front so later milestones plug in
cleanly:

```
src/
  data/     Physical-data types and (Milestone B) the cited, versioned snapshot.
  sim/      Pure simulation math — the shared clock and geometry (no React, no DOM).
  render/   Drawing primitives (Blueprint frame, Placeholder; SVG renderers in B/C).
  state/    One shared-state boundary (active tab + the shared clock/transport).
  components/  Chrome (NavBar, TransportBar) and the three tab views.
  styles/   Design tokens (adapted from the "Industry" design system) and layout.
```

All three tabs read one clock via a single React context, so switching tabs
never resets playback. `sim/` holds the deterministic math and is unit-tested
independently of the UI.

## Credits and sources

- **Design** — adapted from the reviewed Claude Design mockup *"Trappist-1
  system simulation mockup"* and its "Industry" design system (tokens, component
  classes, blueprint frame). See `docs/design-audit.md`.
- **Fonts** — [Barlow](https://fonts.google.com/specimen/Barlow) and
  [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) by
  Jeremy Tribby, SIL Open Font License 1.1; self-hosted via `@fontsource`.
- **Science provenance** (applied from Milestone B): physical/orbital inputs
  from [Agol et al. 2021](https://arxiv.org/html/2010.01074v2) for TRAPPIST-1;
  [JPL](https://ssd.jpl.nasa.gov/sats/phys_par/) physical parameters and
  [orbital elements](https://ssd.jpl.nasa.gov/sats/elem/) for the Galilean
  moons, cited separately.

## Notes / limitations

- Step-forward/back in the transport are disabled in this shell; the documented,
  playback-pausing fixed step is implemented in Milestone B.
- `npm audit` reports advisories only in **dev tooling** (Vite dev server /
  esbuild / Vitest) — none of which ship in the production `dist` bundle. A
  toolchain bump is scheduled for the Milestone E release review.
- Full mobile-device, 200%-zoom, keyboard-path, and reduced-motion evidence is
  captured at Milestone E per the plan.

The code license is to be confirmed at Milestone E, before publication.
