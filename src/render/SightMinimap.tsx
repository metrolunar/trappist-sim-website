/*
 * Top-down minimap for the surface tabs: the TRAPPIST-1 system from above with
 * the observer's planet marked and a dashed sight line pointing the way the sky
 * view is looking. It is driven by the same clock and the same SkyScene sight
 * line as the centre view, so the three stay consistent.
 */
import { orbitPosition } from '../sim/orbit';
import { orbitRadiusKm } from '../data/derive';
import { TRAPPIST_PLANETS } from '../data/trappist';
import type { SkyScene } from '../sim/skyScene';

const SIZE = 200;
const C = SIZE / 2;
const MAX_R = 86;

const OUTER_KM = orbitRadiusKm(TRAPPIST_PLANETS[TRAPPIST_PLANETS.length - 1]!);
const KM_PER_UNIT = OUTER_KM / MAX_R;

interface SightMinimapProps {
  scene: SkyScene;
  onPlanetId: string;
  simDays: number;
}

export function SightMinimap({ scene, onPlanetId, simDays }: SightMinimapProps): JSX.Element {
  const planets = TRAPPIST_PLANETS.map((p) => {
    const orbitKm = orbitRadiusKm(p);
    const pos = orbitPosition(orbitKm / KM_PER_UNIT, p, simDays);
    return {
      id: p.id,
      ringR: orbitKm / KM_PER_UNIT,
      x: C + pos.x,
      y: C - pos.y, // model +y up → screen up
      me: p.id === onPlanetId,
    };
  });

  const me = planets.find((p) => p.me);
  // Sight-line direction in the orbital plane, from the observer's planet.
  const tx = scene.sightLine.toward.x;
  const ty = scene.sightLine.toward.y;
  const tlen = Math.hypot(tx, ty) || 1;
  const dirX = tx / tlen;
  const dirY = -ty / tlen; // flip to screen
  const sightLen = MAX_R * 1.15;

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Top-down minimap. You are on planet ${onPlanetId.toUpperCase()}; the dashed line shows your line of sight toward ${scene.lookAtLabel}.`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {planets.map((p) => (
        <circle key={`ring-${p.id}`} className="mini-ring" cx={C} cy={C} r={p.ringR} />
      ))}

      {/* star */}
      <circle cx={C} cy={C} r={4} fill="var(--orrery-star)" />

      {/* sight line from the observer's planet */}
      {me && (
        <line
          className="mini-sight"
          x1={me.x}
          y1={me.y}
          x2={me.x + dirX * sightLen}
          y2={me.y + dirY * sightLen}
        />
      )}

      {planets.map((p) => (
        <g key={`dot-${p.id}`}>
          <circle
            className={p.me ? 'mini-dot mini-dot-me' : 'mini-dot'}
            cx={p.x}
            cy={p.y}
            r={p.me ? 4 : 2.4}
          />
          {p.me && (
            <text className="mini-label" x={p.x + 6} y={p.y + 3}>
              {p.id.toUpperCase()}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
