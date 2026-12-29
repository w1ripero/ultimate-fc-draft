import { useApp } from '../context/AppContext';
import { Btn, EmptyState, Stat, labelCls } from '../components/ui';
import Icon from '../components/Icon';
import { CHALLENGES } from '../lib/challenges';
import { getFormation } from '../lib/formations';

export const go = (route: string) => { location.hash = route; };

export default function Home() {
  const { t, data, editions, edition, setPrefs, draft, history, loading } = useApp();
  const avgRating = history.length ? Math.round(history.reduce((a, h) => a + h.rating, 0) / history.length) : 0;
  const avgChem = history.length ? Math.round(history.reduce((a, h) => a + h.chem, 0) / history.length) : 0;
  const bestRating = history.length ? Math.max(...history.map((h) => h.rating)) : 0;
  const draftProgress = draft ? draft.slots.filter((s) => s.playerId).length : 0;

  const randomChallenge = () => {
    const pool = CHALLENGES.filter((c) => c.id !== 'random' && !c.needsParam);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    go(`#/draft?challenge=${pick?.id ?? 'mystery'}`);
  };

  return (
    <div className="rise-in">
      <section className="relative overflow-hidden rounded-3xl border border-[#262e26] bg-[#0e130e] px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#22e07a]/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#22e07a]">
            <Icon name="bolt" size={15} /> ULTIMATE FC
          </div>
          <h1 className="mt-3 text-4xl font-black leading-[1.02] tracking-tight sm:text-6xl">
            Draft your<br />dream XI.
          </h1>
          <p className="mt-4 max-w-lg text-base text-[#b8c4ba]">{t('heroSub')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {draft && draftProgress > 0 && draftProgress < 23 ? (
              <Btn variant="primary" icon="play" onClick={() => go('#/draft')}>
                {t('resumeDraft')} ({draftProgress}/23)
              </Btn>
            ) : (
              <Btn variant="primary" icon="draft" onClick={() => go('#/draft')}>{t('startDraft')}</Btn>
            )}
            <Btn icon="dice" onClick={randomChallenge}>{t('randomChallenge')}</Btn>
            <Btn icon="history" onClick={() => go('#/history')}>{t('draftHistory')}</Btn>
          </div>
        </div>
      </section>

      {!loading && !data && (
        <div className="mt-6">
          <EmptyState title="Player database not loaded" body={t('noData')}
            action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />
        </div>
      )}

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#262e26] bg-[#121612] p-6">
          <h2 className="text-lg font-black">{t('database')}</h2>
          {editions.size > 0 ? (
            <>
              <label className={`${labelCls} mt-4`} htmlFor="home-edition">{t('edition')}</label>
              <div className="flex flex-wrap gap-2" id="home-edition">
                {[...editions.values()].map((e) => (
                  <button key={e.meta.edition} type="button" onClick={() => setPrefs({ edition: e.meta.edition })}
                    aria-pressed={edition === e.meta.edition}
                    className={`rounded-xl px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide transition ${
                      edition === e.meta.edition ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18] text-[#c9d4ca] hover:bg-[#20271f]'}`}>
                    {e.meta.edition}{e.meta.season ? ` · ${e.meta.season}` : ''}
                  </button>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                <Stat label={t('playersCount')} value={data?.players.length.toLocaleString() ?? 0} accent />
                <Stat label="Top OVR" value={data?.players[0]?.ovr ?? '—'} />
                <Stat label="Editions" value={editions.size} />
              </div>
              {data?.meta.source && (
                <p className="mt-4 text-xs leading-relaxed text-[#9aa79c]">
                  Source: {data.meta.sourceUrl
                    ? <a className="text-[#22e07a] underline" href={data.meta.sourceUrl} target="_blank" rel="noreferrer">{data.meta.source}</a>
                    : data.meta.source}
                  {data.meta.license ? ` · ${data.meta.license}` : ''}
                  {data.meta.snapshot ? ` · Snapshot ${data.meta.snapshot}` : ''}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-[#9aa79c]">{loading ? 'Loading…' : t('noData')}</p>
          )}
        </div>

        <div className="rounded-3xl border border-[#262e26] bg-[#121612] p-6">
          <h2 className="text-lg font-black">{t('draftStats')}</h2>
          {history.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Drafts" value={history.length} />
              <Stat label="Avg rating" value={avgRating} />
              <Stat label="Avg chem" value={`${avgChem}/33`} />
              <Stat label="Best rating" value={bestRating} accent />
            </div>
          ) : (
            <p className="mt-3 text-sm text-[#9aa79c]">No completed drafts yet — your stats will appear here after your first draft.</p>
          )}
          {history.length > 0 && (
            <ul className="mt-5 space-y-2">
              {history.slice(0, 4).map((h) => (
                <li key={h.id} className="flex items-center gap-3 rounded-xl bg-[#181d18] px-3 py-2.5 text-sm">
                  <span className="font-black text-[#22e07a]">{h.rating}</span>
                  <span className="font-bold">{h.chem}/33 chem</span>
                  <span className="text-[#9aa79c]">{getFormation(h.formationId).name} · {h.edition.toUpperCase()}</span>
                  <span className="ms-auto text-xs text-[#9aa79c]">{new Date(h.completedAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <Btn icon="history" onClick={() => go('#/history')}>{t('viewAll')}</Btn>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {([
          ['builder', t('builder'), 'Build any XI with live chemistry', '#/builder'],
          ['players', t('players'), 'Search & filter the full database', '#/players'],
          ['sim', t('simulator'), 'Pit two squads against each other', '#/simulator'],
          ['trophy', t('challenges'), 'One league, mystery, budget caps…', '#/challenges'],
        ] as const).map(([icon, title, sub, route]) => (
          <button key={route} type="button" onClick={() => go(route)}
            className="rounded-3xl border border-[#262e26] bg-[#121612] p-5 text-start transition hover:border-[#22e07a]/50 hover:bg-[#151b15]">
            <Icon name={icon} size={26} className="text-[#22e07a]" />
            <div className="mt-3 font-black">{title}</div>
            <div className="mt-1 text-sm text-[#9aa79c]">{sub}</div>
          </button>
        ))}
      </section>
    </div>
  );
}
