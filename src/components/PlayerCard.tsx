import type { Player } from '../types';
import { derivedTier, type Tier } from '../lib/rating';
import { clubInitials, nationCode, playerInitials } from '../lib/nations';
import Icon from './Icon';

const TIER_STYLE: Record<Tier, { bg: string; border: string; text: string; sub: string; chip: string }> = {
  'gold-rare': {
    bg: 'linear-gradient(155deg,#3a2f10 0%,#191407 55%,#241b08 100%)',
    border: '#d4af37', text: '#f5e3a8', sub: '#c9a94e', chip: 'rgba(212,175,55,.18)',
  },
  gold: {
    bg: 'linear-gradient(155deg,#2b2413 0%,#17150c 60%,#1e1a0e 100%)',
    border: '#8a7433', text: '#ecdcb0', sub: '#a68f4e', chip: 'rgba(212,175,55,.12)',
  },
  silver: {
    bg: 'linear-gradient(155deg,#23282c 0%,#121517 60%,#1a1f22 100%)',
    border: '#7d8a91', text: '#e3eaee', sub: '#93a3ab', chip: 'rgba(180,200,210,.12)',
  },
  bronze: {
    bg: 'linear-gradient(155deg,#2b1d12 0%,#17100a 60%,#20150c 100%)',
    border: '#8a5a33', text: '#efdcC4', sub: '#b08254', chip: 'rgba(200,140,80,.12)',
  },
};

export function attrList(p: Player): [string, number][] {
  if (p.pos === 'GK' && p.gk) {
    return [['DIV', p.gk.div], ['HAN', p.gk.han], ['KIC', p.gk.kic], ['REF', p.gk.ref], ['SPD', p.gk.spd], ['POS', p.gk.pos]];
  }
  return [['PAC', p.pac], ['SHO', p.sho], ['PAS', p.pas], ['DRI', p.dri], ['DEF', p.def], ['PHY', p.phy]];
}

function Silhouette({ initials, color }: { initials: string; color: string }) {
  return (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="27" r="14" fill={color} opacity="0.85" />
      <path d="M12 80c2-18 14-27 28-27s26 9 28 27Z" fill={color} opacity="0.85" />
      <text x="40" y="74" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0a0c0a">{initials}</text>
    </svg>
  );
}

export function ClubCrest({ club, size = 26 }: { club: string; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} title={club}>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <path d="M12 2 20 4.6V11c0 5.4-3.4 9.2-8 11-4.6-1.8-8-5.6-8-11V4.6Z" fill="#1b241b" stroke="#3d4d3d" strokeWidth="1.2" />
      </svg>
      <span className="absolute font-extrabold text-[#cfe3d2]" style={{ fontSize: Math.max(6, size * 0.3) }}>
        {clubInitials(club)}
      </span>
    </span>
  );
}

interface Props {
  player: Player;
  size?: 'sm' | 'md' | 'lg';
  hidden?: boolean; // mystery mode: hide ovr/attrs
  chem?: number;
  captain?: boolean;
  onClick?: () => void;
  selected?: boolean;
}

export default function PlayerCard({ player: p, size = 'md', hidden = false, chem, captain, onClick, selected }: Props) {
  const tier = derivedTier(p.ovr);
  const st = TIER_STYLE[tier];
  const w = size === 'sm' ? 'w-[118px]' : size === 'lg' ? 'w-[230px]' : 'w-[168px]';
  const attrs = attrList(p);
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={onClick ? `${p.n}, ${p.ovr} ${p.pos}` : undefined}
      className={`${w} card-tilt relative shrink-0 overflow-hidden rounded-2xl border text-left shadow-[0_10px_30px_rgba(0,0,0,.5)] ${selected ? 'ring-2 ring-[#22e07a]' : ''}`}
      style={{ background: st.bg, borderColor: st.border, color: st.text }}
    >
      {tier === 'gold-rare' && (
        <span className="absolute right-8 top-2 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-widest" style={{ background: st.chip, color: st.text }}>
          RARE
        </span>
      )}
      {captain && (
        <span className="absolute left-2 top-2 flex items-center gap-0.5 rounded-full bg-[#22e07a] px-1.5 py-0.5 text-[9px] font-extrabold text-[#06130b]">
          <Icon name="crown" size={10} /> C
        </span>
      )}
      <div className="flex gap-2 px-3 pt-3">
        <div className="flex flex-col items-center leading-none">
          <span className={`${size === 'sm' ? 'text-2xl' : 'text-4xl'} font-black tracking-tight`}>
            {hidden ? '??' : p.ovr}
          </span>
          <span className="mt-0.5 text-[11px] font-extrabold tracking-wider">{p.pos}</span>
          {p.alt.length > 0 && (
            <span className="mt-1 text-center text-[9px] font-semibold leading-tight" style={{ color: st.sub }}>
              {p.alt.join(' ')}
            </span>
          )}
          <span className="mt-1.5 rounded px-1 py-0.5 text-[9px] font-extrabold tracking-widest" style={{ background: st.chip }}>
            {nationCode(p.nat)}
          </span>
          <span className="mt-1"><ClubCrest club={p.club} size={size === 'sm' ? 20 : 26} /></span>
        </div>
        <div className={`${size === 'sm' ? 'h-[74px]' : 'h-[104px]'} min-w-0 flex-1 self-end`}>
          <Silhouette initials={playerInitials(p.n)} color={st.sub} />
        </div>
      </div>
      <div className="px-3 pb-3">
        <div className={`truncate border-b pb-1 font-extrabold uppercase tracking-wide ${size === 'sm' ? 'text-[11px]' : 'text-sm'}`}
          style={{ borderColor: st.chip }} title={p.fn ?? p.n}>
          {p.n}
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-x-3">
          {attrs.map(([label, v]) => (
            <div key={label} className={`flex justify-between font-bold ${size === 'sm' ? 'text-[10px]' : 'text-xs'}`}>
              <span style={{ color: st.sub }}>{label}</span>
              <span>{hidden ? '??' : v}</span>
            </div>
          ))}
        </div>
        {chem !== undefined && (
          <div className="mt-2 flex items-center gap-1" aria-label={`Chemistry ${chem} of 3`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < chem ? '#22e07a' : 'rgba(255,255,255,.14)' }} />
            ))}
            <span className="ml-1 text-[9px] font-bold" style={{ color: st.sub }}>CHEM {chem}/3</span>
          </div>
        )}
      </div>
    </Tag>
  );
}
