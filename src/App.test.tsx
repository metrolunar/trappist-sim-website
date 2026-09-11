import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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
});
