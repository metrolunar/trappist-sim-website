/*
 * Top navigation: brand, the three tabs (a keyboard-navigable tablist), and the
 * star's identity metadata. Tab selection is the only cross-cutting state here.
 */
import { useRef, type KeyboardEvent } from 'react';
import { useAppState, type TabId } from '../state/store';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'topdown', label: 'Top-Down' },
  { id: 'known', label: 'What We Know' },
  { id: 'spec', label: 'Speculation' },
];

export function NavBar(): JSX.Element {
  const { state, dispatch } = useAppState();
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // WAI-ARIA tablist keyboard support: arrows (and Home/End) move focus among
  // the tabs and select as they go (automatic activation — the panels are
  // cheap). Only the selected tab is a tab stop (roving tabIndex), so once
  // focus is inside the tablist, Tab leaves it for the page rather than
  // stepping through every tab.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let next = index;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % TABS.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + TABS.length) % TABS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = TABS.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    dispatch({ type: 'setTab', tab: TABS[next]!.id });
    btnRefs.current[next]?.focus();
  };

  return (
    <nav className="nav">
      <div className="nav-brand-group">
        <span className="nav-brand">TRAPPIST-1</span>
        <span className="nav-kicker">Orrery</span>
      </div>
      <div className="tablist" role="tablist" aria-label="View">
        {TABS.map((t, i) => {
          const selected = state.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              className="tab-btn"
              onClick={() => dispatch({ type: 'setTab', tab: t.id })}
              onKeyDown={(e) => onKeyDown(e, i)}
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
