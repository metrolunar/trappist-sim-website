/*
 * Surface viewer — shared by "What We Know" and "Speculation". Both tabs build
 * the SAME sky scene (sim/skyScene.ts) from the shared clock and the observer's
 * choices; only the artwork differs (measured neutral disks vs. illustrative
 * "eyeball-planet" tints). Geometry, facts, minimap, and the "Visible right now"
 * list are all read from that one scene, so they can never disagree.
 *
 * Honesty labelling: measured inputs (planet size, gravity, period, distance)
 * are labelled as measured; altitude, angular size, phase, and visibility are
 * labelled as a modeled sky ("Measured sizes · modeled sky"); Speculation adds
 * that its surfaces are illustrative and unconfirmed.
 */
import { useMemo } from 'react';
import { Blueprint } from '../../render/Blueprint';
import { SkyView } from '../../render/SkyView';
import { SurfacePicker } from '../../render/SurfacePicker';
import { SightMinimap } from '../../render/SightMinimap';
import { useElementSize } from '../../render/useElementSize';
import { useAppState } from '../../state/store';
import { PLANET_LABELS } from '../../data/bodies';
import { formatKm } from '../../data/derive';
import { buildScene, degToRad } from '../../sim/skyScene';
import { isDaySpot, mirrorToHemisphere } from '../../sim/pickerMap';
import { DEFAULT_HFOV_DEG } from '../../sim/projection';

type SurfaceMode = 'known' | 'spec';

const HFOV_RAD = degToRad(DEFAULT_HFOV_DEG);
const RAD = Math.PI / 180;

interface SurfaceTabProps {
  mode: SurfaceMode;
}

