# Design audit — TRAPPIST-1 Orrery (Milestone A)

Audit of the reviewed Claude Design mockup, the control semantics, and the
science-honesty corrections this build applies. This is the visual and
behavioral reference for the standalone app shell; the scientific engine is
built and validated independently in Milestones B–C.

## 1. Design source identifier

| Field | Value |
| --- | --- |
| Claude Design project | **Trappist-1 system simulation mockup** |
| Project id | `135b87eb-fb02-4370-ad10-26daeb152e91` |
| Type / sharing | `PROJECT_TYPE_PROJECT` · org-scoped, link permission "comment" |
| Mockup source file | `TRAPPIST-1 Orrery.dc.html` (etag `1789099233109333`, 39,732 bytes) |
| Design system | "Industry" (`_ds/industry-cdfd5b34-6640-449f-868f-278c500871eb/styles.css`, etag `1789095901186112`) |
| Inspected on | 2026-09-11, via the Claude Design MCP (`list_projects` / `get_project` / `read_file`) |

The mockup is a `.dc.html` "Design Canvas" document: a bespoke, non-portable
runtime (`support.js`, `<sc-for>`/`<sc-if>`/`{{ }}` bindings, a `DCLogic`
React-like base class rendering to **HTML Canvas**). It is **not** a portable
scientific app. Per the plan, it is used as a **visual and behavioral
reference only**; its animation math is treated as unverified and is
re-derived and validated in Milestones B–C.

The MCP is a dev-time aid. `.mcp.json` is git-ignored and the deployed site has
no runtime dependency on it (verified: `dist/` contains no reference to
`anthropic`, `mcp`, `claude-design`, or any network origin).

## 2. Six PNG views accounted for

All six `design-ref/design1-*.png` references were inspected against the live
MCP source. Each maps to a shell region:

| PNG | View | Shell component |
| --- | --- | --- |
| `design1-topdown-upper.png` | Top-Down, upper | `TopDownTab` — orrery panel + Same/Fit toggle + Resonant-chains card |
| `design1-topdown-lower.png` | Top-Down, lower | `TopDownTab` — caption + two comparison tables |
| `design1-whatweknow-upper.png` | What We Know, upper | `SurfaceTab mode="known"` — location rail, sky, minimap/facts rail |
| `design1-whatweknow-lower.png` | What We Know, lower | `SurfaceTab` — picker caption, horizon, facts, "Visible right now" |
| `design1-speculation-upper.png` | Speculation, upper | `SurfaceTab mode="spec"` — identical geometry, illustrative artwork |
| `design1-speculation-lower.png` | Speculation, lower | `SurfaceTab mode="spec"` — speculative-surfaces disclaimer note |

## 3. Layout and chrome

- **Header** (`nav`): brand `TRAPPIST-1` + uppercase blue kicker `ORRERY`
  (left); three tab pills, active = filled accent with an inset box outline
  (center); star metadata `M8V ultracool dwarf / 40.7 ly · Aquarius` (right).
- **Content**: one scroll region between the pinned header and transport.
- **Transport footer** (shared, tab-independent): reset · step-back · play/pause
  · step-forward · Reverse (radio) · `SPEED` + five pills · right-aligned
  `Elapsed  T + N d  ·  N orbits of b`.
- **Panels**: the recurring "blueprint" frame — hairline border with four
  registration corner marks — wraps every visualization and card.
- **Palette / type**: light ground `#f2f2f3`, ink `#1d1f20`, steel-blue accent
  `#5980a6`; headings **Barlow Condensed**, body **Barlow**.

### Tabs

1. **Top-Down** — side-by-side orrery of TRAPPIST-1 and Jupiter's Galilean
   moons; `Same scale` / `Fit each` toggle; scale bar; caption; a
   Resonant-chains explainer card with ratio tags; below, two comparison
   tables (TRAPPIST-1 planets b–h; Galilean moons).
