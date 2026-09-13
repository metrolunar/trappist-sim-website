# Event walkthrough & demo runbook

A short, reproducible guided tour for the NASA LIFT event, plus the deterministic
scene, the reset path, and the offline fallback. Target: ~3–4 minutes.

## Before you present

- Open the site in a **foregrounded** browser tab on the demo laptop. The clock
  only advances while the tab is visible (a deliberate background-pause guard), so
  keep the tab in front — don't run the demo from a background/minimized window.
- Confirm the opening scene (below). If anything looks off, press **Reset** or
  reload — both return to the exact T+0 scene.
- Have the offline fallback ready (see the last section) in case the network or
  the hosted site is unavailable.

## The deterministic opening scene (T+0)

A reload (or Reset) always produces the same starting frame — no date, no
randomness, no network:

- Tab: **Top-Down**, **Same scale**, **paused** at **T + 0.00 d**, speed 0.50 d/s.
- Sky tabs open **standing on TRAPPIST-1 e**, **looking toward the star**,
  **star-facing**, latitude 6°, longitude 82° from substellar. The star reads
  **⌀ 2.17° · alt 8°**.

This is the scene to rehearse against and to return to between runs.

## Guided tour

1. **Top-Down — "two compact systems, same scale."** Point out that the whole
   TRAPPIST-1 system (seven worlds) is drawn at the *same km/pixel* as Jupiter's
   Galilean moons — it would fit inside Jupiter's moon system's neighborhood. Note
   the star is only about Jupiter's size (⌀ 165,855 km vs 139,822 km).
2. **Press Play.** Orbits animate on the adopted periods. Bump the speed to
   **2 d/s** or **8 d/s** to show the inner worlds racing; the elapsed readout and
   "orbits of b" count advance. **Reverse** runs it backward. Use the **step**
   buttons (±0.05 d) for a frame-accurate pause. Toggle **Fit each** to show each
   system rescaled independently (the label discloses the separate scales).
3. **Resonant chains.** Call out the seven-planet resonant chain (b–c 8:5 … g–h
   3:2) and Jupiter's 1:2:4 Laplace resonance (Io/Europa/Ganymede).
4. **Comparison tables (scroll down).** Diameters, periods, gravity — derived from
   cited data, measured values labeled apart from Earth-ratios.
5. **What We Know — the sky from planet e.** The star hangs low (alt 8°) and large
   (⌀ 2.17°, ≈4.1× our Sun's apparent size). Read the **MEASURED FACTS** panel and
   note that modeled quantities are labeled "MODELED". Drag the **surface picker**
   (or use the **Latitude/Longitude sliders** — the keyboard path) to move the
   viewpoint; altitude and the sky recompute live. Switch to **Dark side** to show
   the star drop below the horizon ("Star is below the horizon").
6. **Speculation — same sky, illustrative surfaces.** Switch tabs: the geometry is
   *identical* (same star size, altitude, positions) — only the artwork changes,
   badged **"Speculative surfaces."** Emphasize: illustrative, not a detection, no
   habitability claim.
7. **Close on the badge:** *"Measured sizes · modeled sky."* Everything sized from
   published data; the sky is a transparent model, not an ephemeris.

## Reset path

- **Reset** button (transport, far left): clock → T + 0.00 d, playback paused.
  Scene selections (planet, look-at, hemisphere) are kept.
- **Reload** the page: full return to the deterministic opening scene above,
  including default planet e / star / star-facing.

Either is safe to do live at any moment.

## Offline / local fallback

The build is fully self-contained (no network at runtime). If the hosted site is
unreachable:

```bash
npm run build      # if dist/ isn't already present
npm run preview    # → http://localhost:4173
```

Then present from `http://localhost:4173`. Any static file server works too
(e.g. `npx --offline sirv-cli dist --single`); the app must be **served**, not
opened as a `file://` path, because it references absolute `/assets/…` URLs. All
fonts and data are bundled, so this runs with the network disconnected.
