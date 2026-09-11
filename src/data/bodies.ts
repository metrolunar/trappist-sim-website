/*
 * PLACEHOLDER body identifiers for the Milestone A shell.
 *
 * These are labels only — enough for the shell's selectors and tab headings.
 * The sourced, cited dataset with full physical parameters (periods, radii,
 * masses, gravities) replaces this in Milestone B. No physical quantities are
 * presented as measured data in the shell.
 */

export interface BodyLabel {
  readonly id: string;
  readonly name: string;
}

/** TRAPPIST-1 planets b–h, inner to outer. */
export const PLANET_LABELS: readonly BodyLabel[] = [
  { id: 'b', name: 'TRAPPIST-1 b' },
  { id: 'c', name: 'TRAPPIST-1 c' },
  { id: 'd', name: 'TRAPPIST-1 d' },
  { id: 'e', name: 'TRAPPIST-1 e' },
  { id: 'f', name: 'TRAPPIST-1 f' },
  { id: 'g', name: 'TRAPPIST-1 g' },
  { id: 'h', name: 'TRAPPIST-1 h' },
];

/** Jupiter's four Galilean moons, inner to outer. */
export const MOON_LABELS: readonly BodyLabel[] = [
  { id: 'Io', name: 'Io' },
  { id: 'Europa', name: 'Europa' },
  { id: 'Ganymede', name: 'Ganymede' },
  { id: 'Callisto', name: 'Callisto' },
];

/** Near-resonance ratios between consecutive TRAPPIST-1 planets. */
export const RESONANCE_CHAIN: readonly string[] = [
  'b–c 8:5',
  'c–d 5:3',
  'd–e 3:2',
  'e–f 3:2',
  'f–g 4:3',
  'g–h 3:2',
];
