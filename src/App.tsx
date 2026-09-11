/*
 * App shell: fixed navigation and transport with a scrolling tab region between
 * them. All three tabs share one clock (the transport) and one selection state.
 */
import { NavBar } from './components/NavBar';
import { TransportBar } from './components/TransportBar';
import { TopDownTab } from './components/tabs/TopDownTab';
import { SurfaceTab } from './components/tabs/SurfaceTab';
import { useAppState } from './state/store';

function ActiveTab(): JSX.Element {
  const { state } = useAppState();
  switch (state.tab) {
    case 'topdown':
      return <TopDownTab />;
    case 'known':
      return <SurfaceTab mode="known" />;
    case 'spec':
      return <SurfaceTab mode="spec" />;
  }
}

export function App(): JSX.Element {
  return (
    <div className="app-shell">
      <NavBar />
      <main className="content">
        <ActiveTab />
      </main>
      <TransportBar />
    </div>
  );
}