2. **What We Know** — three columns: (left) `You are standing on`,
   `Looking toward`, `Hemisphere` (Star-facing / Dark side), and a
   surface-picker disk; (center) `Sky from <planet>` with an honesty badge and
   FOV note, over the sky view; (right) a top-down line-of-sight minimap,
   `Measured facts`, and `Visible right now`.
3. **Speculation** — **identical geometry and layout** to What We Know; only
   the sky/surface **artwork** changes (illustrative "eyeball-planet" shading)
   and a speculative-surfaces disclaimer is added. This shared-geometry,
   artwork-only split is enforced in the shell by one `SurfaceTab` component
   parameterized by `mode`.

## 4. Control behavior (semantics resolved)

| Control | Resolved semantics | Milestone |
| --- | --- | --- |
| Play / pause | Toggles the shared clock's playback. | A (toggle) · B (integration) |
| Reset | Returns model time to **T+0** and stops playback. | A (state) · B (time) |
| Step forward / back | Fixed step of the model clock. The mockup uses ±0.05 d and does **not** pause playback. **Correction:** the plan requires a documented fixed step that **pauses** playback — the shell's step buttons are disabled pending that B implementation. | B |
| Reverse | Runs model time backward (direction sign on the integrator). | A (toggle) · B (integration) |
| Speed | Five discrete rates: **0.02 / 0.10 / 0.50 / 2 / 8 days per real second.** | A (selection) · B (integration) |
| Scale (Top-Down) | `Same scale` = one shared km/pixel for both systems; `Fit each` = independent per-system scale (must be disclosed). | B |
| You are standing on | Chooses the observer's planet (default **e**). | A (selection) · C (geometry) |
| Looking toward | Camera target: the star, another planet, or Earth; excludes the observer's own planet. | A (options) · C (projection) |
| Hemisphere | Star-facing (day) vs dark side; sets which hemisphere the picker samples. | A (toggle) · C (geometry) |
| Surface picker | Click a spot on the illuminated hemisphere → observer latitude/longitude → local up. Needs a keyboard alternative. | C |

**Clock model (reference, to be re-implemented and tested in B):** the mockup
holds a single real-valued `sim` (days) advanced by
`dt · speed · (reversed ? −1 : 1)`, with `dt` clamped to 0.05 s per frame — a
useful guard against background-resume jumps that B will preserve. `setState`
is throttled to ~0.1 s. B must additionally guarantee a single animation loop
(no duplicates) and the pausing fixed-step above.

## 5. Static vs animated vs mock behavior

- **Animated in the mockup:** orbital positions (Top-Down orrery, minimap), the
  sky view (star/planet disks, horizon, illumination, transits), and the
  elapsed clock — all driven by `sim`.
- **Interactive/static:** tab switch, scale toggle, planet/look/hemisphere
  selectors, and the surface picker (click-to-place).
- **Editorial/static copy:** the star metadata, the "two compact systems"
  caption, the resonant-chain text, and the speculative-surfaces disclaimer.
- **Mock/placeholder in this shell (Milestone A):** every visualization canvas
  and both comparison tables are rendered as labeled placeholders naming the
  milestone that implements them (see §7). No placeholder presents fabricated
  numbers as data.

## 6. Reusable assets

- **Design tokens & component classes** from the "Industry" system, adapted into
  `src/styles/tokens.css` (colors, spacing, `btn`/`seg`/`field`/`input`/`table`/
  `tag`/`card-kicker`, and the `blueprint`/`corner` frame). Credit retained in
  the file header and the README.
- **Fonts:** Barlow and Barlow Condensed (SIL Open Font License). The source
  system pulls these from Google Fonts at runtime; this build **self-hosts** them
  via `@fontsource/*` so they are bundled and the deployed site has **no font-CDN
  runtime dependency**. This is a deliberate, recorded change from the mockup.
- **Iconography:** the transport SVG glyphs (reset, step, play/pause) are small
  inline paths reproduced from the mockup.
- **Not reused:** the `.dc.html` runtime, `support.js`, and all Canvas drawing
  code — replaced by an SVG renderer (see §8).

