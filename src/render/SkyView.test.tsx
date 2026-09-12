import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { SkyView } from './SkyView';
import { buildScene, type SceneInput } from '../sim/skyScene';

const RAD = Math.PI / 180;

function scene(overrides: Partial<SceneInput> = {}) {
  return buildScene({
    onPlanetId: 'e',
    lookAtId: 'star',
    latRad: 0,
    lonRad: 0,
    simDays: 0,
    viewWidthPx: 720,
    viewHeightPx: 480,
    hfovRad: 40 * RAD,
    ...overrides,
  });
}

describe('SkyView — sub-pixel disks render at their true radius', () => {
  it('draws a 0.08° planet at ~0.335 px, not an inflated disk, with a marker', () => {
    // Reviewer fixture: observer e, target D, spot (6°, 82°), 348 px panel.
    const s = scene({ lookAtId: 'd', latRad: 6 * RAD, lonRad: 82 * RAD, viewWidthPx: 348, viewHeightPx: 300 });
    const d = s.bodies.find((b) => b.id === 'd')!;
    // Guard the fixture: D is genuinely sub-pixel and actually rendered.
    expect(d.radiusPx).toBeCloseTo(0.335, 2);
    expect(d.anyAboveHorizon && d.screen.inFront).toBe(true);

    const { container } = render(<SkyView scene={s} mode="known" />);
    const disk = container.querySelector('circle.sky-disk[data-body="d"]');
    expect(disk).not.toBeNull();
    const rendered = Number(disk!.getAttribute('r'));
    // The physical disk matches the model radius (never forced up to ~1.6 px).
    expect(rendered).toBeCloseTo(d.radiusPx, 6);
    expect(rendered).toBeLessThan(1);

    // A separate, non-occluding locator marks the otherwise-invisible body: a
    // hollow ring (no fill) that does not stand in for the disk's size.
    const marker = disk!.parentElement!.querySelector('circle.sky-marker');
    expect(marker).not.toBeNull();
    expect(Number(marker!.getAttribute('r'))).toBeGreaterThan(rendered);
  });
});

describe('SkyView — ground never vanishes when looking straight down', () => {
  it('fills the whole panel with ground at the exact nadir (all-ground view)', () => {
    // Observer e, target star, spot (0°, 180°): the star sits at the nadir, so
    // every horizon direction lies on the image plane and projects to nothing.
    const s = scene({ lookAtId: 'star', latRad: 0, lonRad: 180 * RAD });
    expect(s.horizon).toHaveLength(0); // no horizon sample survives projection

    const { container } = render(<SkyView scene={s} mode="known" />);
    const ground = container.querySelector('path.sky-ground');
    expect(ground).not.toBeNull();
    // The ground polygon spans the full panel height (reaches the bottom edge).
    expect(ground!.getAttribute('d')).toContain('480');
  });

  it('draws no ground when looking straight up (all-sky view)', () => {
    // Standing at the substellar point (0°, 0°) and looking at the star puts the
    // star at the zenith: the horizon is behind the camera and there is no ground.
    const s = scene({ lookAtId: 'star', latRad: 0, lonRad: 0 });
    expect(s.horizon).toHaveLength(0);
    const { container } = render(<SkyView scene={s} mode="known" />);
    expect(container.querySelector('path.sky-ground')).toBeNull();
  });
});
