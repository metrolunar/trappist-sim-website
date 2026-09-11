/*
 * Convenience aggregations derived from the cited data modules (trappist.ts,
 * galilean.ts). These labels and the resonance-chain strings are generated from
 * the sourced datasets — nothing here is a hand-entered physical value.
 */
import { TRAPPIST_PLANETS } from './trappist';
import { GALILEAN_MOONS } from './galilean';

export interface BodyLabel {
  readonly id: string;
  readonly name: string;
}

/** TRAPPIST-1 planets b–h, inner to outer. */
export const PLANET_LABELS: readonly BodyLabel[] = TRAPPIST_PLANETS.map((p) => ({
  id: p.id,
  name: p.name,
}));

/** Jupiter's four Galilean moons, inner to outer. */
export const MOON_LABELS: readonly BodyLabel[] = GALILEAN_MOONS.map((m) => ({
  id: m.id,
  name: m.name,
}));

/**
 * Near-resonance ratios between consecutive TRAPPIST-1 planets, e.g. "b–c 8:5",
 * generated from each planet's resonanceWithNext.
 */
export const RESONANCE_CHAIN: readonly string[] = TRAPPIST_PLANETS.flatMap((p, i) => {
  const next = TRAPPIST_PLANETS[i + 1];
  return next && p.resonanceWithNext ? [`${p.id}–${next.id} ${p.resonanceWithNext}`] : [];
});
