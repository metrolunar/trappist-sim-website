# Gate E — test evidence

Release-candidate verification for the TRAPPIST-1 Orrery.

- **Base commit:** `2e96ae3` (branch `milestone-e-release`), clean tree at test time.
- **Environment:** macOS (Darwin 25.5.0), Node 18.18.0. Browser testing against the
  **production build** served by `vite preview` (`dist/`, no dev server), in Chrome
  via automation at a ~1403 CSS-px viewport.
- **Screenshots (this folder):** `01-topdown-t0`, `02-whatweknow-e-sky-t0`,
  `03-speculation-e-shared-geometry-t0`, `04-topdown-200pct-zoom`.

## Automated checks (all green)

| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | Pass |
| Lint | `npm run lint` (`--max-warnings 0`) | Pass, 0 warnings |
| Unit tests | `npm test` | **98 passed** across 12 files |
| Production build | `npm run build` | Pass — `dist/` 640 KB; JS 179 KB (gzip 58), CSS 20 KB (gzip 3.9); fingerprinted assets |
| Clean-checkout build | `git archive HEAD` → `npm ci && npm run build` | Pass — **byte-identical asset hashes** (`index-By-qXXN-.js`, `index-CSFNzz63.css`) ⇒ reproducible |

Test coverage spans the sim layer (vec3, clock, orbit, observer, projection,
scale, skyScene, pickerMap), data derivation, the state reducer, and the app/sky
components — including the C-gate angular fixture and the background-resume clamp.

## E — usability (production-build browser evidence)

