import { useMemo, useState } from 'react';
import type { EditionData, Player } from '../types';
import { matchesQuery } from '../lib/search';
import { canPlay, isGK } from '../lib/positions';
import { inputCls } from './ui';
import { ClubCrest } from './PlayerCard';
import { nationCode } from '../lib/nations';

/** Search panel over the full DB. Optionally restricted to a slot position. */
export default function PlayerSearch({ data, position, excludeIds, onPick, autoFocus = true }: {
  data: EditionData;
  position?: string;
  excludeIds?: Set<string>;
  onPick: (p: Player) => void;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [onlyPosition, setOnlyPosition] = useState(!!position);
  const results = useMemo(() => {
    let pool = data.players;
    if (position && onlyPosition) {
      pool = pool.filter((p) => canPlay(p, position) && (position === 'GK') === isGK(p));
    }
    if (excludeIds) pool = pool.filter((p) => !excludeIds.has(p.id));
    if (query) pool = pool.filter((p) => matchesQuery([p.n, p.fn, p.club, p.nat], query));
    return pool.slice(0, 60);
  }, [data, position, onlyPosition, excludeIds, query]);

  return (
    <div>
      <input className={inputCls} type="search" placeholder="Search name, club, nation…" value={query}
        onChange={(e) => setQuery(e.target.value)} autoFocus={autoFocus} aria-label="Search players" />
      {position && (
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-[#c9d4ca]">
          <input type="checkbox" checked={onlyPosition} onChange={(e) => setOnlyPosition(e.target.checked)} className="h-4 w-4 accent-[#22e07a]" />
          Only players who can play {position}
        </label>
      )}
      <ul className="scroll-thin mt-3 max-h-[46dvh] space-y-1 overflow-y-auto pe-1">
        {results.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p)}
              className="flex w-full items-center gap-3 rounded-xl bg-[#181d18] px-3 py-2.5 text-start transition hover:bg-[#20271f]">
              <span className="w-9 text-lg font-black text-[#22e07a]">{p.ovr}</span>
              <span className="w-11 text-xs font-extrabold">{p.pos}{p.alt.length ? <span className="block text-[10px] font-semibold text-[#9aa79c]">{p.alt.join(' ')}</span> : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{p.n}</span>
                <span className="block truncate text-xs text-[#9aa79c]">{p.club} · {p.lg}</span>
              </span>
              <span className="rounded bg-[#232a23] px-1.5 py-0.5 text-[10px] font-extrabold">{nationCode(p.nat)}</span>
              <ClubCrest club={p.club} size={22} />
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 text-center text-sm text-[#9aa79c]">No players match.</li>}
      </ul>
    </div>
  );
}
