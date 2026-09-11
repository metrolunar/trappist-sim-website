/*
 * Surface picker — an orthographic map of one hemisphere for choosing the
 * observer's spot. The day disk is viewed from the star (centre = substellar),
 * the night disk from the far side (centre = antistellar); north is up in both.
 * Distance from the centre is the angle from the sub-point, so a click near the
 * centre stands nearly under the star and the rim is the terminator.
 *
 * The pointer sets the spot here; the keyboard alternative (latitude / longitude
 * sliders) lives beside it in SurfaceTab. Coordinate math is the pure, tested
 * mapping in sim/pickerMap.ts.
 */
import type { PointerEvent as ReactPointerEvent } from 'react';
import { spotToDisk, diskToSpot, isDaySpot } from '../sim/pickerMap';
import type { SkyMode } from './SkyView';

const CX = 110;
const CY = 118;
const R = 92;

interface SurfacePickerProps {
  latRad: number;
  lonRad: number;
  mode: SkyMode;
  onPick: (latRad: number, lonRad: number) => void;
}

export function SurfacePicker({ latRad, lonRad, mode, onPick }: SurfacePickerProps): JSX.Element {
  const day = isDaySpot(lonRad);
  const marker = spotToDisk(latRad, lonRad);
  const mx = CX + marker.u * R;
  const my = CY - marker.v * R;

  const handlePick = (e: ReactPointerEvent<SVGElement>): void => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const loc = pt.matrixTransform(ctm.inverse());
    const u = (loc.x - CX) / R;
    const v = -(loc.y - CY) / R;
    const spot = diskToSpot(u, v, day);
    onPick(spot.latRad, spot.lonRad);
  };

  const fillId = mode === 'spec' ? (day ? 'pickDaySpec' : 'pickNightSpec') : 'pickKnown';
  const centerLabel = day ? 'substellar' : 'antistellar';

  return (
    <svg
      viewBox="0 0 220 236"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Surface picker, ${day ? 'day' : 'night'} hemisphere. Click to choose a spot; use the latitude and longitude sliders as a keyboard alternative.`}
      style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none' }}
    >
      <defs>
        <radialGradient id="pickDaySpec" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#dbe8f4" />
          <stop offset="60%" stopColor="#8ba7c4" />
          <stop offset="100%" stopColor="#28323f" />
        </radialGradient>
        <radialGradient id="pickNightSpec" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#2a3340" />
          <stop offset="100%" stopColor="#10151b" />
        </radialGradient>
      </defs>

      <text className="picker-cardinal" x={CX} y={16} textAnchor="middle">
        N
      </text>

      {/* hemisphere disk */}
      <circle
        cx={CX}
        cy={CY}
        r={R}
        fill={mode === 'spec' ? `url(#${fillId})` : 'var(--picker-fill)'}
        stroke="var(--color-accent)"
        strokeWidth={1.5}
      />

      {/* star-altitude rings (30° and 60° from the sub-point) and meridian spokes */}
      <g className="picker-grid">
        <circle cx={CX} cy={CY} r={R * 0.5} />
        <circle cx={CX} cy={CY} r={R * 0.866} />
        {[0, 30, 60, 90, 120, 150].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={CX - R * Math.cos(a)}
              y1={CY - R * Math.sin(a)}
              x2={CX + R * Math.cos(a)}
              y2={CY + R * Math.sin(a)}
            />
          );
        })}
      </g>

      {/* click target (drawn transparent, above the grid) */}
      <circle
        cx={CX}
        cy={CY}
        r={R}
        fill="transparent"
        style={{ cursor: 'crosshair' }}
        onPointerDown={handlePick}
      />

      {/* chosen spot */}
      <g className="picker-marker" pointerEvents="none">
        <circle cx={mx} cy={my} r={6.5} />
        <line x1={mx - 10} y1={my} x2={mx + 10} y2={my} />
        <line x1={mx} y1={my - 10} x2={mx} y2={my + 10} />
      </g>

      <text className="picker-note" x={CX} y={CY + 3} textAnchor="middle" pointerEvents="none">
        {centerLabel}
      </text>
      <text className="picker-note" x={CX} y={CY + R + 18} textAnchor="middle">
        terminator (rim)
      </text>
    </svg>
  );
}
