/*
 * The sky as seen from the observer's chosen spot. Draws physically-sized disks
 * for the star and sibling planets, the horizon with the ground below it,
 * illumination phases, and foreground occultations — all from a single SkyScene
 * (sim/skyScene.ts), so it can never disagree with the facts or minimap.
 *
 * Layering enforces the science rules:
 *  1. sky gradient (tinted by the star's altitude — a modeled sky, not measured);
 *  2. bodies far → near, so a nearer disk occults a farther one (transits);
 *  3. the ground polygon ON TOP of the bodies, which clips any disk that dips
 *     below the horizon (partial horizon clipping);
 *  4. labels and a stroke-only selection ring, which are decorations and never
 *     enlarge a physical (occluding) disk.
 *
 * "What We Know" and "Speculation" pass the SAME scene; only `mode` changes the
 * artwork (neutral measured disks vs. illustrative "eyeball-planet" tints).
 */
import { useMemo } from 'react';
import { dot } from '../sim/vec3';
import type { SceneBody, SkyScene } from '../sim/skyScene';

export type SkyMode = 'known' | 'spec';

/**
 * Below this projected radius (px) a physical disk is effectively a point, so it
 * is drawn at its true (sub-pixel) size AND flagged with a small stroke-only
 * marker so the observer can still find it. The marker never enlarges or fills
 * the disk, so occlusion stays governed by the physical radius alone.
 */
const MIN_VISIBLE_RADIUS_PX = 1.5;
/** Radius (px) of the non-occluding visibility marker for a sub-pixel disk. */
const MARKER_RADIUS_PX = 4;

interface SkyViewProps {
  scene: SkyScene;
  mode: SkyMode;
}

/** SVG path (local coords, centred at 0,0) for the lit portion of a disk. */
function litPath(r: number, illum: number): string {
  // Terminator is an ellipse whose x semi-axis is r·(2k−1); bright limb at +x.
  const rx = Math.abs(r * (2 * illum - 1));
  const sweep = 2 * illum - 1 >= 0 ? 1 : 0;
  return [
    `M 0 ${-r}`,
    `A ${r} ${r} 0 0 1 0 ${r}`, // bright limb (right semicircle)
    `A ${rx} ${r} 0 0 ${sweep} 0 ${-r}`, // terminator ellipse back to top
    'Z',
  ].join(' ');
}

/** Illustrative "eyeball-planet" tint for Speculation; inner worlds run hot. */
function specTint(id: string): { lit: string; dark: string } {
  const inner = ['b', 'c', 'd'].includes(id);
  const mid = id === 'e' || id === 'f';
  if (inner) return { lit: '#e8894f', dark: '#3a1f18' };
  if (mid) return { lit: '#c9a06a', dark: '#2c2620' };
  return { lit: '#8fb6c9', dark: '#1c2a33' }; // outer, icy
}

const KNOWN_TINT = { lit: '#c3cedb', dark: '#2f3947' };

function fmtDeg(d: number, digits = 2): string {
  return `${d.toFixed(digits)}°`;
}

export function SkyView({ scene, mode }: SkyViewProps): JSX.Element {
  const { viewport, bodies, horizon } = scene;
  const W = viewport.widthPx;
  const H = viewport.heightPx;

  // Ground polygon from the projected horizon samples (left → right, then down).
  // When no horizon sample is in front of the camera, the horizon does not cross
  // the view at all: the field is entirely above or below it. Looking below the
  // local horizon (boresight·up < 0) the whole panel is ground; looking above it
  // the panel is all sky. This keeps the ground from vanishing at the exact
  // nadir, where every horizon direction lies on the image plane and projects to
  // nothing.
  const groundPath = useMemo(() => {
    if (horizon.length >= 2) {
      const pts = [...horizon].sort((a, b) => a.x - b.x);
      const first = pts[0]!;
      const last = pts[pts.length - 1]!;
      const d = [`M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`];
      for (let i = 1; i < pts.length; i++) {
        d.push(`L ${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)}`);
      }
      d.push(`L ${last.x.toFixed(1)} ${H} L ${first.x.toFixed(1)} ${H} Z`);
      return d.join(' ');
    }
    // No horizon in view: all-ground when looking below the horizon, else all-sky.
    const lookingDown = dot(scene.camera.boresight, scene.frame.up) < 0;
    return lookingDown ? `M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} Z` : null;
  }, [horizon, W, H, scene.camera, scene.frame]);

  // The look-at target drives the top-left readout and the selection ring.
  const lookAt = bodies.find((b) => isLookAt(b, scene));
  const starBody = bodies.find((b) => b.kind === 'star');
  const starTint = starBody?.anyAboveHorizon;

  return (
    <svg
      className="sky"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={skyAriaLabel(scene)}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9a6b" stopOpacity="0.55" />
          <stop offset="35%" stopColor="#d9694f" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#d9694f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="starBody" cx="42%" cy="40%" r="62%">
          <stop offset="0%" stopColor="#ffb98a" />
          <stop offset="55%" stopColor="#e06a4a" />
          <stop offset="100%" stopColor="#b23f30" />
        </radialGradient>
      </defs>

      {/* 1 — modeled sky background, tinted by whether the star is up */}
      <rect x="0" y="0" width={W} height={H} fill={starTint ? 'var(--sky-day)' : 'var(--sky-night)'} />

      {/* 2 — bodies, far → near */}
      {bodies.map((b) => (b.anyAboveHorizon && b.screen.inFront ? renderBody(b, mode) : null))}

      {/* 3 — ground clips anything below the horizon */}
      {groundPath && <path d={groundPath} className="sky-ground" />}

      {/* 4 — decorations: readout + selection ring (never occlude) */}
      {lookAt && lookAt.anyAboveHorizon && lookAt.screen.inFront && lookAt.radiusPx > 0.5 && (
        <circle
          className="sky-select"
          cx={lookAt.screen.x}
          cy={lookAt.screen.y}
          r={Math.max(lookAt.radiusPx + 6, 10)}
        />
      )}

      <text className="sky-readout" x="14" y="26">
        {readoutText(scene)}
      </text>
    </svg>
  );
}

