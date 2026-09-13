# Science notes

What is measured, what is modeled, where the numbers come from, and what the model
deliberately does **not** claim. Values live at full precision in `src/data/` and
`src/sim/`; only display rounds.

## Provenance

Two datasets, cited separately and **never merged**:

| System | Source | Adopted inputs | Reviewed |
| --- | --- | --- | --- |
| TRAPPIST-1 | [Agol, Dorn, Grimm et al. 2021, PSJ 2:1](https://arxiv.org/html/2010.01074v2) | Orbital periods, semi-major axes (AU), planet radii (R⊕), dynamical masses (M⊕); stellar radius 0.1192 R☉ and T_eff ≈ 2,566 K | 2026-09-11 |
| Galilean moons | JPL SSD — [physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) + [orbital elements](https://ssd.jpl.nasa.gov/sats/elem/) | Mean radii; mean semi-major axes and periods | 2026-09-11 |

Each dataset carries a `DataProvenance` stamp (source, URL, version, review date)
in its module (`src/data/trappist.ts`, `src/data/galilean.ts`).

## Declared constants

From `src/data/constants.ts` — every kilometre figure derives from these:

- AU = 149,597,870.7 km (IAU 2012 exact)
- Earth mean radius = 6,371.0 km (⌀ 12,742 km)
- Solar radius = 695,700 km (IAU 2015 nominal)

## Derived, not tabulated

`src/data/derive.ts` computes from the cited inputs:

- **Diameter (km)** = 2 · radius.
- **Surface gravity (g)** = M / R² with M, R in Earth units (a multiple of Earth
  surface gravity — labeled as an Earth ratio).
- **Diameter in Earth diameters** — labeled explicitly as an Earth-relative ratio.
- **Orbital radius (km)** — AU · AU_KM for planets, direct km for moons.

## The star

- Radius 0.1192 R☉ ≈ **82,927 km**, so **⌀ ≈ 165,855 km**. The mockup's rounded
  166,000 km is correct; the app carries the precise value and rounds for display.
- Effective temperature ≈ **2,566 K**. The deep-red artwork is **illustrative**,
  not a claim of measured visual color.
- The in-app badge reads **"Measured sizes · modeled sky"** (replacing the
  mockup's "Verified data only").

## The model — assumptions, stated plainly

- **Circular, coplanar** orbits; **synchronous rotation** assumed; **explicit,
  illustrative initial phases** chosen only for a legible T+0 frame — they carry
  no observational meaning.
- Simulated time is **not a real-date ephemeris**; there is no alignment to any
  actual date or transit.
- **Altitude, angular size, phase, and visibility are calculated** quantities,
  labeled "MODELED" in the UI and kept apart from the measured sizes/periods.

## Observer geometry (sky-from-surface)

From `src/sim/observer.ts` and `projection.ts`:

- The observer sits on the planet's surface (the planet radius is included, so the
  finite surface offset shifts the horizon slightly — the terminator sits *near*,
  not exactly at, the geometric horizon).
- **Latitude is not stellar altitude.** Altitude is derived from the local-up
  vector and the substellar point, never hard-coded (the mockup's 14° was
  discarded).
- Angular diameter = **2·asin(R / d)**; inverse-trig inputs are clamped.
- Field of view is declared **40° horizontal**; the projection keeps a consistent
  aspect ratio and preserves on-axis and off-axis apparent size. Below-horizon
  targets are handled explicitly (e.g. "Star is below the horizon").
- The observer's own planet is excluded as a sky target.

### Reproducible angular fixture (Gate C)

With planet c constructed between the star and planet e, and the observer at e's
substellar surface point, the adopted constants give the star ≈ **2.175°**, c ≈
**0.400°**, ratio ≈ **0.184**. Recomputed independently from the constants above
and covered by `src/sim/*.test.ts`. This is a geometric fixture, **not** a dated
predicted event.

## Claims discipline

- TRAPPIST-1 is described as **"a seven-planet resonant chain"** — consecutive
  pairs are near simple ratios (b–c 8:5, c–d 5:3, d–e 3:2, e–f 3:2, f–g 4:3,
  g–h 3:2). No single-superlative claim.
- Jupiter's **1:2:4 Laplace resonance** is attributed to **Io / Europa /
  Ganymede** (not Callisto).
- Illustrative skies, oceans, and surfaces (Speculation) are **not detections**,
  and the app makes **no automatic habitability claim**.

## Recorded corrections vs. the mockup

The mockup was reference for layout/style only; scientific values were rebuilt.
Meaningful numeric corrections (from `src/data/galilean.ts`, derived from JPL mean
radii rather than the mockup's rounded figures):

| Body | This app (⌀) | Mockup showed |
| --- | --- | --- |
| Ganymede | 5,262 km | 5,268 km |
| Callisto | 4,821 km | 4,820 km |
| Io | 3,643 km | 3,642 km |

Star diameter (166,000 km) and Jupiter diameter (139,822 km) matched the mockup
and were retained at precision.
