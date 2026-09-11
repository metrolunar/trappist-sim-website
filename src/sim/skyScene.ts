/*
 * Sky-scene assembly: one pure function that turns the observer's choices and
 * the shared clock into every geometric quantity the surface tabs draw. The
 * centre sky view, the top-down minimap, the measured-facts list, and the
 * "Visible right now" readout all read from a single SkyScene, so they can never
 * disagree (the acceptance requirement that all readouts recompute together).
 *
 * "What We Know" and "Speculation" call this with identical inputs and get
 * identical geometry; only the artwork they paint over it differs.
 *
 * Nothing here touches React or the DOM. Screen geometry is produced from an
 * explicit Viewport so the same scene can be validated in tests and re-projected
 * on resize without recomputing the (view-independent) astronomy.
 */
import { AU_KM } from '../data/constants';
import { orbitRadiusKm } from '../data/derive';
import { TRAPPIST_PLANETS, TRAPPIST_STAR } from '../data/trappist';
import type { Planet } from '../data/types';
import {
  type Vec3,
  vec3,
  dot,
  sub,
  scale,
  normalize,
} from './vec3';
import {
  type HorizonFrame,
  type SkyTarget,
  bodyPosition,
  observerFrame,
  starView,
  targetView,
  orbitalPlaneTiltRad,
  DEG,
  RAD,
} from './observer';
import {
  type Camera,
  type Projected,
  type Viewport,
  makeCamera,
  makeViewport,
  project,
  projectedRadiusPx,
  horizonPoints,
} from './projection';

/** Mean angular diameter of the Sun seen from Earth (degrees) — a comparison. */
export const SUN_ANG_DIAM_DEG = 0.533;

/**
 * Fixed illustrative sky bearing for Earth, in the system frame. Earth is ~40 ly
 * away, so it has no resolvable disk and effectively one direction from anywhere
 * in the system; this is a chosen inertial bearing for orientation only, NOT a
 * computed line of sight (carried over from the reviewed mockup's EARTH_DIR).
 */
export const EARTH_BEARING_RAD = 1.05;
const EARTH_DIR: Vec3 = vec3(Math.cos(EARTH_BEARING_RAD), Math.sin(EARTH_BEARING_RAD), 0);

/** A planet as a candidate sky target, with its live 3D centre. */
interface TargetPlanet {
  readonly planet: Planet;
  readonly center: Vec3;
  readonly orbitKm: number;
}

/** Screen placement and appearance of one body in the projected sky. */
export interface SceneBody {
  readonly id: string;
  readonly label: string;
  readonly kind: 'star' | 'planet' | 'earth';
  /** Projected disk centre (px) in the sky panel. */
  readonly screen: Projected;
  /** Projected disk radius (px); 0 for the unresolved Earth point. */
  readonly radiusPx: number;
  /** Altitude above the horizon (degrees). */
  readonly altDeg: number;
  /** Azimuth from north toward east (degrees). */
  readonly azDeg: number;
  /** Angular diameter of the disk (degrees). */
  readonly angDiamDeg: number;
  /** Illuminated fraction 0…1 (1 for the self-luminous star). */
  readonly illumFraction: number;
  /** Screen-space angle (radians) from the body toward the star (bright limb). */
  readonly brightLimbAngle: number;
  /** Distance from observer (km) — the painter's-algorithm depth key. */
  readonly distanceKm: number;
  readonly anyAboveHorizon: boolean;
  readonly fullyAboveHorizon: boolean;
  /** True when this planet is crossing the star's disk (in transit) for us. */
  readonly transiting: boolean;
}

/** The measured/derived facts for the observer's planet. */
export interface ObserverFacts {
  readonly planetName: string;
  readonly diameterKm: number;
  readonly diameterEarths: number;
  readonly surfaceGravityG: number;
  readonly periodDays: number;
  readonly distanceAu: number;
  readonly starAngDiamDeg: number;
  readonly starTimesSun: number;
  readonly starAltDeg: number;
  readonly latDeg: number;
  readonly lonDeg: number;
  readonly orbitalPlaneTiltDeg: number;
}

/** One line of the "Visible right now" readout. */
export interface VisibleEntry {
  readonly id: string;
  readonly label: string;
  readonly kind: 'star' | 'planet' | 'earth';
  readonly angDiamDeg: number;
  readonly illumFraction: number;
  readonly altDeg: number;
  readonly transiting: boolean;
}

