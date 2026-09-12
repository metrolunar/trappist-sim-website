import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { AppStateProvider } from './state/AppState';

function renderApp() {
  return render(
    <AppStateProvider>
      <App />
    </AppStateProvider>,
  );
}

describe('App shell', () => {
  it('renders the three tabs', () => {
    renderApp();
    const tablist = screen.getByRole('tablist', { name: 'View' });
    expect(within(tablist).getByRole('tab', { name: 'Top-Down' })).toBeInTheDocument();
    expect(within(tablist).getByRole('tab', { name: 'What We Know' })).toBeInTheDocument();
    expect(within(tablist).getByRole('tab', { name: 'Speculation' })).toBeInTheDocument();
  });

  it('opens Top-Down by default with its heading', () => {
    renderApp();
    expect(
      screen.getByRole('heading', { name: 'Two compact systems, same scale' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Top-Down' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('switches tabs without resetting the clock', async () => {
    const user = userEvent.setup();
    renderApp();

    // Change speed, then switch tabs; the selection must persist.
    await user.click(screen.getByRole('radio', { name: '8 d/s' }));
    expect(screen.getByRole('radio', { name: '8 d/s' })).toBeChecked();

    await user.click(screen.getByRole('tab', { name: 'What We Know' }));
    expect(screen.getByRole('heading', { name: /Sky from TRAPPIST-1 e/ })).toBeInTheDocument();
    // Shared transport persists across the tab switch.
    expect(screen.getByRole('radio', { name: '8 d/s' })).toBeChecked();
  });

  it('labels the What We Know sky as modeled, not verified', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('tab', { name: 'What We Know' }));
    expect(screen.getByText('Measured sizes · modeled sky')).toBeInTheDocument();
    expect(screen.queryByText('Verified data only')).not.toBeInTheDocument();
  });

  it('shows the speculative disclaimer only on Speculation', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('tab', { name: 'Speculation' }));
    expect(screen.getByText(/Surfaces here are/)).toBeInTheDocument();
    expect(screen.getByText('Speculative surfaces')).toBeInTheDocument();
  });

  it('lets keyboard users move between tabs with the arrow keys', async () => {
    const user = userEvent.setup();
    renderApp();

    const top = screen.getByRole('tab', { name: 'Top-Down' });
    top.focus();
    expect(top).toHaveFocus();

    // Right arrow moves focus AND selection to the next tab (automatic activation).
    await user.keyboard('{ArrowRight}');
    const known = screen.getByRole('tab', { name: 'What We Know' });
    expect(known).toHaveFocus();
    expect(known).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: /Sky from TRAPPIST-1/ })).toBeInTheDocument();

    // It reaches every tab and wraps around at the end.
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Speculation' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(top).toHaveFocus();
    expect(top).toHaveAttribute('aria-selected', 'true');

    // Left wraps the other way; Home/End jump to the ends.
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Speculation' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(top).toHaveFocus();
  });

  it('keeps observer and scale selections across a tab switch', async () => {
    const user = userEvent.setup();
    renderApp();

    // On Top-Down, pick the non-default scale.
    await user.click(screen.getByRole('radio', { name: 'Fit each' }));
    expect(screen.getByRole('radio', { name: 'Fit each' })).toBeChecked();

    // On What We Know, choose a specific observer, target, and dark side.
    await user.click(screen.getByRole('tab', { name: 'What We Know' }));
    await user.selectOptions(screen.getByLabelText('You are standing on'), 'f');
    await user.selectOptions(screen.getByLabelText('Looking toward'), 'b');
    await user.click(screen.getByRole('radio', { name: 'Dark side' }));
    expect(screen.getByRole('radio', { name: 'Dark side' })).toBeChecked();

    // Leave for Top-Down and come back: the surface selections must persist…
    await user.click(screen.getByRole('tab', { name: 'Top-Down' }));
    expect(screen.getByRole('radio', { name: 'Fit each' })).toBeChecked();
    await user.click(screen.getByRole('tab', { name: 'What We Know' }));
    expect(screen.getByLabelText('You are standing on')).toHaveValue('f');
    expect(screen.getByLabelText('Looking toward')).toHaveValue('b');
    expect(screen.getByRole('radio', { name: 'Dark side' })).toBeChecked();
  });

  it('flips the hemisphere at the ±90° terminator (Star-facing acts at lon 90°)', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('tab', { name: 'What We Know' }));

    // Drag longitude to exactly 90° (the terminator, classed as the dark side).
    const lon = screen.getByLabelText(/Longitude from substellar/);
    fireEvent.change(lon, { target: { value: '90' } });
    expect(screen.getByRole('radio', { name: 'Dark side' })).toBeChecked();

    // Clicking Star-facing must now actually switch to the day hemisphere.
    await user.click(screen.getByRole('radio', { name: 'Star-facing' }));
    expect(screen.getByRole('radio', { name: 'Star-facing' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Dark side' })).not.toBeChecked();
  });
});