| Criterion | Evidence | Result |
| --- | --- | --- |
| All three tabs, upper + lower content | Top-Down, What We Know, Speculation all render; comparison tables populate through the last row (**Callisto**) and are reachable via the content scroll region | ✅ |
| No console errors | **Zero** console messages/exceptions across the full session (loads, tab switches, keyboard, zoom, dark side) | ✅ |
| Tab switches don't reset playback | Clock held **T+0.25 d / 0.2 orbits of b** across Top-Down → What We Know → Speculation | ✅ |
| No autoplay | Initial state `playing: false`; nothing moves until Play is pressed | ✅ |
| No background-resume jump | Backgrounded tab freezes `requestAnimationFrame` (observed: clock holds at T+0 while `document.hidden`); on resume `clampFrameDt` caps a frame at 0.05 s. Store test asserts `dtSeconds: 30 → clamped`. Single-loop effect prevents duplicate loops | ✅ |
| Deterministic stepping | 5 × step-forward (0.05 d) → **T+0.25 d**; planet markers moved | ✅ |
| Keyboard controls | Latitude slider focus + Arrow keys: 6° → 26°, label updated, star altitude recomputed 8° → 7° live | ✅ |
| Keyboard/focus/picker alternative | Lat/Lon **range sliders** are the arrow-key alternative to the polar picker; tablist uses roving `tabindex`; all inputs have accessible names via associated `<label>`s (standing-on, looking-toward, hemisphere radios, speeds) | ✅ |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` disables CSS animations/transitions; combined with no-autoplay, the page is still on load | ✅ (see gaps for rAF-under-play) |
| 200% zoom | CSS-`zoom:2` proxy on Top-Down: content scales cleanly, **no clipping, no overlap, no horizontal scroll** (`scrollWidth == clientWidth`). See `04-topdown-200pct-zoom.jpg` | ✅ (proxy; see gaps) |
| No fixed-bar obstruction | Transport bar is a **static flex sibling** at the bottom of a full-height shell — not an overlay; the content area scrolls internally above it, so it cannot obscure content | ✅ |

## E — source / demo

| Criterion | Evidence | Result |
| --- | --- | --- |
| Reproducible clean build | Byte-identical hashes from `git archive HEAD` build (above) | ✅ |
| No runtime MCP/live-data dependency | App source has **zero** `fetch`/XHR/WebSocket/dynamic-import/`navigator` calls. Bundle's only external strings are the **citation URLs** (arxiv, JPL — rendered as links) and a React error-decoder string; the one `fetch(` is Vite's same-origin module-preload polyfill | ✅ |
| Offline / local fallback | Fully self-contained; runs from `npm run preview` (or any static server) with the network disconnected. Fonts self-hosted under `/assets`. Documented in `docs/event-walkthrough.md` | ✅ |
| License / credits | Proprietary — © 2026 Lewa Labs (`LICENSE`); third-party fonts (OFL 1.1) and libraries credited in `README.md`; public-source science cited in `docs/science.md` | ✅ |
| Public-history / secrets review | No workstation paths, emails, or credential patterns in tracked files or `dist/`. Private files (`.mcp.json`, planning notes, `design-ref/`, `_planning/`) are gitignored and untracked. See "Release hygiene" below | ✅ |
| Documented limitations | `README.md` §Limitations; `docs/science.md`; this file's Coverage gaps | ✅ |
| Event walkthrough | `docs/event-walkthrough.md` — tour, deterministic scene, reset path, offline fallback | ✅ |

## Science honesty (spot-checked live)

- Badge **"Measured sizes · modeled sky"**; modeled quantities labeled "MODELED"
  apart from measured facts.
- Star **⌀ 2.17°** at e's substellar view (C-gate fixture ≈ 2.175°); altitude
  **derived** from local-up geometry (the mockup's hard-coded 14° is gone).
- FOV **declared "40° horizontal."**
- Dark side: **"Star is below the horizon (−7°)"**, picker flips to ANTISTELLAR /
  night hemisphere, facts recompute (no stale values), other planets still
  computed independently.
- Speculation renders **identical geometry** to What We Know at the same state
  (2.17° / alt 8° / lat 6° / lon 82°, same minimap and facts); only artwork
  differs, badged **"Speculative surfaces."**
- Resonance copy: "a seven-planet resonant chain"; Jupiter 1:2:4 = Io/Europa/Ganymede.

## Release hygiene

- Secrets/paths/emails: none found in tracked files or `dist/`.
- Private/dev files (`.mcp.json`, `04-/05-*.md` plans, `design-ref/`, `_planning/`)
  are gitignored and not tracked.
- **Known, accepted exposure:** the AWS account ID `280415439178` appears in the
  deployment docs *and* as an intentional, Gate-D-reviewed deploy-target pin in
  `infra/bin/trappist-site.ts`, `infra/cdk.json`, and `scripts/lib.sh`. Account IDs
  are not secrets; left as-is by decision (see release notes). Any change to that
  pin is a separate, independently reviewed infra change.

## Coverage gaps — verify on the demo laptop / real browsers

These could **not** be fully exercised in the automated (backgrounded, fixed-
viewport) browser and must be confirmed on the actual demo laptop before the
event:

1. **Live animation smoothness / material-animation jank.** A backgrounded
   automation tab freezes `requestAnimationFrame`, so running orbital animation and
   any surface/material CSS animation could not be observed in motion. The clock,
   orbit, and render pipeline were verified deterministically via the step control
   and unit tests, but **visual smoothness/jank must be watched on the foreground
   demo laptop** at 2 d/s and 8 d/s.
2. **True device-width mobile reflow (< 720 px breakpoint).** The automation
   viewport stayed ~1403 px regardless of window resize, so the phone layout was
   not rendered. The `@media (max-width: 720px)` rule exists; **verify at real
   phone width** on the laptop's responsive/device mode.
3. **Real browser page-zoom to 200%** (Cmd/Ctrl +). Verified via a CSS-`zoom`
   proxy only; confirm with the browser's own zoom.
4. **Real Safari (WebKit).** Only Chrome was available in this environment.
   **Test on real Safari** on the demo laptop and distinguish it from automated
   WebKit; check fonts, SVG rendering, and the sky gradients.
5. **Long-run repeated background/resume cycles** — tab away and back several times
   over minutes and confirm no drift or duplicate motion (guard is code-verified;
   confirm behaviorally on the laptop).
