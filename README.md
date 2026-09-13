# TRAPPIST-1 Orrery

An educational, deterministic orrery of the **TRAPPIST-1** planetary system —
its seven worlds compared with Jupiter's Galilean moons, and the sky as it would
appear from each planet's surface. Built as a capability demonstration for the
NASA LIFT event.

> **Educational model, not an ephemeris.** Orbits are treated as circular and
> coplanar with synchronous rotation and explicit initial phases. Simulated time
> is **not** a real-date ephemeris. Sizes and periods are measured, sourced
> values; sky geometry (altitude, angular size, phase, visibility) is *modeled*.
> Speculation-tab surfaces are illustrative and not confirmed by observation.

## What it does

Three tabs share one clock and one geometry engine:

| Tab | Shows |
| --- | --- |
| **Top-Down** | Both systems from above, at one shared km/pixel ("Same scale") or independently fit ("Fit each"), with animated orbits, resonant-chain callouts, and derived comparison tables. |
| **What We Know** | The sky from a chosen spot on a chosen planet — the star and other worlds at their modeled altitude, angular size, phase, and visibility, with measured facts labeled apart from modeled quantities. |
| **Speculation** | The identical geometry as *What We Know*, with illustrative surface artwork only — labeled "Speculative surfaces". |

All controls are live: play / pause / reverse, a documented playback-pausing step
(±0.05 d), reset to T+0, five speeds (0.02 / 0.10 / 0.50 / 2 / 8 d/s), scale mode,
the "standing on / looking toward / hemisphere" selectors, the polar surface
picker, and a keyboard-operable latitude/longitude alternative to the picker.

## Status — release candidate (Milestone E)

Milestones **A–E complete**; the site is a reviewed release candidate awaiting
the Gate-F publish.

| Milestone | Scope | State |
| --- | --- | --- |
| **A** | Design audit; three-tab responsive shell; separated data/sim/render/state layers; production build. | ✅ |
| **B** | Sourced dataset + shared deterministic clock + animated Top-Down orrery and comparison tables. | ✅ |
| **C** | Observer geometry and the sky-from-surface experience (What We Know + Speculation). | ✅ |
| **D** | AWS S3 + CloudFront hosting definition (CDK). | ✅ (defined; cert/DNS cutover is F) |
| **E** | Release candidate: cross-browser + accessibility testing, docs, license, offline fallback, CI. | ✅ (this milestone) |
| **F** | Publish to `https://trappist.lewalabs.com`, verify, and rehearse rollback. | ⏳ |

**Scope delivered: full.** No control was reduced or stubbed for the event; the
deadline-fallback plan in `04-trappist-plan-final.md` was not needed. See
`docs/gate-e/test-evidence.md` for the acceptance-matrix results and the small
number of coverage gaps that must be closed on the demo laptop.

## Tech

React 18 · TypeScript · Vite 5 · **SVG** rendering (no Three.js / WebGL, per the
phase-one constraint). The deployed site is a static bundle with **no runtime
dependency** on any AI/MCP or live-data service (the app source makes zero network
calls), and self-hosted fonts (no font-CDN dependency). Geometry uses 3D vectors
projected to 2D for drawing; apparent sizes and occlusion are preserved.

See `docs/architecture.md` for the module layout and `docs/science.md` for the
data provenance, constants, and modeling assumptions.

## Requirements

- **Node ≥ 18.18** and **< 23** (see `.nvmrc` and `package.json` `engines`;
  developed on 18.18.0). npm.

## Commands

```bash
npm install        # install dependencies (lockfile committed)
npm run dev        # start the Vite dev server
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build locally (see "Run offline" below)
npm run typecheck  # tsc --noEmit
npm run lint       # eslint (0 warnings allowed)
npm test           # run the Vitest suite once (98 tests)
```

### Run offline / local fallback

The build is fully self-contained — once built it needs no network. To run it
locally with no internet connection, serve the `dist/` folder over any static
HTTP server (the app uses absolute `/assets/…` paths, so it must be *served*, not
opened as a `file://` URL):