## 7. Temporary placeholders in this shell

Each placeholder names its implementing milestone and never shows fake data:

| Placeholder | Location | Implemented in |
| --- | --- | --- |
| Scaled orrery (Same/Fit) + scale bar | Top-Down upper | B |
| TRAPPIST-1 planets comparison table | Top-Down lower | B |
| Galilean moons comparison table | Top-Down lower | B |
| Surface picker disk | Surface left rail | C |
| Sky-from-surface view | Surface center | C |
| Line-of-sight minimap | Surface right rail | C |
| Measured facts list | Surface right rail | C |
| "Visible right now" list | Surface right rail | C |
| Live clock integration + stepping | Transport | B |

## 8. Meaningful changes from the mockup (recorded)

Science corrections take precedence over the mockup; these are the deliberate
departures, with rationale:

1. **Renderer: Canvas → SVG.** The mockup draws to Canvas; phase one mandates
   React + SVG (Canvas only if justified). Disks, rings, occlusion (via draw
   order), and crisp scaling are well served by SVG, and it is more accessible
   and testable. Adopted for B/C.
2. **Honesty badge.** The mockup's What-We-Know badge reads **"Verified data
   only."** Altitude, angular size, phase, and visibility are *modeled*, not
   measured. **Applied now:** the badge reads **"Measured sizes · modeled sky."**
3. **Resonance wording.** Standardized on **"a seven-planet resonant chain"**
   (avoids over-claiming a specific superlative in body copy). Jupiter's
   **1:2:4** Laplace resonance is correctly attributed to **Io : Europa :
   Ganymede** (not Callisto) — the mockup already had this right.
4. **Fonts self-hosted** (see §6) — removes a runtime CDN dependency.
5. **Angular-size formula (for C).** The mockup computes angular size via
   `2·atan(R/d)`. The plan mandates **`2·asin(R/d)`** (true angular diameter of
   a sphere), with clamped inverse-trig inputs. To be applied in C; the two
   agree to <0.01° at these distances but `asin` is adopted for correctness.
6. **Hard-coded altitude.** The screenshot shows "alt 14°". This must be
   **derived** from local up and the substellar point, never hard-coded (C).
