/*
 * Top navigation: brand, the three tabs (a keyboard-navigable tablist), and the
 * star's identity metadata. Tab selection is the only cross-cutting state here.
 */
import { useAppState, type TabId } from '../state/store';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'topdown', label: 'Top-Down' },
  { id: 'known', label: 'What We Know' },
  { id: 'spec', label: 'Speculation' },
];

export function NavBar(): JSX.Element {
  const { state, dispatch } = useAppState();

  return (
    <nav className="nav">
      <div className="nav-brand-group">
        <span className="nav-brand">TRAPPIST-1</span>
        <span className="nav-kicker">Orrery</span>
      </div>
      <div className="tablist" role="tablist" aria-label="View">
        {TABS.map((t) => {
          const selected = state.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              className="tab-btn"
              onClick={() => dispatch({ type: 'setTab', tab: t.id })}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div className="nav-meta">
        M8V ultracool dwarf
        <br />
        40.7 ly · Aquarius
      </div>
    </nav>
  );
}
