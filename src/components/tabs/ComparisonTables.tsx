/*
 * The two Top-Down comparison tables, generated from the cited data modules.
 * Every displayed number is derived at render time from the sourced inputs
 * (Agol et al. 2021 for the planets; JPL for the moons) — nothing is hand-typed.
 *
 * Memoised: these depend only on static module data, so they render once and are
 * skipped on every clock tick while the orrery animates.
 */
import { memo } from 'react';
import { TRAPPIST_PLANETS, TRAPPIST_PROVENANCE } from '../../data/trappist';
import { GALILEAN_MOONS, GALILEAN_PROVENANCE } from '../../data/galilean';
import {
  diameterKm,
  diameterEarths,
  surfaceGravityG,
  orbitRadiusKm,
  formatKm,
  formatFixed,
} from '../../data/derive';

function Source({ label, url }: { label: string; url: string }): JSX.Element {
  return (
    <p className="table-source">
      Source:{' '}
      <a href={url} target="_blank" rel="noreferrer">
        {label}
      </a>
    </p>
  );
}

export const PlanetTable = memo(function PlanetTable(): JSX.Element {
  return (
    <div>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Planet</th>
            <th scope="col">Orbit (AU)</th>
            <th scope="col">Period (d)</th>
            <th scope="col">Diameter</th>
            <th scope="col">
              Mass (M<span aria-hidden="true">⊕</span>)
            </th>
            <th scope="col">Gravity</th>
            <th scope="col">→ Next</th>
          </tr>
        </thead>
        <tbody>
          {TRAPPIST_PLANETS.map((p) => (
            <tr key={p.id}>
              <th scope="row" className="table-body-name">
                {p.name}
              </th>
              <td>{formatFixed(p.semiMajorAxisAu, 4)}</td>
              <td>{formatFixed(p.periodDays, 2)}</td>
              <td>
                {formatFixed(diameterEarths(p), 2)}
                <span aria-hidden="true"> ⊕</span> · {formatKm(diameterKm(p))}
              </td>
              <td>{formatFixed(p.massEarth, 2)}</td>
              <td>{formatFixed(surfaceGravityG(p), 2)} g</td>
              <td className="text-muted">
                {p.resonanceWithNext ? `≈ ${p.resonanceWithNext}` : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Source label={TRAPPIST_PROVENANCE.source} url={TRAPPIST_PROVENANCE.url} />
    </div>
  );
});

export const MoonTable = memo(function MoonTable(): JSX.Element {
  return (
    <div>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Moon</th>
            <th scope="col">Orbit (km)</th>
            <th scope="col">Period (d)</th>
            <th scope="col">Diameter (km)</th>
          </tr>
        </thead>
        <tbody>
          {GALILEAN_MOONS.map((m) => (
            <tr key={m.id}>
              <th scope="row" className="table-body-name">
                {m.name}
              </th>
              <td>{Math.round(orbitRadiusKm(m)).toLocaleString('en-US')}</td>
              <td>{formatFixed(m.periodDays, 2)}</td>
              <td>{Math.round(diameterKm(m)).toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Source label={GALILEAN_PROVENANCE.source} url={GALILEAN_PROVENANCE.url} />
    </div>
  );
});