export interface SkyScene {
  readonly frame: HorizonFrame;
  readonly viewport: Viewport;
  readonly camera: Camera;
  /** Boresight target label, e.g. "the red dwarf" or "planet C". */
  readonly lookAtLabel: string;
  /** All candidate bodies, sorted far → near (painter's-algorithm order). */
  readonly bodies: readonly SceneBody[];
  /** Projected horizon samples across the view; empty if none are in front. */
  readonly horizon: readonly Projected[];
  readonly facts: ObserverFacts;
  readonly visible: readonly VisibleEntry[];
  /** Line of sight for the minimap, in orbital-plane km (from planet outward). */
  readonly sightLine: { readonly from: Vec3; readonly toward: Vec3 };
}

export interface SceneInput {
  readonly onPlanetId: string;
  readonly lookAtId: string;
  readonly latRad: number;
  readonly lonRad: number;
  readonly simDays: number;
  readonly viewWidthPx: number;
  readonly viewHeightPx: number;
  readonly hfovRad: number;
}

function planetLabel(id: string): string {
  return `Planet ${id.toUpperCase()}`;
}

function lookAtLabelFor(id: string): string {
  if (id === 'star') return 'the red dwarf';
  if (id === 'earth') return 'Earth';
  return planetLabel(id);
}

/** Screen-space bright-limb angle: direction from body toward the star. */
function brightLimbAngle(bodyDir: Vec3, starDir: Vec3, camera: Camera): number {
  // Component of the star direction perpendicular to the line of sight.
  const perp = sub(starDir, scale(bodyDir, dot(starDir, bodyDir)));
  const sx = dot(perp, camera.right);
  const sy = dot(perp, camera.up);
  return Math.atan2(-sy, sx); // screen +y is down
}

/**
 * Build the complete sky scene. `simDays` comes from the shared clock, so the
 * scene animates in lock-step with every other tab.
 */
