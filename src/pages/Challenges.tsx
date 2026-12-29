import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CHALLENGES, type ChallengeDef } from '../lib/challenges';
import { Btn, Modal, SectionTitle, inputCls, labelCls } from '../components/ui';
import Icon from '../components/Icon';
import { go } from './Home';

export default function Challenges() {
  const { t, data, challengeRecords, draft, setDraft, showToast } = useApp();
  const [paramFor, setParamFor] = useState<ChallengeDef | null>(null);
  const [param, setParam] = useState('');

  const options = useMemo(() => {
    if (!data || !paramFor?.needsParam) return [];
    const key = paramFor.needsParam === 'league' ? (p: typeof data.players[number]) => p.lg : (p: typeof data.players[number]) => p.nat;
    const counts = new Map<string, number>();
    for (const p of data.players) counts.set(key(p), (counts.get(key(p)) ?? 0) + 1);
    return [...counts.entries()].filter(([, c]) => c >= 23).sort((a, b) => b[1] - a[1]);
  }, [data, paramFor]);

  const launch = (c: ChallengeDef, p?: string) => {
    if (draft && draft.slots.some((s) => s.playerId) && !draft.slots.every((s) => s.playerId)) {
      showToast('Finish or abandon your current draft first');
      go('#/draft');
      return;
    }
    setDraft(null);
    if (c.id === 'random') {
      const pool = CHALLENGES.filter((x) => x.id !== 'random' && !x.needsParam);
      const pick = pool[Math.floor(Math.random() * pool.length)] as ChallengeDef;
      go(`#/draft?challenge=${pick.id}`);
      return;
    }
    go(`#/draft?challenge=${c.id}${p ? `&param=${encodeURIComponent(p)}` : ''}`);
  };

  return (
    <div className="rise-in">
      <SectionTitle sub="Every challenge enforces real rules inside the draft — pools are filtered, caps are applied, targets are tracked live.">
        {t('challenges')}
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CHALLENGES.map((c) => {
          const rec = challengeRecords[c.id];
          return (
            <article key={c.id} className="flex flex-col rounded-3xl border border-[#262e26] bg-[#121612] p-5 transition hover:border-[#d4af37]/60">
              <div className="flex items-center gap-2">
                <Icon name={c.id === 'random' ? 'dice' : c.id === 'mystery' ? 'eye' : 'trophy'} size={20} className="text-[#d4af37]" />
                <h2 className="font-black">{c.name}</h2>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#9aa79c]">{c.desc}</p>
              {rec ? (
                <div className="mt-3 flex gap-2 text-xs font-extrabold">
                  <span className="rounded-full bg-[#181d18] px-2.5 py-1">Completed ×{rec.completions}</span>
                  <span className="rounded-full bg-[#181d18] px-2.5 py-1">Best {rec.bestRating} rating</span>
                  <span className="rounded-full bg-[#181d18] px-2.5 py-1">Best {rec.bestChem}/33 chem</span>
                </div>
              ) : (
                <div className="mt-3 text-xs font-bold text-[#5f6d61]">Not completed yet</div>
              )}
              <Btn variant="primary" className="mt-4" icon="play"
                onClick={() => {
                  if (c.needsParam) { setParamFor(c); setParam(''); }
                  else launch(c);
                }}>
                Start challenge
              </Btn>
            </article>
          );
        })}
      </div>

      {paramFor && (
        <Modal title={paramFor.name} onClose={() => setParamFor(null)}>
          <p className="mb-3 text-sm text-[#9aa79c]">{paramFor.desc} Only {paramFor.needsParam}s with at least 23 players are listed, so a full squad is possible.</p>
          <label className={labelCls} htmlFor="challenge-param">{paramFor.needsParam === 'league' ? 'League' : 'Nation'}</label>
          <select id="challenge-param" className={inputCls} value={param} onChange={(e) => setParam(e.target.value)}>
            <option value="">Choose…</option>
            {options.map(([name, count]) => (
              <option key={name} value={name}>{name} ({count} players)</option>
            ))}
          </select>
          <Btn variant="primary" className="mt-4 w-full" disabled={!param}
            onClick={() => { const c = paramFor; setParamFor(null); launch(c, param); }}>
            Start {paramFor.name}{param ? ` — ${param}` : ''}
          </Btn>
        </Modal>
      )}
    </div>
  );
}
