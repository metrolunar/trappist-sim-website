/*
 * Top-Down tab: side-by-side orrery of TRAPPIST-1 and Jupiter's Galilean moons
 * at a shared (or independent) scale, a resonant-chains explainer, and the
 * sourced comparison tables below.
 *
 * The Same/Fit toggle drives the renderer directly. Orrery markers animate from
 * the one shared clock; the tables and caption are generated from the cited
 * datasets.
 */
import { Blueprint } from '../../render/Blueprint';
import { Orrery } from '../../render/Orrery';
import { PlanetTable, MoonTable } from './ComparisonTables';
import { RESONANCE_CHAIN } from '../../data/bodies';
import { diameterKm, formatKm } from '../../data/derive';
import { TRAPPIST_STAR } from '../../data/trappist';
import { JUPITER } from '../../data/galilean';
import { useAppState } from '../../state/store';

const STAR_DIAMETER = formatKm(diameterKm(TRAPPIST_STAR));
const JUPITER_DIAMETER = formatKm(diameterKm(JUPITER));

export function TopDownTab(): JSX.Element {
  const { state, dispatch } = useAppState();
  const scale = state.scaleMode;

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
            <h3 style={{ margin: 0 }}>
              {scale === 'same' ? 'Two compact systems, same scale' : 'Two compact systems, fit each'}
            </h3>
            <div className="seg" role="group" aria-label="Scale mode">
              <label className="seg-opt">
                <input
                  type="radio"
                  name="scale"
                  checked={scale === 'same'}
                  onChange={() => dispatch({ type: 'setScaleMode', mode: 'same' })}
                />
                Same scale
              </label>
              <label className="seg-opt">
                <input
                  type="radio"
                  name="scale"
                  checked={scale === 'fit'}
                  onChange={() => dispatch({ type: 'setScaleMode', mode: 'fit' })}
                />
                Fit each
              </label>
            </div>
          </div>

          <Blueprint style={{ height: 'min(48vh, 460px)' }}>
            <Orrery mode={scale} />
          </Blueprint>

          <p className="caption">
            The TRAPPIST-1 star is only about the size of Jupiter (⌀{STAR_DIAMETER}{' '}
            vs {JUPITER_DIAMETER}) — yet it holds seven planets. Their orbits are a
            few times wider than Jupiter&rsquo;s Galilean moons, but the whole
            system would still fit comfortably inside Mercury&rsquo;s orbit. Bodies
            are drawn as fixed-size markers so they read; orbit radii are to scale.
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
          <PlanetTable />
        </div>
        <div style={{ flex: 1, minWidth: 300 }}>
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Jupiter — Galilean moons
          </div>
          <MoonTable />
        </div>
      </div>
    </div>
  );
}
