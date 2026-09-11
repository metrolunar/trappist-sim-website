/*
 * Top-Down tab shell: side-by-side orrery of TRAPPIST-1 and Jupiter's Galilean
 * moons at a shared scale, a resonant-chains explainer, and the comparison
 * tables below.
 *
 * Milestone A renders the full layout, controls, and editorial copy. The scaled
 * SVG orrery and the sourced comparison tables are placeholders here — the
 * animated same/fit-scale renderer and the cited dataset land in Milestone B.
 */
import { useState } from 'react';
import { Blueprint } from '../../render/Blueprint';
import { Placeholder } from '../../render/Placeholder';
import { RESONANCE_CHAIN } from '../../data/bodies';

export function TopDownTab(): JSX.Element {
  // Local, presentational scale toggle; wired to the renderer in Milestone B.
  const [scale, setScale] = useState<'same' | 'fit'>('same');

  return (
    <div
      className="tab-panel"
      role="tabpanel"
      id="panel-topdown"
      aria-labelledby="tab-topdown"
    >
      <div className="panel-row">
        <div className="grow">
          <div className="panel-head">
            <h3 style={{ margin: 0 }}>Two compact systems, same scale</h3>
            <div className="seg" role="group" aria-label="Scale mode">
              <label className="seg-opt">
                <input
                  type="radio"
                  name="scale"
                  checked={scale === 'same'}
                  onChange={() => setScale('same')}
                />
                Same scale
              </label>
              <label className="seg-opt">
                <input
                  type="radio"
                  name="scale"
                  checked={scale === 'fit'}
                  onChange={() => setScale('fit')}
                />
                Fit each
              </label>
            </div>
          </div>

          <Blueprint style={{ height: 'min(48vh, 460px)' }}>
            <Placeholder
              kicker="Milestone B"
              title="Scaled orrery"
              note={
                scale === 'same'
                  ? 'TRAPPIST-1 and Jupiter drawn at one shared km/pixel, with animated orbital positions and a scale bar.'
                  : 'Fit-each mode scales each system independently; the disclosure that scales differ appears here.'
              }
              minHeight="100%"
            />
          </Blueprint>

          <p className="caption">
            The TRAPPIST-1 star is only about the size of Jupiter (⌀166,000&nbsp;km
            vs 139,820&nbsp;km) — yet it holds seven planets. Their orbits are a
            few times wider than Jupiter&rsquo;s Galilean moons, but the whole
            system would still fit comfortably inside Mercury&rsquo;s orbit. Bodies
            are drawn larger than scale so they read; orbit radii are to scale.
          </p>
        </div>

        <div className="rail">
          <Blueprint className="stack-3 pad-3">
            <div className="card-kicker">Resonant chains</div>
            <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5 }}>
              Both systems are locked in orbital resonance. Jupiter&rsquo;s inner
              three moons — Io : Europa : Ganymede — hold a <strong>1 : 2 : 4</strong>{' '}
              Laplace resonance.
            </p>
            <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5 }}>
              TRAPPIST-1&rsquo;s seven worlds form a{' '}
              <strong>seven-planet resonant chain</strong>, each consecutive pair
              near a simple ratio:
            </p>
            <div className="tag-row">
              {RESONANCE_CHAIN.map((r) => (
                <span className="tag tag-outline" style={{ whiteSpace: 'nowrap' }} key={r}>
                  {r}
                </span>
              ))}
            </div>
          </Blueprint>
        </div>
      </div>

      <div className="panel-row">
        <div style={{ flex: 2, minWidth: 420 }}>
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            TRAPPIST-1 planets — b through h
          </div>
          <Placeholder
            kicker="Milestone B"
            title="Comparison table"
            note="Orbit (AU), period, diameter, mass, gravity, and near-resonance per planet — generated from the cited Agol et al. 2021 snapshot."
            minHeight={200}
          />
        </div>
        <div style={{ flex: 1, minWidth: 300 }}>
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Jupiter — Galilean moons
          </div>
          <Placeholder
            kicker="Milestone B"
            title="Comparison table"
            note="Orbit (km), period, and diameter for Io, Europa, Ganymede, and Callisto — from separately cited JPL data."
            minHeight={200}
          />
        </div>
      </div>
    </div>
  );
}