export function buildScene(input: SceneInput): SkyScene {
  const {
    onPlanetId,
    lookAtId,
    latRad,
    lonRad,
    simDays,
    viewWidthPx,
    viewHeightPx,
    hfovRad,
  } = input;

  const onPlanet =
    TRAPPIST_PLANETS.find((p) => p.id === onPlanetId) ??
    TRAPPIST_PLANETS.find((p) => p.id === 'e')!;
  const onOrbitKm = orbitRadiusKm(onPlanet);
  const planetCenter = bodyPosition(onOrbitKm, onPlanet, simDays);
  const frame = observerFrame({
    planetCenter,
    planetRadiusKm: onPlanet.radiusKm,
    latRad,
    lonRad,
  });

  const star = starView(frame, TRAPPIST_STAR.radiusKm);

  // Candidate planet targets (everything except the observer's own planet).
  const targets: TargetPlanet[] = TRAPPIST_PLANETS.filter((p) => p.id !== onPlanet.id).map(
    (planet) => {
      const orbitKm = orbitRadiusKm(planet);
      return { planet, orbitKm, center: bodyPosition(orbitKm, planet, simDays) };
    },
  );
  const planetViews = new Map<string, SkyTarget>();
  for (const t of targets) {
    planetViews.set(t.planet.id, targetView(frame, t.center, t.planet.radiusKm));
  }

  // Boresight: look toward the selected target's current direction.
  let boresight: Vec3;
  if (lookAtId === 'star') boresight = star.dir;
  else if (lookAtId === 'earth') boresight = EARTH_DIR;
  else boresight = (planetViews.get(lookAtId) ?? star).dir;

  const camera = makeCamera(boresight, frame.up, frame.north);
  const viewport = makeViewport(viewWidthPx, viewHeightPx, hfovRad);

  // Is a given planet transiting the star's disk for this observer?
  const transiting = (v: SkyTarget): boolean => {
    if (v.distanceKm >= star.distanceKm) return false; // must be nearer than the star
    const sep = Math.acos(Math.max(-1, Math.min(1, dot(v.dir, star.dir))));
    return sep < v.angRadiusRad + star.angRadiusRad;
  };

  const bodies: SceneBody[] = [];

  // The star.
  bodies.push({
    id: 'star',
    label: 'TRAPPIST-1',
    kind: 'star',
    screen: project(star.dir, camera, viewport),
    radiusPx: projectedRadiusPx(star.angRadiusRad, viewport),
    altDeg: star.altAz.altRad * DEG,
    azDeg: star.altAz.azRad * DEG,
    angDiamDeg: 2 * star.angRadiusRad * DEG,
    illumFraction: 1,
    brightLimbAngle: 0,
    distanceKm: star.distanceKm,
    anyAboveHorizon: star.anyAboveHorizon,
    fullyAboveHorizon: star.fullyAboveHorizon,
    transiting: false,
  });

  // Sibling planets.
  for (const t of targets) {
    const v = planetViews.get(t.planet.id)!;
    bodies.push({
      id: t.planet.id,
      label: t.planet.id.toUpperCase(),
      kind: 'planet',
      screen: project(v.dir, camera, viewport),
      radiusPx: projectedRadiusPx(v.angRadiusRad, viewport),
      altDeg: v.altAz.altRad * DEG,
      azDeg: v.altAz.azRad * DEG,
      angDiamDeg: 2 * v.angRadiusRad * DEG,
      illumFraction: v.illumFraction,
      brightLimbAngle: brightLimbAngle(v.dir, star.dir, camera),
      distanceKm: v.distanceKm,
      anyAboveHorizon: v.anyAboveHorizon,
      fullyAboveHorizon: v.fullyAboveHorizon,
      transiting: transiting(v),
    });
  }

  // Earth: an unresolved point at a fixed illustrative bearing.
  {
    const aa = { altRad: Math.asin(Math.max(-1, Math.min(1, dot(EARTH_DIR, frame.up)))), azRad: 0 };
    bodies.push({
      id: 'earth',
      label: 'Earth',
      kind: 'earth',
      screen: project(EARTH_DIR, camera, viewport),
      radiusPx: 0,
      altDeg: aa.altRad * DEG,
      azDeg: 0,
      angDiamDeg: 0,
      illumFraction: 1,
      brightLimbAngle: 0,
      distanceKm: Number.POSITIVE_INFINITY, // farthest: drawn first, occludes nothing
      anyAboveHorizon: aa.altRad > 0,
      fullyAboveHorizon: aa.altRad > 0,
      transiting: false,
    });
  }

  // Painter's-algorithm order: farthest first so nearer disks occlude farther.
  bodies.sort((a, b) => b.distanceKm - a.distanceKm);

  // Horizon samples across a generous span centred on the boresight azimuth.
  const centerAz = Math.atan2(dot(boresight, frame.east), dot(boresight, frame.north));
  const horizon = horizonPoints(
    camera,
    viewport,
    frame.north,
    frame.east,
    centerAz,
    Math.min(Math.PI * 1.2, hfovRad * 3),
    64,
  ).filter((p) => p.inFront);

  // Measured / derived facts for the observer's planet.
  const facts: ObserverFacts = {
    planetName: onPlanet.name,
    diameterKm: 2 * onPlanet.radiusKm,
    diameterEarths: onPlanet.radiusEarth, // radius in R⊕ === diameter in D⊕
    surfaceGravityG: onPlanet.massEarth / (onPlanet.radiusEarth * onPlanet.radiusEarth),
    periodDays: onPlanet.periodDays,
    distanceAu: onOrbitKm / AU_KM,
    starAngDiamDeg: 2 * star.angRadiusRad * DEG,
    starTimesSun: (2 * star.angRadiusRad * DEG) / SUN_ANG_DIAM_DEG,
    starAltDeg: star.altAz.altRad * DEG,
    latDeg: latRad * DEG,
    lonDeg: lonRad * DEG,
    orbitalPlaneTiltDeg: orbitalPlaneTiltRad(latRad) * DEG,
  };

  // "Visible right now": anything with any part above the horizon.
  const visible: VisibleEntry[] = bodies
    .filter((b) => b.anyAboveHorizon)
    .map((b) => ({
      id: b.id,
      label: b.kind === 'star' ? 'the red dwarf' : b.kind === 'earth' ? 'Earth' : `Planet ${b.label}`,
      kind: b.kind,
      angDiamDeg: b.angDiamDeg,
      illumFraction: b.illumFraction,
      altDeg: b.altDeg,
      transiting: b.transiting,
    }))
    .sort((a, b) => b.altDeg - a.altDeg);

  // Minimap sight line: from the observer's planet outward toward the boresight,
  // projected into the orbital plane.
  const towardPlane = normalize(vec3(boresight.x, boresight.y, 0.0001));
  const sightLine = {
    from: planetCenter,
    toward: scale(towardPlane, onOrbitKm * 1.6),
  };

  return {
    frame,
    viewport,
    camera,
    lookAtLabel: lookAtLabelFor(lookAtId),
    bodies,
    horizon,
    facts,
    visible,
    sightLine,
  };
}

/** Convenience: convert degrees to radians for callers holding UI degree state. */
export function degToRad(deg: number): number {
  return deg * RAD;
}
