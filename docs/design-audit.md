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