7. **Star facts (for B).** Adopt radius `0.1192 R_sun ≈ 82,927 km`
   (⌀ ≈ 165,855 km; the mockup's rounded ⌀166,000 km is correct) and effective
   temperature ≈ 2,566 K; deep-red artwork is illustrative, not a measured
   color. Replace any "verified"/"habitable" framing accordingly; no automatic
   habitability claim.

## 9. Unresolved questions (carried forward)

- **FOV axis (C).** The mockup labels "FOV 40°" without stating whether 40° is
  horizontal or vertical. C must declare this and use a consistent projection
  and aspect ratio.
- **Initial phases (B).** The mockup's per-body `phase` values are arbitrary
  illustrative constants. B fixes explicit, documented initial phases and
  discloses that simulated time is **not a real-date ephemeris**.
- **Earth bearing (C).** The mockup uses a single constant inertial bearing for
  Earth (`EARTH_DIR = 1.05 rad`). C must document this as an illustrative sky
  bearing, not a computed line of sight.
- **Data reconciliation (B).** The mockup's inline planet radii/masses must be
  replaced by the cited Agol et al. 2021 snapshot and JPL moon data, kept in
  separate, non-merged modules with provenance metadata.
- **License choice (E).** The code license is unresolved — to confirm with Alan
  at Milestone E, before publication.

## 10. Evidence

Production build verified locally with the MCP disconnected
(`npm run build` → `dist/`), served via `vite preview`, captured in Chrome at
1440×900. Screenshots in `docs/gate-a/`:

- `01-topdown.jpg`, `02-topdown-lower.jpg` — Top-Down upper + lower (tables,
  pinned transport).
- `03-whatweknow.jpg` — What We Know (note the "Measured sizes · modeled sky"
  badge).
- `04-speculation.jpg`, `05-speculation-lower.jpg` — Speculation (note the
  "Speculative surfaces" badge and the disclaimer).

Console: the only error observed is a Chrome **extension**-injected
message-channel warning (origin `:0:0`, no app stack); the app itself logs
nothing. `npm run typecheck`, `npm run lint` (0 warnings), and `npm test`
(9 tests) all pass.

## 11. Milestone B — data, clock, and Top-Down (implemented)

Milestone B replaces the Top-Down placeholders with the cited dataset, the shared
clock, and the animated overview. The surface tabs remain Milestone-C
placeholders.

### 11.1 Data snapshot (cited, separated, derived)

- `src/data/constants.ts` — declared conversion constants (AU, Earth radius,
  solar radius) used for every derivation.
- `src/data/trappist.ts` — Agol et al. 2021 posterior periods, semi-major axes
  (AU), radii (R⊕), and dynamical masses (M⊕); star radius `0.1192 R_sun` and
  `T_eff ≈ 2,566 K`. Provenance recorded in `TRAPPIST_PROVENANCE`.
- `src/data/galilean.ts` — JPL mean radii (`phys_par`) and orbital elements
  (`elem`) for the four moons; Jupiter mean radius. Provenance in
  `GALILEAN_PROVENANCE`. **Kept in a separate module; the two datasets are never
  merged.**
- `src/data/derive.ts` — kilometre diameters, surface gravity (`M / R²` in
  Earth g), Earth-diameter ratios, and orbital radius in km are **derived** at
  full precision; only `format*` helpers round, at display time.

**Recorded science corrections vs. the mockup (data):**
1. Galilean diameters are derived from JPL mean radii, giving Ganymede ⌀5,262 km
   (mockup 5,268), Callisto ⌀4,821 km (mockup 4,820), Io ⌀3,643 km (mockup
   3,642). The small deltas trace to source/rounding; the cited JPL radii win.
2. The Top-Down caption now shows **derived** diameters — star ⌀165,855 km,
   Jupiter ⌀139,822 km — replacing the mockup's rounded "166,000 / 139,820".
   (Both remain consistent with the plan; the precise, sourced values are used.)
3. Cross-system check: h / Callisto orbital-radius ratio computes to **4.918**
   (plan target ≈ 4.92), asserted in `src/data/data.test.ts`.

### 11.2 One shared clock

- State lives once in the app reducer (`src/state/store.ts`); a single
  `requestAnimationFrame` loop in `AppStateProvider` feeds it real-time frame
  deltas. **Single-loop guarantee:** the loop is created by one effect keyed on
  `playing`; its cleanup cancels the prior frame before any new loop starts, so
  duplicates cannot accumulate (this also absorbs React StrictMode's dev
  double-invoke). **Background-resume guard:** each frame delta is clamped to
  `MAX_FRAME_DT_SEC = 0.05 s` (`clampFrameDt`), so returning to a backgrounded
  tab never credits a large catch-up jump.
- Controls: pause/play, reverse (direction only — no time jump), reset (→ T+0,
  stops, keeps speed), and the five speeds `0.02 / 0.10 / 0.50 / 2 / 8` d/s.
- **Stepping (resolved):** the mockup stepped ±0.05 d *without* pausing; per the
  plan we adopt the same magnitude but **pause playback on a step**
  (`STEP_DAYS = 0.05`, `src/sim/clock.ts`). The step buttons, disabled in the
  shell, are now live.
- Elapsed readout and "N orbits of b" derive from `simDays` and planet b's cited
  period (`PLANET_B_PERIOD_DAYS`).

### 11.3 Top-Down overview

- `src/render/Orrery.tsx` — one SVG, fixed `viewBox`, both systems side by side.
  Orbit rings and marker angles come from the cited radii/periods and the shared
  clock. **Markers are a fixed illustrative size, deliberately unrelated to the
  physical radii** (a true-scale planet is sub-pixel here); physical radii live
  only in the data/tables.
- `src/sim/scale.ts` — `same` mode uses one identical km/unit for both systems
  (the larger system sets it); `fit` mode scales each system independently and
  the SVG discloses "independent scales". Because the whole SVG scales uniformly
  with its container, scale bars stay correct on resize with no recomputation.
- The two comparison tables (`ComparisonTables.tsx`) are generated from the data
  modules and memoised so they are skipped on every clock tick.

Resolves §9 "Initial phases" (explicit illustrative phases in the data,
disclosed as not a real-date ephemeris) and "Data reconciliation" (cited,
separated modules).

### 11.4 Milestone B evidence

`npm run typecheck`, `npm run lint` (0 warnings), `npm test` (**37 tests**), and
`npm run build` all pass; the `dist/` build contains no `anthropic` / `mcp` /
font-CDN reference. Verified in Chrome via `vite preview`: playback animates both
systems in lock-step, the clock advances and the b-orbit count updates, Same/Fit
scale bars render correctly, and the clock persists across tab switches with no
console errors. Screenshots in `docs/gate-b/`:
`01-topdown-same-scale.jpg`, `02-topdown-fit-each.jpg`.

## 12. Milestone C — observer geometry and sky (implemented)

Milestone C replaces the surface-tab placeholders with a validated 3D observer
model and a 2D sky projection, shared by both sky tabs. The engine is pure and
unit-tested; React only renders its output.

### 12.1 Coordinate frame, units, and assumptions

- Right-handed **system frame**: star at the origin, all orbits circular and
  coplanar in `z = 0`, `+z` the orbital north pole. Units are kilometres; angles
  stay in radians until a formatter rounds them (`src/sim/observer.ts`).
- **Tidal lock + zero obliquity:** each planet keeps one face to the star (fixed
  substellar point) and spins about `+z`, so its equator lies in the orbital
  plane. Disclosed in the UI as a modelled sky, not a real-date ephemeris.
- **Surface spot** = (latitude φ from the equator, longitude λ east of the
  substellar meridian). Local up
  `= cosφcosλ·ŝ + cosφsinλ·ê₀ + sinφ·ẑ` (ŝ = substellar dir, ê₀ = NORTH×ŝ);
  the observer stands at `planetCentre + R·up`.

### 12.2 Derived sky quantities (not hard-coded)

- **Altitude** = `asin(dir·up)` — derived from local up and the true body
  direction, never from latitude. Resolves §8.6: the screenshot's "alt 14°" is
  gone; a lat-14° substellar-meridian spot yields a ~76°, not 14°, star altitude
  (`observer.test.ts`).
- **Angular diameter** = `2·asin(R/d)` with the ratio clamped to [0,1]
  (`angularRadius`) — adopts §8.5's `asin` over the mockup's `atan`.
- **Phase** from star–body–observer geometry: `illum = (1+cos α)/2`, `α` via a
  clamped `acos`.
- **Below-horizon / partial clipping:** a body is visible when
  `alt + angRadius > 0`; fully clear when `alt − angRadius > 0`. At the geometric
  terminator the star centre sits a fraction of a degree **below** the horizon
  from the finite surface offset, and only its upper limb shows — verified.
- **Polar singularity** handled: at |φ| → 90° a stable tangent basis is derived
  from the substellar reference instead of the collapsed NORTH projection.

### 12.3 Gate C angular fixture (independently recomputed)

Constructed c-between-star-and-e alignment, observer at e's substellar surface
(`observer.test.ts`), recomputed from the adopted constants:

| Quantity | Computed | Draft baseline |
| --- | --- | --- |
| Star angular diameter | 2.175° | ≈ 2.175° |
| Planet c angular diameter | 0.399° | ≈ 0.400° |
| Ratio c / star | 0.184 | ≈ 0.184 |

c is at the zenith, nearer than the star, and back-lit (0 % illuminated) — i.e.
transiting. Not a dated predicted event.

### 12.4 Projection (declared)

- **FOV is horizontal:** the panel spans 40° of azimuth across its pixel width;
  the vertical FOV follows from the aspect ratio (`verticalFovRad`), so the
  projection is isotropic and disks stay circular on resize (resolves §9 "FOV
  axis"). `src/sim/projection.ts`.
- **Gnomonic** projection: great circles (the horizon) map to straight lines; an
  on-axis disk projects to radius `f·tan(ρ)`, matched to an independent fixture
  within one pixel (`projection.test.ts`). The camera keeps the horizon level
  (camera-up = world up minus its boresight component), with a fallback near the
  zenith/nadir. Directions behind the image plane are reported unprojectable.
- Layer order enforces the science: sky → bodies far→near (nearer disks occult
  farther, e.g. transits) → **ground drawn on top** (clips disks dipping below
  the horizon) → labels + a stroke-only selection ring, which never enlarge an
  occluding disk. Occlusion is by physical disk radius only.

### 12.5 Controls, picker, keyboard

- Standing-on / looking-toward / star-facing–dark-side selectors; the look-at
  list **excludes the observer's own planet**.
- **Surface picker** (`SurfacePicker.tsx`): an orthographic hemisphere — day
  from the star (centre = substellar), night from the far side
  (centre = antistellar), north up. Distance from centre is the angle from the
  sub-point, so the rim is the terminator. *Departure from the mockup, recorded:*
  the mockup labelled "substellar" at the top; here the sub-point is the disk
  **centre**, which makes "distance from centre = angle from the star" literally
  true. Coordinate math is the pure, round-trip-tested `pickerMap.ts`.
- **Keyboard alternative:** latitude and longitude range sliders drive the same
  spot as the pointer; the hemisphere toggle mirrors the spot across the
  terminator, preserving latitude.

### 12.6 Shared geometry, honesty labelling

- One pure `buildScene` (`src/sim/skyScene.ts`) feeds the sky, the minimap sight
  line, the measured-facts list, and "Visible right now" — they cannot disagree,
  and empty visibility renders an explicit deep-night message (no stale values).
- **What We Know and Speculation call it with identical inputs** and share the
  React instance, so geometry is identical at identical state; only the artwork
  differs (neutral measured disks vs. illustrative eyeball-planet tints).
- Labels: measured inputs (size, gravity, period, distance) vs. **modeled**
  altitude/angular-size/phase/visibility (tagged in the facts list) vs.
  speculative surfaces (Speculation disclaimer). Badge remains "Measured sizes ·
  modeled sky".
- **Earth (resolves §9 "Earth bearing"):** kept as a selectable target but drawn
  as an unresolved point at a fixed illustrative bearing (`EARTH_BEARING_RAD =
  1.05`, from the mockup's `EARTH_DIR`), explicitly labelled "illustrative
  bearing (not a computed line of sight)".

### 12.7 Milestone C evidence

`npm run typecheck`, `npm run lint` (0 warnings), `npm test` (**82 tests**,
+45 for C across `vec3`, `observer`, `projection`, `pickerMap`, `skyScene`), and
`npm run build` all pass. Verified in Chrome via `vite preview` (production build,
1440×900) with no app console errors (only the known Chrome-extension
message-channel warning at origin `:0:0`). Reproducible paused scenes at T+0 in
`docs/gate-c/`:

- `01-whatweknow-e-sky.jpg` — sky from e: the red dwarf low over the horizon
  (star ⌀ 2.17°, alt 8°), ground, facts, minimap, and visibility.
- `02-speculation-e-shared-geometry.jpg` — Speculation at the same state:
  identical geometry, illustrative picker/sky artwork.
- `03-whatweknow-dark-side.jpg` — night hemisphere; the star is 8° below the
  horizon and the sky is deep night.
- `04-selection-ring-planet-g.png` — looking toward planet G: a physically small
  disk with a stroke-only selection ring that does not enlarge it.
- `05-below-horizon-target.jpg` — looking toward a below-horizon planet: the view
  is correctly all ground.

