import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Icon, { type IconName } from './components/Icon';
import { Btn, EmptyState, SectionTitle } from './components/ui';
import Home, { go } from './pages/Home';
import Draft from './pages/Draft';
import Builder from './pages/Builder';
import Players from './pages/Players';
import Compare from './pages/Compare';
import Simulator from './pages/Simulator';
import Challenges from './pages/Challenges';
import History from './pages/History';
import Settings from './pages/Settings';
import Results from './pages/Results';
import { decodeSquad } from './lib/share';
import type { I18nKey } from './lib/i18n';

const NAV: { route: string; icon: IconName; key: I18nKey }[] = [
  { route: 'home', icon: 'home', key: 'home' },
  { route: 'draft', icon: 'draft', key: 'draft' },
  { route: 'builder', icon: 'builder', key: 'builder' },
  { route: 'players', icon: 'players', key: 'players' },
  { route: 'compare', icon: 'compare', key: 'compare' },
  { route: 'simulator', icon: 'sim', key: 'simulator' },
  { route: 'challenges', icon: 'trophy', key: 'challenges' },
  { route: 'history', icon: 'history', key: 'history' },
  { route: 'settings', icon: 'settings', key: 'settings' },
];

function useHashRoute(): string {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const fn = () => { setHash(location.hash); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return hash.replace(/^#\/?/, '');
}

function SquadView({ encoded }: { encoded: string }) {
  const { editions, loading, t } = useApp();
  const shared = decodeSquad(encoded);
  if (loading) return <p className="py-16 text-center text-[#9aa79c]">Loading squad…</p>;
  if (!shared) {
    return <EmptyState title="Invalid squad link" body="This share link could not be decoded."
      action={<Btn variant="primary" onClick={() => go('#/home')}>{t('home')}</Btn>} />;
  }
  const data = editions.get(shared.e) ?? null;
  if (!data) {
    return <EmptyState title={`Edition "${shared.e}" not available`}
      body="This squad was shared from an edition that is not loaded here (it may be a custom import on another device)."
      action={<Btn variant="primary" onClick={() => go('#/home')}>{t('home')}</Btn>} />;
  }
  return (
    <div>
      <SectionTitle sub={`Shared squad · ${shared.e.toUpperCase()}`}>{shared.n ?? 'Shared Squad'}</SectionTitle>
      <Results data={data} edition={shared.e} formationId={shared.f} ids={shared.p}
        benchIds={shared.b} captainId={shared.c}
        actions={<Btn variant="primary" icon="draft" onClick={() => go('#/draft')}>{t('startDraft')}</Btn>} />
    </div>
  );
}

function Shell() {
  const route = useHashRoute();
  const { t, toast, loading, compareIds, prefs, setPrefs } = useApp();
  const page = route.split(/[/?]/)[0] || 'home';
  const squadEncoded = page === 'squad' ? route.slice('squad/'.length).split('?')[0] ?? '' : null;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-[#20271f] bg-[#0a0c0a]/92 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => go('#/home')} className="flex items-center gap-2.5" aria-label="ULTIMATE FC home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22e07a] text-[#06130b]">
              <Icon name="shield" size={21} />
            </span>
            <span className="text-start leading-none">
              <span className="block text-[15px] font-black tracking-wide">ULTIMATE FC</span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#9aa79c]">Draft</span>
            </span>
          </button>
          <nav className="ms-4 hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <button key={n.route} type="button" onClick={() => go(`#/${n.route}`)}
                aria-current={page === n.route ? 'page' : undefined}
                className={`relative rounded-xl px-3 py-2 text-sm font-bold transition ${
                  page === n.route ? 'bg-[#22e07a]/12 text-[#22e07a]' : 'text-[#c9d4ca] hover:bg-[#181d18]'}`}>
                {t(n.key)}
                {n.route === 'compare' && compareIds.length > 0 && (
                  <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d4af37] px-1 text-[10px] font-black text-[#191407]">
                    {compareIds.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <button type="button" className="ms-auto rounded-xl bg-[#181d18] px-3 py-2 text-sm font-extrabold lg:ms-0"
            aria-label="Toggle language / تغییر زبان"
            onClick={() => setPrefs({ lang: prefs.lang === 'en' ? 'fa' : 'en' })}>
            {prefs.lang === 'en' ? 'فارسی' : 'EN'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        {loading ? (
          <div className="py-24 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-[#262e26] border-t-[#22e07a]" role="status" aria-label="Loading" />
            <p className="mt-4 font-bold text-[#9aa79c]">Loading player database…</p>
          </div>
        ) : squadEncoded !== null ? <SquadView encoded={squadEncoded} />
          : page === 'draft' ? <Draft key={route} />
          : page === 'builder' ? <Builder />
          : page === 'players' ? <Players />
          : page === 'compare' ? <Compare />
          : page === 'simulator' ? <Simulator />
          : page === 'challenges' ? <Challenges />
          : page === 'history' ? <History />
          : page === 'settings' ? <Settings />
          : <Home />}
      </main>

      <footer className="mx-auto hidden max-w-7xl px-6 pb-8 text-xs text-[#5f6d61] lg:block">
        ULTIMATE FC — fan-made draft tool. Not affiliated with EA Sports. Chemistry is a documented approximation.
      </footer>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#20271f] bg-[#0c0f0c]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Main">
        <div className="grid grid-cols-5">
          {NAV.slice(0, 4).map((n) => (
            <button key={n.route} type="button" onClick={() => go(`#/${n.route}`)}
              aria-current={page === n.route ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold ${page === n.route ? 'text-[#22e07a]' : 'text-[#9aa79c]'}`}>
              <Icon name={n.icon} size={21} />{t(n.key)}
            </button>
          ))}
          <div className="relative">
            <select aria-label="More pages" value=""
              onChange={(e) => { if (e.target.value) go(`#/${e.target.value}`); }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
              <option value="">More</option>
              {NAV.slice(4).map((n) => <option key={n.route} value={n.route}>{t(n.key)}</option>)}
            </select>
            <div className={`pointer-events-none flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold ${
              NAV.slice(4).some((n) => n.route === page) ? 'text-[#22e07a]' : 'text-[#9aa79c]'}`}>
              <Icon name="grid" size={21} />More
            </div>
          </div>
        </div>
      </nav>

      {toast && (
        <div role="status" className="rise-in fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[#22e07a] px-5 py-3 font-extrabold text-[#06130b] shadow-2xl lg:bottom-8">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
