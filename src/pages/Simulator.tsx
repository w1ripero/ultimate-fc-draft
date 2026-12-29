import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getFormation } from '../lib/formations';
import { randomXI, squadSummary } from '../lib/squad';
import { simulateMatch, DEFAULT_TACTICS, type MatchResult, type Tactics, type TeamInput } from '../lib/simulator';
import { randomSeed } from '../lib/rng';
import { Btn, EmptyState, SectionTitle, inputCls, labelCls } from '../components/ui';
import Icon from '../components/Icon';
import { go } from './Home';

interface TeamChoice { kind: 'squad' | 'history' | 'random' | 'draft'; id: string; label: string }

export default function Simulator() {
  const { t, data, edition, squads, history, draft } = useApp();
  const [homeSel, setHomeSel] = useState('random:home');
  const [awaySel, setAwaySel] = useState('random:away');
  const [homeTactics, setHomeTactics] = useState<Tactics>(DEFAULT_TACTICS);
  const [awayTactics, setAwayTactics] = useState<Tactics>(DEFAULT_TACTICS);
  const [seed, setSeed] = useState(randomSeed());
  const [result, setResult] = useState<MatchResult | null>(null);
  const [minute, setMinute] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<number | undefined>(undefined);

  const choices = useMemo<TeamChoice[]>(() => [
    ...squads.map((s) => ({ kind: 'squad' as const, id: `squad:${s.id}`, label: `Squad: ${s.name}` })),
    ...history.slice(0, 20).map((h) => ({
      kind: 'history' as const, id: `history:${h.id}`,
      label: `Draft ${new Date(h.completedAt).toLocaleDateString()} · ${h.rating} rating · ${h.chem}/33`,
    })),
    ...(draft && draft.slots.slice(0, 11).every((s) => s.playerId)
      ? [{ kind: 'draft' as const, id: 'draft:current', label: 'Current draft XI' }] : []),
    { kind: 'random', id: 'random:home', label: 'Random XI (home seed)' },
    { kind: 'random', id: 'random:away', label: 'Random XI (away seed)' },
  ], [squads, history, draft]);

  useEffect(() => {
    if (!playing || !result) return;
    timer.current = window.setInterval(() => {
      setMinute((m) => {
        if (m >= 90) { setPlaying(false); return 90; }
        return m + 1;
      });
    }, 220 / speed);
    return () => window.clearInterval(timer.current);
  }, [playing, result, speed]);

  if (!data) {
    return <EmptyState title="Player database not loaded" body={t('noData')}
      action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />;
  }

  const buildTeam = (sel: string, name: string, tactics: Tactics): TeamInput => {
    let formationId = '433';
    let ids: (string | null)[];
    if (sel.startsWith('squad:')) {
      const s = squads.find((x) => `squad:${x.id}` === sel);
      formationId = s?.formationId ?? '433';
      ids = s?.slots ?? randomXI(data, formationId, `${seed}:${name}`);
      name = s?.name ?? name;
    } else if (sel.startsWith('history:')) {
      const h = history.find((x) => `history:${x.id}` === sel);
      formationId = h?.formationId ?? '433';
      ids = h?.playerIds ?? randomXI(data, formationId, `${seed}:${name}`);
      name = `Draft XI (${h?.rating ?? '?'})`;
    } else if (sel === 'draft:current' && draft) {
      formationId = draft.formationId;
      ids = draft.slots.slice(0, 11).map((s) => s.playerId);
      name = 'Your Draft XI';
    } else {
      ids = randomXI(data, formationId, `${seed}:${sel}`);
      name = sel === 'random:home' ? 'Random Home' : 'Random Away';
    }
    const summary = squadSummary(data, formationId, ids);
    return {
      name, xi: summary.xi, slotPositions: getFormation(formationId).slots.map((s) => s.pos),
      rating: summary.rating, chem: summary.chem.total, tactics,
    };
  };

  const kickOff = () => {
    const home = buildTeam(homeSel, 'Home', homeTactics);
    const away = buildTeam(awaySel, 'Away', awayTactics);
    setResult(simulateMatch(home, away, seed));
    setMinute(0);
    setPlaying(true);
  };

  const visibleEvents = result ? result.events.filter((e) => e.minute <= minute) : [];
  const liveScore: [number, number] = [
    visibleEvents.filter((e) => e.type === 'goal' && e.team === 0).length,
    visibleEvents.filter((e) => e.type === 'goal' && e.team === 1).length,
  ];
  const finished = result !== null && minute >= 90;

  const tacticsForm = (label: string, sel: string, setSel: (v: string) => void, tactics: Tactics, setTactics: (t: Tactics) => void) => (
    <div className="rounded-3xl border border-[#262e26] bg-[#121612] p-5">
      <h2 className="mb-3 font-black">{label}</h2>
      <label className={labelCls}>Team</label>
      <select className={inputCls} value={sel} onChange={(e) => setSel(e.target.value)} aria-label={`${label} team`}>
        {choices.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div>
          <label className={labelCls}>Mentality</label>
          <select className={inputCls} value={tactics.mentality} aria-label={`${label} mentality`}
            onChange={(e) => setTactics({ ...tactics, mentality: e.target.value as Tactics['mentality'] })}>
            <option value="defensive">Defensive</option><option value="balanced">Balanced</option><option value="attacking">Attacking</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Tempo</label>
          <select className={inputCls} value={tactics.tempo} aria-label={`${label} tempo`}
            onChange={(e) => setTactics({ ...tactics, tempo: e.target.value as Tactics['tempo'] })}>
            <option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Pressing</label>
          <select className={inputCls} value={tactics.pressing} aria-label={`${label} pressing`}
            onChange={(e) => setTactics({ ...tactics, pressing: e.target.value as Tactics['pressing'] })}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="rise-in">
      <SectionTitle sub={`${t('simNote')} Strength = rating + chemistry bonus; attack/midfield/defense/GK units and tactics shape expected goals (Poisson, seeded).`}>
        {t('simulator')}
      </SectionTitle>

      <div className="grid gap-4 lg:grid-cols-2">
        {tacticsForm('Home', homeSel, setHomeSel, homeTactics, setHomeTactics)}
        {tacticsForm('Away', awaySel, setAwaySel, awayTactics, setAwayTactics)}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className={labelCls} htmlFor="sim-seed">{t('seed')} (deterministic)</label>
          <div className="flex gap-2">
            <input id="sim-seed" className={`${inputCls} w-36`} value={seed} onChange={(e) => setSeed(e.target.value.toUpperCase())} />
            <Btn icon="dice" ariaLabel="Random seed" onClick={() => setSeed(randomSeed())} />
          </div>
        </div>
        <Btn variant="primary" icon="play" className="py-3" onClick={kickOff}>Kick off · {edition.toUpperCase()}</Btn>
        {squads.length === 0 && history.length === 0 && (
          <span className="text-sm text-[#9aa79c]">
            Tip: <button type="button" className="font-bold text-[#22e07a] underline" onClick={() => go('#/builder')}>build a squad</button> or{' '}
            <button type="button" className="font-bold text-[#22e07a] underline" onClick={() => go('#/draft')}>finish a draft</button> to simulate your own XI.
          </span>
        )}
      </div>

      {result && (
        <div className="mt-6 overflow-hidden rounded-3xl border border-[#262e26] bg-[#0e130e]">
          <div className="flex items-center justify-center gap-4 px-4 py-6 text-center sm:gap-8">
            <div className="min-w-0 flex-1">
              <div className="truncate font-black sm:text-lg">Home</div>
              <div className="text-xs text-[#9aa79c]">Strength {result.models[0].strength} · xG {result.models[0].xg}</div>
            </div>
            <div className="text-5xl font-black tracking-tight sm:text-6xl">
              {liveScore[0]}<span className="mx-2 text-[#3d4d3d]">–</span>{liveScore[1]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-black sm:text-lg">Away</div>
              <div className="text-xs text-[#9aa79c]">Strength {result.models[1].strength} · xG {result.models[1].xg}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-y border-[#262e26] bg-[#121612] px-4 py-2.5">
            <span className="w-14 font-black text-[#22e07a]">{finished ? 'FT' : `${minute}'`}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#232a23]">
              <div className="h-full bg-[#22e07a] transition-all" style={{ width: `${(minute / 90) * 100}%` }} />
            </div>
            <Btn ariaLabel={playing ? 'Pause' : 'Play'} icon={playing ? 'pause' : 'play'} className="px-3 py-1.5"
              onClick={() => { if (finished) { setMinute(0); setPlaying(true); } else setPlaying(!playing); }} />
            <select className="rounded-lg border border-[#262e26] bg-[#0e120e] px-2 py-1.5 text-sm" value={speed}
              aria-label="Playback speed" onChange={(e) => setSpeed(Number(e.target.value))}>
              <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
            </select>
            <Btn icon="skip" className="px-3 py-1.5" onClick={() => { setMinute(90); setPlaying(false); }}>Skip to end</Btn>
          </div>

          <div className="grid gap-0 lg:grid-cols-[1.4fr_1fr]">
            <ol className="max-h-[420px] space-y-1 overflow-y-auto p-4 scroll-thin" aria-live="polite">
              {visibleEvents.length === 0 && <li className="text-sm text-[#9aa79c]">Kick-off…</li>}
              {visibleEvents.map((e, i) => (
                <li key={i} className={`flex gap-3 rounded-xl px-3 py-2 text-sm ${e.type === 'goal' ? 'goal-flash bg-[#22e07a]/10 font-extrabold' : 'text-[#c9d4ca]'}`}>
                  <span className="w-9 shrink-0 font-black text-[#22e07a]">{e.minute}'</span>
                  <span className={e.team === 1 ? 'ms-auto text-end' : ''}>
                    {e.type === 'goal' && <Icon name="bolt" size={14} className="me-1 inline text-[#22e07a]" />}
                    {e.text}
                  </span>
                </li>
              ))}
              {finished && <li className="px-3 py-2 font-black">Full time: {result.score[0]}–{result.score[1]}</li>}
            </ol>
            <div className="border-t border-[#262e26] p-4 lg:border-s lg:border-t-0">
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#9aa79c]">
                Match stats {finished ? '' : '(final, model estimate)'}
              </h3>
              {([
                ['Possession', `${result.stats.possession[0]}%`, `${result.stats.possession[1]}%`, result.stats.possession[0]],
                ['Shots', result.stats.shots[0], result.stats.shots[1], (result.stats.shots[0] / Math.max(1, result.stats.shots[0] + result.stats.shots[1])) * 100],
                ['On target', result.stats.shotsOnTarget[0], result.stats.shotsOnTarget[1], (result.stats.shotsOnTarget[0] / Math.max(1, result.stats.shotsOnTarget[0] + result.stats.shotsOnTarget[1])) * 100],
                ['xG (model estimate)', result.models[0].xg, result.models[1].xg, (result.models[0].xg / (result.models[0].xg + result.models[1].xg)) * 100],
              ] as [string, React.ReactNode, React.ReactNode, number][]).map(([label, h, a, pct]) => (
                <div key={label} className="mb-3">
                  <div className="flex justify-between text-sm font-bold"><span>{h}</span><span className="text-[#9aa79c]">{label}</span><span>{a}</span></div>
                  <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-[#3a443a]">
                    <div className="bg-[#22e07a]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#9aa79c]">
                {result.models.map((m, i) => (
                  <div key={i} className="rounded-xl bg-[#121612] p-3">
                    <div className="mb-1 font-extrabold text-[#eef3ee]">{i === 0 ? 'Home' : 'Away'} units</div>
                    ATT {m.attack} · MID {m.midfield}<br />DEF {m.defense} · GK {m.gk}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-[#9aa79c]">{t('simNote')} Same seed + same teams/tactics = same match.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
