/*
 * Top-Down orrery — the two systems drawn side by side in a single SVG.
 *
 * Geometry: orbit rings and marker positions are placed from the cited orbital
 * radii and periods (to scale). Body MARKERS are a fixed illustrative size,
 * deliberately unrelated to the physical radii in the data — at this scale a
 * true-size planet would be sub-pixel. The scale bar(s) reflect the active
 * km/unit and, because the whole SVG scales uniformly with its container, stay
 * correct at any rendered size.
 *
 * The single shared clock drives the marker angles, so both systems animate in
 * lock-step with the transport and with every other tab.
 */
import { useAppState } from '../state/store';
import { orbitPosition } from '../sim/orbit';
import { orbitRadiusKm } from '../data/derive';
import { TRAPPIST_PLANETS, TRAPPIST_STAR } from '../data/trappist';
import { GALILEAN_MOONS, JUPITER } from '../data/galilean';
import {
  computeScales,
  niceScaleBar,
  formatScaleKm,
  type ScaleMode,
} from '../sim/scale';

const VIEW_W = 1000;
const VIEW_H = 630;
const LEFT_CX = 255;
const RIGHT_CX = 745;
const CENTER_Y = 296;
const SYSTEM_LABEL_Y = 524;
const SCALE_BAR_Y = 588;

const PLANET_MARKER_R = 3.6;
const MOON_MARKER_R = 3.6;

interface RenderBody {
  readonly id: string;
  readonly label: string;
  readonly orbitKm: number;
  readonly periodDays: number;
  readonly phaseRad: number;
}

const TRAPPIST_BODIES: readonly RenderBody[] = TRAPPIST_PLANETS.map((p) => ({
  id: p.id,
  label: p.id,
  orbitKm: orbitRadiusKm(p),
  periodDays: p.periodDays,
  phaseRad: p.phaseRad,
}));

const JUPITER_BODIES: readonly RenderBody[] = GALILEAN_MOONS.map((m) => ({
  id: m.id,
  label: m.id.charAt(0),
  orbitKm: orbitRadiusKm(m),
  periodDays: m.periodDays,
  phaseRad: m.phaseRad,
}));

interface SystemProps {
  cx: number;
  kmPerUnit: number;
  central: { label: string; fill: string; r: number };
  bodies: readonly RenderBody[];
  markerR: number;
  simDays: number;
}

function System({ cx, kmPerUnit, central, bodies, markerR, simDays }: SystemProps): JSX.Element {
  return (
    <g>
      {/* orbit rings (to scale) */}
      {bodies.map((b) => (
        <circle
          key={`ring-${b.id}`}
          className="orrery-ring"
          cx={cx}
          cy={CENTER_Y}
          r={b.orbitKm / kmPerUnit}
        />
      ))}

      {/* central body (illustrative disk, not to physical scale) */}
      <circle cx={cx} cy={CENTER_Y} r={central.r} fill={central.fill} />

      {/* orbiting markers (fixed illustrative size) */}
      {bodies.map((b) => {
        const radiusUnits = b.orbitKm / kmPerUnit;
        const p = orbitPosition(radiusUnits, b, simDays);
        const x = cx + p.x;
        const y = CENTER_Y - p.y; // flip: model +y is up, screen +y is down
        return (
          <g key={`body-${b.id}`}>
            <circle className="orrery-marker" cx={x} cy={y} r={markerR} />
            <text className="orrery-label" x={x + markerR + 3} y={y + 4}>
              {b.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface ScaleBarProps {
  x: number;
  kmPerUnit: number;
}

function ScaleBar({ x, kmPerUnit }: ScaleBarProps): JSX.Element {
  const bar = niceScaleBar(kmPerUnit);
  return (
    <g className="orrery-scalebar">
      <line x1={x} y1={SCALE_BAR_Y} x2={x + bar.units} y2={SCALE_BAR_Y} />
      <line x1={x} y1={SCALE_BAR_Y - 4} x2={x} y2={SCALE_BAR_Y + 4} />
      <line x1={x + bar.units} y1={SCALE_BAR_Y - 4} x2={x + bar.units} y2={SCALE_BAR_Y + 4} />
      <text className="orrery-scale-label" x={x} y={SCALE_BAR_Y - 8}>
        {formatScaleKm(bar.km)}
      </text>
    </g>
  );
}

interface OrreryProps {
  mode: ScaleMode;
}

export function Orrery({ mode }: OrreryProps): JSX.Element {
  const { state } = useAppState();
  const simDays = state.clock.simDays;
  const scales = computeScales(mode);

  const summary =
    mode === 'same'
      ? 'TRAPPIST-1 and Jupiter drawn at one shared scale.'
      : 'TRAPPIST-1 and Jupiter each scaled to fill its own box (independent scales).';

  return (
    <svg
      className="orrery"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Top-down orrery. ${summary}`}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      {/* divider between the two systems */}
      <line className="orrery-divider" x1={500} y1={132} x2={500} y2={470} />

      <System
        cx={LEFT_CX}
        kmPerUnit={scales.trappistKmPerUnit}
        central={{ label: 'TRAPPIST-1', fill: 'var(--orrery-star)', r: 10 }}
        bodies={TRAPPIST_BODIES}
        markerR={PLANET_MARKER_R}
        simDays={simDays}
      />
      <text className="orrery-system-label" x={LEFT_CX} y={SYSTEM_LABEL_Y}>
        {TRAPPIST_STAR.name}
      </text>

      <System
        cx={RIGHT_CX}
        kmPerUnit={scales.jupiterKmPerUnit}
        central={{ label: 'Jupiter', fill: 'var(--orrery-jupiter)', r: 8 }}
        bodies={JUPITER_BODIES}
        markerR={MOON_MARKER_R}
        simDays={simDays}
      />
      <text className="orrery-system-label" x={RIGHT_CX} y={SYSTEM_LABEL_Y}>
        {JUPITER.name}
      </text>

      {scales.shared ? (
        <>
          <ScaleBar x={LEFT_CX - 135} kmPerUnit={scales.trappistKmPerUnit} />
          <text className="orrery-scale-note" x={VIEW_W - 20} y={SCALE_BAR_Y + 6}>
            same km / pixel across both →
          </text>
        </>
      ) : (
        <>
          <ScaleBar x={LEFT_CX - 135} kmPerUnit={scales.trappistKmPerUnit} />
          <ScaleBar x={RIGHT_CX - 135} kmPerUnit={scales.jupiterKmPerUnit} />
          <text className="orrery-scale-note" x={VIEW_W - 20} y={SCALE_BAR_Y + 6}>
            independent scales — each system fills its box
          </text>
        </>
      )}
    </svg>
  );
}