export function SurfaceTab({ mode }: SurfaceTabProps): JSX.Element {
  const { state, dispatch } = useAppState();
  const simDays = state.clock.simDays;

  // The observer's scene selection lives in the shared store so it survives a
  // trip to Top-Down and back (the surface tabs unmount on tab switch). Spot is
  // a latitude and a longitude east of the substellar meridian, in degrees; the
  // default sits toward the terminator so the star hangs low and the horizon and
  // ground are in frame — a legible opening scene, like the mockup.
  const { onPlanet, lookAt, latDeg, lonDeg } = state.surface;
  const setLatDeg = (v: number): void => dispatch({ type: 'setSurface', patch: { latDeg: v } });
  const setLonDeg = (v: number): void => dispatch({ type: 'setSurface', patch: { lonDeg: v } });

  const [skyRef, skySize] = useElementSize<HTMLDivElement>();

  const meName = PLANET_LABELS.find((p) => p.id === onPlanet)?.name ?? 'TRAPPIST-1 e';
  const isSpec = mode === 'spec';
  const panelId = isSpec ? 'panel-spec' : 'panel-known';
  const tabId = isSpec ? 'tab-spec' : 'tab-known';
  const day = isDaySpot(lonDeg * RAD);

  const lookOptions = useMemo(
    () => [
      { id: 'star', label: 'TRAPPIST-1 (red dwarf)' },
      ...PLANET_LABELS.filter((p) => p.id !== onPlanet).map((p) => ({
        id: p.id,
        label: `Planet ${p.id.toUpperCase()}`,
      })),
      { id: 'earth', label: 'Earth (illustrative bearing)' },
    ],
    [onPlanet],
  );

  const scene = useMemo(
    () =>
      buildScene({
        onPlanetId: onPlanet,
        lookAtId: lookAt,
        latRad: latDeg * RAD,
        lonRad: lonDeg * RAD,
        simDays,
        viewWidthPx: Math.max(skySize.width, 1),
        viewHeightPx: Math.max(skySize.height, 1),
        hfovRad: HFOV_RAD,
      }),
    [onPlanet, lookAt, latDeg, lonDeg, simDays, skySize.width, skySize.height],
  );

  const { facts } = scene;

  const setHemisphere = (target: 'day' | 'night'): void => {
    const wantDay = target === 'day';
    if (isDaySpot(lonDeg * RAD) === wantDay) return; // already there
    // Reflect across the terminator, preserving latitude. mirrorToHemisphere
    // guarantees a spot strictly inside the requested hemisphere even when the
    // current longitude is exactly on the ±90° terminator (where a plain
    // reflection is a fixed point and would leave the side unchanged).
    let deg = Math.round((mirrorToHemisphere(lonDeg * RAD, wantDay) * 180) / Math.PI);
    // Rounding to the integer-degree grid can land back on ±90°; step 1° inside.
    if (isDaySpot(deg * RAD) !== wantDay) {
      const sign = deg < 0 ? -1 : 1;
      deg = wantDay ? sign * 89 : sign * 91;
    }
    setLonDeg(deg);
  };

  const onPick = (latRad: number, lonRad: number): void => {
    dispatch({
      type: 'setSurface',
      patch: {
        latDeg: Math.round((latRad * 180) / Math.PI),
        lonDeg: Math.round((lonRad * 180) / Math.PI),
      },
    });
  };

  return (
    <div className="surface-cols" role="tabpanel" id={panelId} aria-labelledby={tabId}>
      {/* left rail — location controls + picker */}
      <div className="rail-left field-stack">
        <div className="field">
          <label htmlFor={`${panelId}-standing`}>You are standing on</label>
          <select
            id={`${panelId}-standing`}
            className="input"
            value={onPlanet}
            onChange={(e) => {
              const v = e.target.value;
              // Looking-toward excludes the observer's own planet; if the new
              // planet is the current target, fall back to the star.
              dispatch({
                type: 'setSurface',
                patch: { onPlanet: v, ...(lookAt === v ? { lookAt: 'star' } : {}) },
              });
            }}
          >
            {PLANET_LABELS.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`${panelId}-looking`}>Looking toward</label>
          <select
            id={`${panelId}-looking`}
            className="input"
            value={lookAt}
            onChange={(e) => dispatch({ type: 'setSurface', patch: { lookAt: e.target.value } })}
          >
            {lookOptions.map((o) => (
              <option value={o.id} key={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label id={`${panelId}-hemi-label`}>Hemisphere</label>
          <div
            className="seg"
            style={{ width: '100%' }}
            role="group"
            aria-labelledby={`${panelId}-hemi-label`}
          >
            <label className="seg-opt" style={{ flex: 1, justifyContent: 'center' }}>
              <input
                type="radio"
                name={`${panelId}-hemi`}
                checked={day}
                onChange={() => setHemisphere('day')}
              />
              Star-facing
            </label>
            <label className="seg-opt" style={{ flex: 1, justifyContent: 'center' }}>
              <input
                type="radio"
                name={`${panelId}-hemi`}
                checked={!day}
                onChange={() => setHemisphere('night')}
              />
              Dark side
            </label>
          </div>
        </div>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">
            Pick a spot · {day ? 'day hemisphere' : 'night hemisphere'}
          </div>
          <SurfacePicker
            latRad={latDeg * RAD}
            lonRad={lonDeg * RAD}
            mode={mode}
            onPick={onPick}
          />

          {/* keyboard alternative to the picker */}
          <div className="field">
            <label htmlFor={`${panelId}-lat`}>
              Latitude <span className="text-muted">{latDeg}°</span>
            </label>
            <input
              id={`${panelId}-lat`}
              className="slider"
              type="range"
              min={-90}
              max={90}
              step={1}
              value={latDeg}
              onChange={(e) => setLatDeg(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label htmlFor={`${panelId}-lon`}>
              Longitude from substellar <span className="text-muted">{lonDeg}°</span>
            </label>
            <input
              id={`${panelId}-lon`}
              className="slider"
              type="range"
              min={-180}
              max={180}
              step={1}
              value={lonDeg}
              onChange={(e) => setLonDeg(Number(e.target.value))}
            />
          </div>

          <p className="picker-summary">{spotSummary(facts)}</p>
        </Blueprint>
      </div>

      {/* center — sky */}
      <div className="surface-center">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <h4 style={{ margin: 0 }}>Sky from {meName}</h4>
          <span className={`tag ${isSpec ? 'tag-accent-2' : 'tag-neutral'}`}>
            {isSpec ? 'Speculative surfaces' : 'Measured sizes · modeled sky'}
          </span>
          <span className="text-muted" style={{ marginLeft: 'auto', fontSize: 11 }}>
            FOV {DEFAULT_HFOV_DEG}° horizontal · centred on {scene.lookAtLabel}
          </span>
        </div>
        <Blueprint style={{ flex: 1, height: 'min(62vh, 520px)', minHeight: 360 }}>
          <div ref={skyRef} style={{ position: 'absolute', inset: 0 }}>
            {skySize.width > 1 && skySize.height > 1 && <SkyView scene={scene} mode={mode} />}
          </div>
        </Blueprint>
      </div>

      {/* right rail — minimap + facts + visibility */}
      <div className="rail field-stack">
        <Blueprint className="pad-3">
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Top-down · your line of sight
          </div>
          <SightMinimap scene={scene} onPlanetId={onPlanet} simDays={simDays} />
        </Blueprint>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">Measured facts · {meName}</div>
          <div className="facts">
            <Fact k="Diameter" v={`${facts.diameterEarths.toFixed(2)} ⊕ · ${formatKm(facts.diameterKm)}`} />
            <Fact k="Surface gravity" v={`${facts.surfaceGravityG.toFixed(2)} g`} />
            <Fact k="Orbital period" v={`${facts.periodDays.toFixed(2)} days`} />
            <Fact k="Distance from star" v={`${facts.distanceAu.toFixed(4)} AU`} />
            <Fact
              k="Star in your sky"
              v={`${facts.starAngDiamDeg.toFixed(2)}° ⌀ · ${facts.starTimesSun.toFixed(1)}× our Sun`}
              modeled
            />
            <Fact k="Star altitude here" v={altitudeText(facts.starAltDeg)} modeled />
          </div>
        </Blueprint>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">Visible right now</div>
          <VisibleList scene={scene} />
        </Blueprint>

        <p className="facts-note">
          <strong>Measured</strong> sizes and orbits come from the cited snapshot;{' '}
          <strong>modeled</strong> altitude, angular size, phase, and visibility are computed
          from this circular-orbit, tidally-locked model — not a real-date ephemeris.
        </p>

        {isSpec && (
          <div className="spec-note">
            Surfaces here are <strong>speculative</strong> — an eyeball-planet model: hot
            substellar rock on the inner worlds, ice-locked far sides on the outer worlds. The
            geometry is identical to What We Know; only the artwork is illustrative, and no
            surface features are confirmed by observation.
          </div>
        )}
      </div>
    </div>
  );
}

function Fact({ k, v, modeled }: { k: string; v: string; modeled?: boolean }): JSX.Element {
  return (
    <div className="fact-row">
      <span className="fact-key">
        {k}
        {modeled && <span className="fact-tag"> modeled</span>}
      </span>
      <span className="fact-val">{v}</span>
    </div>
  );
}

function altitudeText(altDeg: number): string {
  if (altDeg >= 0) return `${Math.round(altDeg)}° up`;
  return `${Math.round(-altDeg)}° below horizon`;
}

function spotSummary(facts: {
  latDeg: number;
  starAltDeg: number;
  orbitalPlaneTiltDeg: number;
}): string {
  const lat = Math.round(facts.latDeg);
  const tilt = Math.round(facts.orbitalPlaneTiltDeg);
  const star =
    facts.starAltDeg >= 0
      ? `the star sits ${Math.round(facts.starAltDeg)}° above the horizon`
      : `the star is ${Math.round(-facts.starAltDeg)}° below the horizon`;
  return `Latitude ${lat}° — ${star}. The orbital plane tilts ${tilt}° to your horizon.`;
}

function VisibleList({ scene }: { scene: ReturnType<typeof buildScene> }): JSX.Element {
  const entries = scene.visible.filter((v) => v.kind !== 'earth');
  if (entries.length === 0) {
    return (
      <p className="visible-empty">
        Nothing is above the horizon right now — a deep, star-free night on this spot.
      </p>
    );
  }
  return (
    <ul className="visible-list">
      {entries.map((v) => (
        <li key={v.id}>
          <span className="visible-glyph" aria-hidden="true">
            {v.kind === 'star' ? '☀' : '◑'}
          </span>
          {v.kind === 'star'
            ? `The red dwarf fills ${v.angDiamDeg.toFixed(2)}° of sky, ${Math.round(v.altDeg)}° up.`
            : v.transiting
              ? `Planet ${v.label.replace('Planet ', '')} is transiting the star — a ${v.angDiamDeg.toFixed(2)}° disk.`
              : `${v.label} shows a ${v.angDiamDeg.toFixed(2)}° disk, ${Math.round(v.illumFraction * 100)}% lit.`}
        </li>
      ))}
    </ul>
  );
}