function isLookAt(b: SceneBody, scene: SkyScene): boolean {
  const label = scene.lookAtLabel;
  if (label === 'the red dwarf') return b.kind === 'star';
  if (label === 'Earth') return b.kind === 'earth';
  return b.kind === 'planet' && label === `Planet ${b.label}`;
}

function renderBody(b: SceneBody, mode: SkyMode): JSX.Element {
  const { x, y } = b.screen;

  if (b.kind === 'earth') {
    return (
      <g key="earth">
        <circle cx={x} cy={y} r={2.2} className="sky-earth" />
        <text className="sky-label" x={x + 6} y={y - 6}>
          Earth
        </text>
      </g>
    );
  }

  if (b.kind === 'star') {
    const r = Math.max(b.radiusPx, 1.5);
    return (
      <g key="star">
        <circle cx={x} cy={y} r={Math.max(r * 3.2, 22)} fill="url(#starGlow)" />
        <circle cx={x} cy={y} r={r} fill="url(#starBody)" />
      </g>
    );
  }

  // Planet: unlit base disk + lit crescent/gibbous drawn at the TRUE projected
  // radius (never inflated — the readout must match the disk). A sub-pixel disk
  // additionally gets a small stroke-only marker so it can still be found; the
  // marker draws no fill and does not enlarge the disk, so occlusion stays
  // governed by the physical radius alone.
  const r = b.radiusPx;
  const tint = mode === 'spec' ? specTint(b.id) : KNOWN_TINT;
  const tiny = r < MIN_VISIBLE_RADIUS_PX;
  const labelGap = Math.max(r, MARKER_RADIUS_PX) + 4;
  return (
    <g key={b.id}>
      <circle
        className="sky-disk"
        data-body={b.id}
        cx={x}
        cy={y}
        r={r}
        fill={tint.dark}
        stroke="var(--sky-disk-edge)"
        strokeWidth={0.6}
      />
      {b.illumFraction > 0.001 && (
        <g transform={`translate(${x} ${y}) rotate(${(b.brightLimbAngle * 180) / Math.PI})`}>
          <path d={litPath(r, b.illumFraction)} fill={tint.lit} />
        </g>
      )}
      {tiny && (
        <circle className="sky-marker" cx={x} cy={y} r={MARKER_RADIUS_PX} aria-hidden="true" />
      )}
      <text className="sky-label" x={x} y={y - labelGap} textAnchor="middle">
        {b.label}
      </text>
    </g>
  );
}

function readoutText(scene: SkyScene): string {
  const label = scene.lookAtLabel;
  const target = scene.bodies.find((b) => isLookAt(b, scene));
  if (!target) return '';
  if (target.kind === 'earth') {
    return `Earth · illustrative bearing (not a computed line of sight)`;
  }
  const name = label === 'the red dwarf' ? 'Star' : `Planet ${target.label}`;
  if (!target.anyAboveHorizon) return `${name} is below the horizon (${fmtDeg(target.altDeg, 0)})`;
  const size = `⌀ ${fmtDeg(target.angDiamDeg)}`;
  const alt = `alt ${fmtDeg(target.altDeg, 0)}`;
  if (target.kind === 'planet') {
    return `${name} · ${size} · ${alt} · ${Math.round(target.illumFraction * 100)}% lit`;
  }
  return `${name} · ${size} · ${alt}`;
}

function skyAriaLabel(scene: SkyScene): string {
  const up = scene.visible.filter((v) => v.kind !== 'earth');
  const names = up.map((v) => v.label).join(', ');
  return up.length
    ? `Sky looking toward ${scene.lookAtLabel}. Above the horizon: ${names}.`
    : `Sky looking toward ${scene.lookAtLabel}. Nothing is above the horizon.`;
}
