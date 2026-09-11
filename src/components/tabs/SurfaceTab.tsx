/*
 * Surface viewer shell — shared by "What We Know" and "Speculation". Both tabs
 * use identical geometry and layout; only the sky/surface artwork and the
 * honesty labels differ (per the plan, geometry is shared, artwork changes).
 *
 * Milestone A renders the location controls, the surface-picker frame, the sky
 * frame, and the facts rails as placeholders. The observer geometry, the sky
 * projection, the picker mapping, and the "Visible right now" readouts are all
 * implemented in Milestone C.
 *
 * Science-honesty note applied now: the "What We Know" badge reads
 * "Measured sizes · modeled sky" (replacing the mockup's "Verified data only"),
 * because altitude, angular size, phase, and visibility are modeled, not
 * measured. See docs/design-audit.md.
 */
import { useMemo, useState } from 'react';
import { Blueprint } from '../../render/Blueprint';
import { Placeholder } from '../../render/Placeholder';
import { PLANET_LABELS } from '../../data/bodies';

type SurfaceMode = 'known' | 'spec';

const FOV_DEG = 40;

interface SurfaceTabProps {
  mode: SurfaceMode;
}

export function SurfaceTab({ mode }: SurfaceTabProps): JSX.Element {
  const [onPlanet, setOnPlanet] = useState('e');
  const [lookAt, setLookAt] = useState('star');
  const [side, setSide] = useState<'day' | 'night'>('day');

  const meName = useMemo(
    () => PLANET_LABELS.find((p) => p.id === onPlanet)?.name ?? 'TRAPPIST-1 e',
    [onPlanet],
  );

  const lookOptions = useMemo(
    () => [
      { id: 'star', label: 'TRAPPIST-1 (red dwarf)' },
      ...PLANET_LABELS.filter((p) => p.id !== onPlanet).map((p) => ({
        id: p.id,
        label: `Planet ${p.id.toUpperCase()}`,
      })),
      { id: 'earth', label: 'Earth (naked-eye dot)' },
    ],
    [onPlanet],
  );

  const isSpec = mode === 'spec';
  const panelId = isSpec ? 'panel-spec' : 'panel-known';
  const tabId = isSpec ? 'tab-spec' : 'tab-known';

  return (
    <div className="surface-cols" role="tabpanel" id={panelId} aria-labelledby={tabId}>
      {/* left rail — location controls */}
      <div className="rail-left field-stack">
        <div className="field">
          <label htmlFor={`${panelId}-standing`}>You are standing on</label>
          <select
            id={`${panelId}-standing`}
            className="input"
            value={onPlanet}
            onChange={(e) => {
              const v = e.target.value;
              setOnPlanet(v);
              if (lookAt === v) setLookAt('star');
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
            onChange={(e) => setLookAt(e.target.value)}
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
                checked={side === 'day'}
                onChange={() => setSide('day')}
              />
              Star-facing
            </label>
            <label className="seg-opt" style={{ flex: 1, justifyContent: 'center' }}>
              <input
                type="radio"
                name={`${panelId}-hemi`}
                checked={side === 'night'}
                onChange={() => setSide('night')}
              />
              Dark side
            </label>
          </div>
        </div>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">
            Pick a spot · {side === 'day' ? 'day hemisphere' : 'night hemisphere'}
          </div>
          <Placeholder
            kicker="Milestone C"
            title="Surface picker"
            note="Click the illuminated hemisphere to choose a spot; a keyboard alternative selects latitude/longitude. Drives the observer's local up."
            minHeight={200}
          />
        </Blueprint>
      </div>

      {/* center — sky */}
      <div className="surface-center">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <h4 style={{ margin: 0 }}>Sky from {meName}</h4>
          <span className={`tag ${isSpec ? 'tag-accent-2' : 'tag-neutral'}`}>
            {isSpec ? 'Speculative surfaces' : 'Measured sizes · modeled sky'}
          </span>
          <span
            className="text-muted"
            style={{ marginLeft: 'auto', fontSize: 11 }}
          >
            FOV {FOV_DEG}° · centred on{' '}
            {lookAt === 'star'
              ? 'the red dwarf'
              : lookAt === 'earth'
                ? 'Earth'
                : `planet ${lookAt.toUpperCase()}`}
          </span>
        </div>
        <Blueprint style={{ flex: 1, minHeight: 320 }}>
          <Placeholder
            kicker="Milestone C"
            title="Sky from the surface"
            note={
              isSpec
                ? 'Same geometry as What We Know, with illustrative eyeball-planet surfaces. Physically sized disks, horizon clipping, illumination, and occultation.'
                : 'Physically sized disks of the star and sibling planets, horizon, illumination, and foreground occultations — all from the modeled observer geometry.'
            }
            minHeight="100%"
          />
        </Blueprint>
      </div>

      {/* right rail — minimap + facts */}
      <div className="rail field-stack">
        <Blueprint className="pad-3">
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Top-down · your line of sight
          </div>
          <Placeholder
            kicker="Milestone C"
            title="Mini overview"
            note="Your planet, the orbits, and a sight line to the look-at target."
            minHeight={180}
          />
        </Blueprint>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">Measured facts · {meName}</div>
          <Placeholder
            kicker="Milestone C"
            title="Facts"
            note="Diameter, surface gravity, orbital period, distance from star, star's angular size, and star altitude here."
            minHeight={150}
          />
        </Blueprint>

        <Blueprint className="stack-3 pad-3">
          <div className="card-kicker">Visible right now</div>
          <Placeholder
            kicker="Milestone C"
            title="Live visibility"
            note="Which bodies are up, transits in progress, and each disk's apparent size and lit fraction."
            minHeight={110}
          />
        </Blueprint>

        {isSpec && (
          <div className="spec-note">
            Surfaces here are <strong>speculative</strong> — an eyeball-planet
            model: hot substellar rock/magma on the inner worlds, ice-locked far
            sides on the outer worlds, a temperate terminator ring. No surface
            features are confirmed by observation.
          </div>
        )}
      </div>
    </div>
  );
}