```bash
npm run build
npm run preview          # → http://localhost:4173  (Vite's static preview)
# or any static server, e.g.:  npx --offline sirv-cli dist --single
```

This is the fallback demo path if the hosted site is unreachable at the event —
see `docs/event-walkthrough.md`.

## Architecture (short)

```
src/
  data/     Cited, versioned physical snapshot + derivation helpers (no rounding until display).
  sim/      Pure simulation math — shared clock, orbits, observer geometry, projection (no React/DOM).
  render/   SVG renderers (orrery, sky view, surface picker, minimap) + the blueprint frame.
  state/    One shared-state boundary: the reducer owns clock math; one rAF loop advances it.
  components/  Chrome (NavBar, TransportBar) and the three tab views.
  styles/   Design tokens (adapted from the "Industry" design system) and layout.
```

All three tabs read one clock via a single React context, so switching tabs never
resets playback. `sim/` holds the deterministic math and is unit-tested
independently of the UI. Full detail in `docs/architecture.md`.

## Science provenance and sources

Physical inputs are bundled, cited, and version-stamped; the two comparison
datasets are kept separate and never merged. Full treatment in `docs/science.md`.

- **TRAPPIST-1** — periods, semi-major axes, radii, masses, stellar radius
  (0.1192 R☉ ≈ ⌀165,855 km) and T_eff (~2,566 K):
  [Agol, Dorn, Grimm et al. 2021 (PSJ 2:1)](https://arxiv.org/html/2010.01074v2).
- **Galilean moons** — physical radii from
  [JPL SSD physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/); orbital
  elements from [JPL SSD orbital elements](https://ssd.jpl.nasa.gov/sats/elem/),
  cited separately.

The in-app badge reads **"Measured sizes · modeled sky"** — measured quantities
and modeled/derived quantities are labeled apart, and illustrative
skies/surfaces are never presented as detections. TRAPPIST-1 is described as
"a seven-planet resonant chain"; Jupiter's 1:2:4 Laplace resonance is attributed
to Io / Europa / Ganymede.

## Deployment

Static hosting on AWS S3 (private REST origin, Block Public Access) behind
CloudFront with Origin Access Control and an ACM certificate in `us-east-1`.
Infrastructure is defined as an AWS CDK app (`infra/`); the exact build, plan,
deploy, verify, and rollback runbook is in `docs/deployment.md`. Fingerprinted
assets are immutable/long-cache; `index.html` is short-lived. The production
cutover to `https://trappist.lewalabs.com` happens at Gate F.

## Credits and asset rights

- **Design** — adapted from the reviewed Claude Design mockup *"TRAPPIST-1
  Orrery"* and its "Industry" design system (tokens, component classes, blueprint
  frame). See `docs/design-audit.md`. Scientific values were rebuilt and, where
  the mockup was wrong, corrected (recorded in `docs/science.md` and the data
  modules).
- **Fonts** — [Barlow](https://fonts.google.com/specimen/Barlow) and
  [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) by
  Jeremy Tribby, SIL Open Font License 1.1; self-hosted via `@fontsource` (no
  CDN). The OFL permits bundling and redistribution.
- **Runtime libraries** — React and React-DOM (MIT); build/test toolchain (Vite,
  TypeScript, ESLint, Vitest) per their own licenses in `package.json`.
- **Science data** — public-source, cited above; no proprietary datasets bundled.

## Limitations

- Deterministic **circular, coplanar** model with assumed **synchronous
  rotation** and illustrative initial phases — not eccentric, not an ephemeris,
  no real-date alignment.
- Colors and surfaces are illustrative (the star's deep red is not a measured
  visual color); Speculation surfaces are not observations.
- No N-body integration, live research feed, or runtime AI/MCP dependency.
- Cross-browser/zoom/mobile verification notes and remaining demo-laptop checks
  are recorded in `docs/gate-e/test-evidence.md`.

## License

**Proprietary — © 2026 Lewa Labs, all rights reserved.** The source is publicly
visible for the demonstration only; no reuse rights are granted. See
[`LICENSE`](LICENSE). Third-party components (fonts, libraries) and the cited
public science data are under their own upstream licenses, as noted above.
