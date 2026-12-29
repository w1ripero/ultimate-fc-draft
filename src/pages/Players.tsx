import { useMemo, useState } from 'react';
import type { Player } from '../types';
import { useApp } from '../context/AppContext';
import { matchesQuery } from '../lib/search';
import { ALL_POSITIONS, lineOf } from '../lib/positions';
import { derivedTier, TIER_LABEL, type Tier } from '../lib/rating';
import PlayerCard, { ClubCrest } from '../components/PlayerCard';
import PlayerDetail from '../components/PlayerDetail';
import { Btn, EmptyState, SectionTitle, inputCls, labelCls } from '../components/ui';
import Icon from '../components/Icon';
import { nationCode } from '../lib/nations';
import { go } from './Home';

type SortKey = 'ovr' | 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy' | 'name';
const PAGE = 60;

export default function Players() {
  const { t, data, editions, edition, setPrefs, compareIds, toggleCompare, sendToBuilder, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [minOvr, setMinOvr] = useState(40);
  const [maxOvr, setMaxOvr] = useState(99);
  const [group, setGroup] = useState('ALL');
  const [position, setPosition] = useState('ALL');
  const [club, setClub] = useState('ALL');
  const [league, setLeague] = useState('ALL');
  const [nation, setNation] = useState('ALL');
  const [tier, setTier] = useState('ALL');
  const [gender, setGender] = useState('ALL');
  const [sort, setSort] = useState<SortKey>('ovr');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(0);
  const [inspect, setInspect] = useState<Player | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const facets = useMemo(() => {
    if (!data) return { clubs: [] as string[], leagues: [] as string[], nations: [] as string[], genders: [] as string[] };
    const uniq = (fn: (p: Player) => string | undefined) =>
      [...new Set(data.players.map(fn).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b));
    return { clubs: uniq((p) => p.club), leagues: uniq((p) => p.lg), nations: uniq((p) => p.nat), genders: uniq((p) => p.gen) };
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    let pool = data.players.filter((p) =>
      p.ovr >= minOvr && p.ovr <= maxOvr
      && (group === 'ALL' || lineOf(p.pos) === group)
      && (position === 'ALL' || p.pos === position || p.alt.includes(position))
      && (club === 'ALL' || p.club === club)
      && (league === 'ALL' || p.lg === league)
      && (nation === 'ALL' || p.nat === nation)
      && (tier === 'ALL' || derivedTier(p.ovr) === tier)
      && (gender === 'ALL' || p.gen === gender)
      && matchesQuery([p.n, p.fn, p.club, p.nat], query));
    pool = [...pool].sort((a, b) => sort === 'name' ? a.n.localeCompare(b.n) : b[sort] - a[sort] || b.ovr - a.ovr);
    return pool;
  }, [data, query, minOvr, maxOvr, group, position, club, league, nation, tier, gender, sort]);

  if (!data) {
    return <EmptyState title="Player database not loaded" body={t('noData')}
      action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />;
  }

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const safePage = Math.min(page, pages - 1);
  const pagePlayers = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(0); };

  const select = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <div>
      <label className={labelCls}>{label}</label>
      <select className={inputCls} value={value} onChange={(e) => resetPage(onChange)(e.target.value)} aria-label={label}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  const compareBtn = (p: Player) => (
    <button type="button" aria-label={`${compareIds.includes(p.id) ? 'Remove from' : 'Add to'} compare: ${p.n}`}
      aria-pressed={compareIds.includes(p.id)} onClick={() => toggleCompare(p.id)}
      className={`rounded-full p-1.5 shadow-lg transition hover:scale-110 ${compareIds.includes(p.id) ? 'bg-[#d4af37] text-[#191407]' : 'bg-[#22e07a] text-[#06130b]'}`}>
      <Icon name="compare" size={15} />
    </button>
  );

  return (
    <div className="rise-in">
      <SectionTitle sub={`${data.players.length.toLocaleString()} ${t('playersCount')} · ${edition.toUpperCase()}${data.meta.season ? ` ${data.meta.season}` : ''}`}>
        {t('players')}
      </SectionTitle>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Icon name="search" size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#9aa79c]" />
          <input className={`${inputCls} ps-9`} type="search" placeholder={t('search')} value={query}
            onChange={(e) => resetPage(setQuery)(e.target.value)} aria-label={t('search')} />
        </div>
        <Btn icon="settings" onClick={() => setShowFilters(!showFilters)} ariaLabel="Toggle filters">
          Filters {showFilters ? '▲' : '▼'}
        </Btn>
        <div className="flex overflow-hidden rounded-xl border border-[#262e26]" role="group" aria-label="View mode">
          <button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}
            className={`p-2.5 ${view === 'grid' ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18]'}`}><Icon name="grid" size={18} /></button>
          <button type="button" aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}
            className={`p-2.5 ${view === 'list' ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18]'}`}><Icon name="list" size={18} /></button>
        </div>
        {compareIds.length > 0 && (
          <Btn variant="primary" icon="compare" onClick={() => go('#/compare')}>
            {t('compare')} ({compareIds.length})
          </Btn>
        )}
      </div>

      {showFilters && (
        <div className="mt-4 grid gap-3 rounded-3xl border border-[#262e26] bg-[#121612] p-4 sm:grid-cols-2 lg:grid-cols-4">
          {select(t('edition'), edition, (v) => setPrefs({ edition: v }),
            [...editions.values()].map((e) => [e.meta.edition, e.meta.edition.toUpperCase()] as [string, string]))}
          {select('Position group', group, setGroup, [['ALL', 'All groups'], ['GK', 'Goalkeepers'], ['DEF', 'Defenders'], ['MID', 'Midfielders'], ['FWD', 'Forwards']])}
          {select('Exact position', position, setPosition, [['ALL', 'All positions'], ...ALL_POSITIONS.map((p) => [p, p] as [string, string])])}
          {select('Derived tier', tier, setTier, [['ALL', 'All tiers'], ...(Object.keys(TIER_LABEL) as Tier[]).map((k) => [k, TIER_LABEL[k]] as [string, string])])}
          {select('League', league, setLeague, [['ALL', 'All leagues'], ...facets.leagues.map((l) => [l, l] as [string, string])])}
          {select('Club', club, setClub, [['ALL', 'All clubs'], ...facets.clubs.map((c) => [c, c] as [string, string])])}
          {select('Nation', nation, setNation, [['ALL', 'All nations'], ...facets.nations.map((n) => [n, n] as [string, string])])}
          {facets.genders.length > 1 && select('Gender', gender, setGender, [['ALL', 'All'], ...facets.genders.map((g) => [g, g] as [string, string])])}
          <div>
            <label className={labelCls}>Rating range {minOvr}–{maxOvr}</label>
            <div className="flex items-center gap-2">
              <input type="range" min={40} max={99} value={minOvr} aria-label="Minimum rating"
                onChange={(e) => resetPage(setMinOvr)(Math.min(Number(e.target.value), maxOvr))} className="flex-1" />
              <input type="range" min={40} max={99} value={maxOvr} aria-label="Maximum rating"
                onChange={(e) => resetPage(setMaxOvr)(Math.max(Number(e.target.value), minOvr))} className="flex-1" />
            </div>
            <div className="mt-1 flex gap-2">
              <input type="number" className={inputCls} value={minOvr} min={40} max={99} aria-label="Minimum rating value"
                onChange={(e) => resetPage(setMinOvr)(Number(e.target.value) || 40)} />
              <input type="number" className={inputCls} value={maxOvr} min={40} max={99} aria-label="Maximum rating value"
                onChange={(e) => resetPage(setMaxOvr)(Number(e.target.value) || 99)} />
            </div>
          </div>
          {select('Sort by', sort, (v) => setSort(v as SortKey),
            [['ovr', 'Overall'], ['pac', 'Pace'], ['sho', 'Shooting'], ['pas', 'Passing'], ['dri', 'Dribbling'], ['def', 'Defending'], ['phy', 'Physical'], ['name', 'Name']] as [string, string][])}
          <div className="flex items-end">
            <Btn icon="refresh" onClick={() => {
              setQuery(''); setMinOvr(40); setMaxOvr(99); setGroup('ALL'); setPosition('ALL');
              setClub('ALL'); setLeague('ALL'); setNation('ALL'); setTier('ALL'); setGender('ALL'); setPage(0);
            }}>Reset filters</Btn>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#9aa79c]">
        <span><strong className="text-[#eef3ee]">{filtered.length.toLocaleString()}</strong> players found</span>
        <span>Page {safePage + 1} of {pages}</span>
        <span className="ms-auto flex gap-2">
          <Btn disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>← Prev</Btn>
          <Btn disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>Next →</Btn>
        </span>
      </div>

      {pagePlayers.length === 0 ? (
        <div className="mt-6"><EmptyState title="No players match" body="Loosen the filters or clear the search." /></div>
      ) : view === 'grid' ? (
        <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
          {pagePlayers.map((p) => (
            <div key={p.id} className="relative">
              <PlayerCard player={p} size="md" onClick={() => setInspect(p)} selected={compareIds.includes(p.id)} />
              <div className="absolute -right-1.5 -top-1.5">{compareBtn(p)}</div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="mt-4 space-y-1.5">
          {pagePlayers.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-[#262e26] bg-[#121612] px-3 py-2.5">
              <button type="button" onClick={() => setInspect(p)} className="flex min-w-0 flex-1 items-center gap-3 text-start"
                aria-label={`${p.n}, ${p.ovr} ${p.pos}`}>
                <span className="w-10 text-xl font-black text-[#22e07a]">{p.ovr}</span>
                <span className="w-12 text-xs font-extrabold">{p.pos}<span className="block text-[10px] font-semibold text-[#9aa79c]">{p.alt.join(' ')}</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p.n}</span>
                  <span className="block truncate text-xs text-[#9aa79c]">{p.club} · {p.lg} · {p.nat}</span>
                </span>
                <span className="hidden gap-3 text-xs font-bold text-[#9aa79c] md:flex">
                  <span>PAC {p.pac}</span><span>SHO {p.sho}</span><span>PAS {p.pas}</span>
                  <span>DRI {p.dri}</span><span>DEF {p.def}</span><span>PHY {p.phy}</span>
                </span>
                <span className="rounded bg-[#232a23] px-1.5 py-0.5 text-[10px] font-extrabold">{nationCode(p.nat)}</span>
                <ClubCrest club={p.club} size={24} />
              </button>
              {compareBtn(p)}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 flex justify-center gap-2">
        <Btn disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>← Prev</Btn>
        <span className="flex items-center text-sm text-[#9aa79c]">{safePage + 1} / {pages}</span>
        <Btn disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>Next →</Btn>
      </div>

      {inspect && (
        <PlayerDetail player={inspect} onClose={() => setInspect(null)} actions={[
          { label: compareIds.includes(inspect.id) ? 'Remove from compare' : 'Add to compare', onClick: () => toggleCompare(inspect.id) },
          { label: 'Add to Squad Builder', onClick: () => { sendToBuilder(inspect.id); setInspect(null); go('#/builder'); showToast(`${inspect.n} sent to builder`); } },
        ]} />
      )}
    </div>
  );
}
