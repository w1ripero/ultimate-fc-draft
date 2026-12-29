import type { Player } from '../types';
import { Modal, AttrBar, Btn } from './ui';
import PlayerCard, { ClubCrest, attrList } from './PlayerCard';
import { TIER_LABEL, derivedTier } from '../lib/rating';
import { nationCode } from '../lib/nations';

export default function PlayerDetail({
  player: p, hidden, onClose, actions,
}: {
  player: Player; hidden?: boolean; onClose: () => void;
  actions?: { label: string; onClick: () => void }[];
}) {
  const rows: [string, string][] = [
    ['Full name', p.fn ?? p.n],
    ['Position', p.pos + (p.alt.length ? ` (alt: ${p.alt.join(', ')})` : '')],
    ['Club', p.club || '—'],
    ['League', p.lg || '—'],
    ['Nation', `${p.nat || '—'} (${nationCode(p.nat)})`],
    ['Derived tier', TIER_LABEL[derivedTier(p.ovr)]],
    ['Weak foot', p.wf != null ? `${p.wf} / 5` : '—'],
    ['Skill moves', p.sm != null ? `${p.sm} / 5` : '—'],
    ['Preferred foot', p.foot ?? '—'],
    ['Height', p.h != null ? `${p.h} cm` : '—'],
    ['Age', p.age != null ? String(p.age) : '—'],
    ['Work rates', p.wr ?? '—'],
    ...(p.gen ? [['Gender', p.gen] as [string, string]] : []),
  ];
  return (
    <Modal title={hidden ? 'Mystery player' : p.n} onClose={onClose} wide>
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="flex justify-center">
          <PlayerCard player={p} size="lg" hidden={hidden} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="grid gap-2">
            {attrList(p).map(([label, v]) => <AttrBar key={label} label={label} value={v} hidden={hidden} />)}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2 border-b border-[#20271f] pb-1.5">
                <dt className="text-[#9aa79c]">{k}</dt>
                <dd className="flex items-center gap-1.5 text-end font-bold">
                  {k === 'Club' && <ClubCrest club={p.club} size={18} />}
                  {hidden && (k === 'Derived tier') ? '??' : v}
                </dd>
              </div>
            ))}
          </dl>
          {actions && actions.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {actions.map((a) => (
                <Btn key={a.label} variant="primary" onClick={a.onClick}>{a.label}</Btn>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
