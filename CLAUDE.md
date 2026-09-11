# TRAPPIST-1 phase-one — project instructions

Persistent context for Claude Code. The full spec and execution prompts are in
`04-trappist-plan-final.md` (read it before each milestone). Run one milestone (A–F) at a
time; pause for OpenAI Codex/Astra review before every commit. This file restates the
durable guardrails so they survive a session restart or compaction.

## Mission
Build the TRAPPIST-1 demonstration website — a capability demo for NASA prime contractors,
for the NASA LIFT event on **September 15, 2026** (rehearsal/freeze **September 14**).
Implementation: Claude Code with the requested **Opus 4.8** — confirm the active model; do
not invent CLI model IDs or silently substitute.

## Targets
- Claude Design MCP project: approximately "Trappist-1 system simulation mockup".
- Git remote: `git@github.com:metrolunar/trappist-sim-website.git`.
- Public site: `https://trappist.lewalabs.com`, on AWS S3/CloudFront.

## Design source
The reviewed design is a **2D visual mockup, not a portable scientific app.** Use its
layout, styling, controls, and licensed assets as reference (live MCP design + the six
`design1-*.png` files). **Build and validate the scientific engine yourself.** Treat any
mockup animation code as unverified reference — do not assume its math is correct.
**Science corrections take precedence over incorrect mockup values;** record meaningful
visual changes.

## Tech constraints
- **React + TypeScript + Vite + SVG** (Canvas only if justified). **No Three.js, React Three
  Fiber, or WebGL in phase one.**
- Use 3D vectors for geometry and 2D projection for drawing; the 2D renderer must still
  preserve apparent sizes and occlusion.
- If the target repo already has suitable code, preserve it. Preserve unrelated work/history.

## Scope — exactly three tabs
Top-Down, What We Know, Speculation. Preserve the light background, blue accents, condensed
headings, comparison tables, surface picker, sky panel, facts, and shared transport.
Speculation reuses the same geometry with simple illustrative appearance. Detailed
landscapes and atmosphere effects are phase two — do not build them now.

## Science model
- Bundled, cited data snapshot. Deterministic **circular/coplanar** educational model with
  assumed **synchronous rotation** and explicit initial phases. Disclose that simulated time
  is **not a real-date ephemeris**.
- Provenance: Agol et al. 2021 for TRAPPIST-1; separately cited JPL data for the Galilean
  moons. Do not merge inconsistent comparison documents. Keep calculation precision; round
  only for display.
- Star: 0.1192 R_sun ≈ 82,927 km radius / 165,855 km diameter (mockup's 166,000 km is
  already correct). Effective temp ~2,566 K; deep-red artwork is illustrative, not a measured
  color. Replace "Verified data only" with **"Measured sizes · modeled sky."**
- Surface: latitude is NOT stellar altitude — derive altitude from local up and the
  substellar point; do not hard-code the screenshot's 14°. Angular size = 2·asin(R/d); clamp
  inverse-trig inputs.
- Claims: say "a seven-planet resonant chain"; Jupiter's 1:2:4 relation is Io/Europa/Ganymede
  (not Callisto). Illustrative skies/oceans/surfaces are not detections; no automatic
  habitability claim.
- **No live research feed, N-body solver, or runtime dependence on MCP/AI services** in the
  deployed site.

## Security / release hygiene
- Keep raw exports, private planning notes, credentials, and local MCP configuration
  (`.mcp.json`) **out of Git**. Never request or paste secret keys in chat.
- Discover AWS account/profile, resources, and DNS provider **read-only**; ask only for
  unresolved identifiers and the code-license choice.
- AWS: private S3 REST origin + CloudFront OAC; certificate in **us-east-1**; publish the
  Vite `dist` build; existing DNS provider only. See the AWS requirements in the plan.

## Gate discipline (every milestone)
Finish a bounded diff, run its checks, report the base SHA, intended file set (including
untracked files), evidence, and limitations. **Pause for Codex/Astra review before
committing.** Fix findings, get a fresh review of changed content, then **commit only the
exact passing file set** with the milestone message. Cloud mutations follow reviewed infra
commits; publishing follows the release gate. Never deploy an unreviewed hotfix.

## Deadline fallback
If the full control set threatens the Sept 14 rehearsal: deliver working Top-Down plus a
correct sky-from-e view, retaining all three tabs and a lightweight Speculation view. Keep
play/pause/reset and a reproducible scene. Disable unfinished controls with an explicit
"Not available in this demo" — never present fake responses as working simulation. Record the
reduced scope before review and in release notes. Do not waive geometry, public-source, or
deployment checks.
