import { useState } from 'react';
import type { Player } from '../types';
import { useApp } from '../context/AppContext';
import PlayerCard from '../components/PlayerCard';
import PlayerSearch from '../components/PlayerSearch';
import PlayerDetail from '../components/PlayerDetail';
import { Btn, EmptyState, Modal, SectionTitle } from '../components/ui';
import { TIER_LABEL, derivedTier } from '../lib/rating';
import { go } from './Home';

export default function Compare() {
  const { t, data, compareIds, toggleCompare, clearCompare } = useApp();
  const [adding, setAdding] = useState(false);
  const [inspect, setInspect] = useState<Player | null>(null);

  if (!data) {
    return <EmptyState title="Player database not loaded" body={t('noData')}
      action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />;
  }
  const players = compareIds.map((id) => data.byId.get(id)).filter((p): p is Player => !!p);

  const numericRows: { label: string; get: (p: Player) => number | undefined; format?: (v: number) => string }[] = [
    { label: 'Overall', get: (p) => p.ovr },
    { label: 'PAC', get: (p) => p.pac }, { label: 'SHO', get: (p) => p.sho },
    { label: 'PAS', get: (p) => p.pas }, { label: 'DRI', get: (p) => p.dri },
    { label: 'DEF', get: (p) => p.def }, { label: 'PHY', get: (p) => p.phy },
    { label: 'Weak foot', get: (p) => p.wf, format: (v) => `${v}/5` },
    { label: 'Skill moves', get: (p) => p.sm, format: (v) => `${v}/5` },
    { label: 'Height', get: (p) => p.h, format: (v) => `${v} cm` },
    { label: 'Age', get: (p) => p.age },
  ];
  const textRows: { label: string; get: (p: Player) => string }[] = [
    { label: 'Position', get: (p) => p.pos + (p.alt.length ? ` (${p.alt.join(', ')})` : '') },
    { label: 'Foot', get: (p) => p.foot ?? '—' },
    { label: 'Club', get: (p) => p.club || '—' },
    { label: 'League', get: (p) => p.lg || '—' },
    { label: 'Nation', get: (p) => p.nat || '—' },
    { label: 'Derived tier', get: (p) => TIER_LABEL[derivedTier(p.ovr)] },
  ];

  return (
    <div className="rise-in">
      <SectionTitle sub="Compare 2–4 players. Best value per row is highlighted — there is no single universal winner, it depends on your squad and playstyle.">
        {t('compare')}
      </SectionTitle>

      {players.length === 0 ? (
        <EmptyState title="No players selected" body="Add players from the explorer, or search here."
          action={(
            <>
              <Btn variant="primary" icon="plus" onClick={() => setAdding(true)}>Add player</Btn>
              <Btn icon="players" onClick={() => go('#/players')}>{t('players')}</Btn>
            </>
          )} />
      ) : (
        <>
          <div className="flex flex-wrap items-start gap-3">
            {players.map((p) => (
              <div key={p.id} className="relative">
                <PlayerCard player={p} size="md" onClick={() => setInspect(p)} />
                <button type="button" aria-label={`Remove ${p.n} from compare`} onClick={() => toggleCompare(p.id)}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-[#f87171] p-1.5 text-[#2a0a0a] shadow-lg hover:scale-110">
                  ✕
                </button>
              </div>
            ))}
            {players.length < 4 && (
              <button type="button" onClick={() => setAdding(true)}
                className="flex h-[262px] w-[168px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2e382e] font-extrabold text-[#9aa79c] hover:border-[#22e07a] hover:text-[#22e07a]">
                + Add player
              </button>
            )}
          </div>

          {players.length >= 2 && (
            <div className="mt-6 overflow-x-auto rounded-3xl border border-[#262e26] bg-[#121612]">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-[#262e26]">
                    <th className="px-4 py-3 text-start text-[#9aa79c]">Attribute</th>
                    {players.map((p) => <th key={p.id} className="px-4 py-3 text-start font-extrabold">{p.n}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {numericRows.map((row) => {
                    const values = players.map(row.get);
                    const best = Math.max(...values.map((v) => v ?? -Infinity));
                    return (
                      <tr key={row.label} className="border-b border-[#1c231c]">
                        <td className="px-4 py-2.5 font-bold text-[#9aa79c]">{row.label}</td>
                        {players.map((p, i) => {
                          const v = values[i];
                          const isBest = v !== undefined && v === best && values.filter((x) => x === best).length < players.length;
                          return (
                            <td key={p.id} className={`px-4 py-2.5 ${isBest ? 'font-black text-[#22e07a]' : 'font-semibold'}`}>
                              <span className="flex items-center gap-2">
                                {v === undefined ? '—' : row.format ? row.format(v) : v}
                                {v !== undefined && row.label !== 'Height' && row.label !== 'Age' && (
                                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-[#232a23]">
                                    <span className="block h-full" style={{
                                      width: `${Math.min(100, row.label.includes('foot') || row.label.includes('Skill') ? v * 20 : v)}%`,
                                      background: isBest ? '#22e07a' : '#5f6d61',
                                    }} />
                                  </span>
                                )}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  {textRows.map((row) => (
                    <tr key={row.label} className="border-b border-[#1c231c]">
                      <td className="px-4 py-2.5 font-bold text-[#9aa79c]">{row.label}</td>
                      {players.map((p) => <td key={p.id} className="px-4 py-2.5 font-semibold">{row.get(p)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Btn icon="trash" onClick={clearCompare}>{t('clear')} all</Btn>
            <Btn icon="players" onClick={() => go('#/players')}>Add from {t('players')}</Btn>
          </div>
        </>
      )}

      {adding && (
        <Modal title="Add player to compare" onClose={() => setAdding(false)} wide>
          <PlayerSearch data={data} excludeIds={new Set(compareIds)}
            onPick={(p) => { toggleCompare(p.id); setAdding(false); }} />
        </Modal>
      )}
      {inspect && <PlayerDetail player={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}
