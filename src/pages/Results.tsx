import { useMemo, useState } from 'react';
import type { EditionData, Player } from '../types';
import { useApp } from '../context/AppContext';
import Pitch from '../components/Pitch';
import PlayerCard from '../components/PlayerCard';
import PlayerDetail from '../components/PlayerDetail';
import { Btn, Stat } from '../components/ui';
import { squadSummary, distribution, tierDistribution, summaryText, copyText, fmtDuration } from '../lib/squad';
import { shareUrl } from '../lib/share';
import { TIER_LABEL, type Tier } from '../lib/rating';

export function ShareButtons({ edition, formationId, ids, benchIds, captainId, title, rating, chem, positions, xi, seed }: {
  edition: string; formationId: string; ids: (string | null)[]; benchIds?: (string | null)[];
  captainId?: string | null; title: string; rating: number; chem: number;
  positions: string[]; xi: (Player | null)[]; seed?: string;
}) {
  const { showToast, t } = useApp();
  const url = shareUrl({ e: edition, f: formationId, p: ids, b: benchIds, c: captainId, n: title });
  return (
    <div className="flex flex-wrap gap-2">
      <Btn icon="copy" onClick={async () => showToast(await copyText(url) ? 'Link copied' : 'Copy failed')}>{t('copyLink')}</Btn>
      {'share' in navigator && (
        <Btn icon="share" onClick={() => { void navigator.share({ title, url }).catch(() => undefined); }}>{t('share')}</Btn>
      )}
      <Btn icon="list" onClick={async () => {
        const text = summaryText({ title, edition, formationId, xi, positions, rating, chem, seed, url });
        showToast(await copyText(text) ? 'Summary copied' : 'Copy failed');
      }}>{t('copySummary')}</Btn>
    </div>
  );
}

function DistBlock({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="rounded-2xl border border-[#262e26] bg-[#121612] p-4">
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#9aa79c]">{title}</h3>
      {rows.length === 0 ? <p className="text-sm text-[#9aa79c]">—</p> : (
        <ul className="space-y-1.5">
          {rows.map(([k, v]) => (
            <li key={k} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate font-semibold">{k}</span>
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-[#232a23]">
                <span className="block h-full bg-[#22e07a]" style={{ width: `${(v / 11) * 100}%` }} />
              </span>
              <span className="w-5 text-end font-extrabold">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Results({ data, edition, formationId, ids, benchIds, captainId, slotPositions, meta, actions }: {
  data: EditionData | null; edition: string; formationId: string;
  ids: (string | null)[]; benchIds?: (string | null)[]; captainId?: string | null;
  slotPositions?: string[];
  meta?: { difficulty?: string; durationMs?: number; seed?: string; challenge?: string | null; title?: string };
  actions?: React.ReactNode;
}) {
  const { t } = useApp();
  const [inspect, setInspect] = useState<Player | null>(null);
  const s = useMemo(() => squadSummary(data, formationId, ids, slotPositions), [data, formationId, ids, slotPositions]);
  const best = s.xi.filter((p): p is Player => !!p).sort((a, b) => b.ovr - a.ovr)[0] ?? null;
  const lineEntries = (['DEF', 'MID', 'FWD'] as const).map((k) => [k, s.lines[k]] as const);
  const strongest = [...lineEntries].sort((a, b) => b[1] - a[1])[0] as readonly [string, number];
  const benchPlayers = (benchIds ?? []).map((id) => (id && data ? data.byId.get(id) ?? null : null));

  return (
    <div className="rise-in">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('rating')} value={s.rating} accent />
        <Stat label={`${t('chemistry')} / 33`} value={`${s.chem.total}/33`} accent />
        <Stat label={t('bestPlayer')} value={best ? `${best.n} · ${best.ovr}` : '—'} />
        <Stat label={t('strongestLine')} value={`${strongest[0]} · ${strongest[1]}`} />
      </div>
      <p className="mt-2 text-xs text-[#9aa79c]">{t('chemNote')}</p>
      {(meta?.difficulty || meta?.durationMs != null || meta?.seed || meta?.challenge) && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-[#c9d4ca]">
          {meta.difficulty && <span className="rounded-full bg-[#181d18] px-3 py-1">Difficulty: {meta.difficulty}</span>}
          {meta.challenge && <span className="rounded-full bg-[#181d18] px-3 py-1">Challenge: {meta.challenge}</span>}
          {meta.seed && <span className="rounded-full bg-[#181d18] px-3 py-1">Seed: {meta.seed}</span>}
          {meta.durationMs != null && <span className="rounded-full bg-[#181d18] px-3 py-1">{t('completedIn')}: {fmtDuration(meta.durationMs)}</span>}
          <span className="rounded-full bg-[#181d18] px-3 py-1">DEF {s.lines.DEF} · MID {s.lines.MID} · ATT {s.lines.FWD} · GK {s.lines.GK}</span>
        </div>
      )}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Pitch formation={s.formation} players={s.xi} slotPositions={s.positions}
          chem={s.chem.perPlayer} captainId={captainId}
          onSlotClick={(i) => { const p = s.xi[i]; if (p) setInspect(p); }} />
        <div className="grid content-start gap-3">
          <DistBlock title="Clubs" rows={distribution(s.xi, (p) => p.club)} />
          <DistBlock title="Leagues" rows={distribution(s.xi, (p) => p.lg)} />
          <DistBlock title="Nations" rows={distribution(s.xi, (p) => p.nat)} />
          <DistBlock title="Derived tiers" rows={tierDistribution(s.xi).map(([k, v]) => [TIER_LABEL[k as Tier], v])} />
        </div>
      </div>
      {benchPlayers.some(Boolean) && (
        <>
          <h3 className="mb-3 mt-6 text-sm font-extrabold uppercase tracking-widest text-[#9aa79c]">{t('bench')} + {t('reserves')}</h3>
          <div className="flex gap-3 overflow-x-auto pb-2 scroll-thin">
            {benchPlayers.map((p, i) => p
              ? <PlayerCard key={p.id} player={p} size="sm" captain={captainId === p.id} onClick={() => setInspect(p)} />
              : <div key={i} className="flex w-[118px] shrink-0 items-center justify-center rounded-2xl border border-dashed border-[#2e382e] text-xs text-[#9aa79c]">Empty</div>)}
          </div>
        </>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {actions}
        <ShareButtons edition={edition} formationId={formationId} ids={ids} benchIds={benchIds}
          captainId={captainId} title={meta?.title ?? 'ULTIMATE FC Squad'} rating={s.rating}
          chem={s.chem.total} positions={s.positions} xi={s.xi} seed={meta?.seed} />
      </div>
      {inspect && <PlayerDetail player={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}
