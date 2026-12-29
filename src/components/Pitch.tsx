import type { Player } from '../types';
import type { Formation } from '../lib/formations';
import { nationCode } from '../lib/nations';
import Icon from './Icon';

interface Props {
  formation: Formation;
  /** Player per XI slot (11), or slot positions override for roulette swaps. */
  players: (Player | null)[];
  slotPositions?: string[];
  chem?: number[];
  captainId?: string | null;
  activeSlot?: number | null;
  selectedSlot?: number | null;
  hidden?: boolean;
  onSlotClick?: (index: number) => void;
  compact?: boolean;
}

export default function Pitch({
  formation, players, slotPositions, chem, captainId, activeSlot, selectedSlot, hidden, onSlotClick, compact,
}: Props) {
  return (
    <div className={`pitch-bg relative w-full overflow-hidden rounded-3xl border border-[#262e26] ${compact ? 'aspect-[4/5]' : 'aspect-[4/5] sm:aspect-[16/11]'}`}
      role="group" aria-label={`Pitch, formation ${formation.name}`}>
      <div className="pitch-lines" />
      {/* penalty boxes */}
      <div className="pointer-events-none absolute left-1/2 top-[3.5%] h-[13%] w-[44%] -translate-x-1/2 border-[1.5px] border-t-0 border-[rgba(238,243,238,.16)]" />
      <div className="pointer-events-none absolute bottom-[3.5%] left-1/2 h-[13%] w-[44%] -translate-x-1/2 border-[1.5px] border-b-0 border-[rgba(238,243,238,.16)]" />
      {formation.slots.map((slot, i) => {
        const p = players[i] ?? null;
        const pos = slotPositions?.[i] ?? slot.pos;
        const isActive = activeSlot === i;
        const isSelected = selectedSlot === i;
        const inner = p ? (
          <div className="pick-in flex w-[64px] flex-col items-center sm:w-[84px]" key={p.id}>
            <div className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-black shadow-lg sm:h-14 sm:w-14 sm:text-base ${
              isSelected ? 'border-[#22e07a] bg-[#123524] text-white' : 'border-[#3d4d3d] bg-[#161d16] text-[#eef3ee]'
            }`}>
              {hidden ? '??' : p.ovr}
              {captainId === p.id && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#22e07a] text-[10px] font-black text-[#06130b]" title="Captain">C</span>
              )}
            </div>
            <div className="mt-1 max-w-full truncate rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-white sm:text-[11px]" title={p.n}>
              {p.n.split(' ').slice(-1)[0]}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[9px] font-extrabold tracking-wide text-[#9aa79c]">
              <span className={p.pos === pos || p.alt.includes(pos) ? 'text-[#22e07a]' : 'text-[#f87171]'}>{pos}</span>
              <span>{nationCode(p.nat)}</span>
            </div>
            {chem && (
              <div className="mt-0.5 flex gap-0.5" aria-label={`Chemistry ${chem[i] ?? 0} of 3`}>
                {[0, 1, 2].map((k) => (
                  <span key={k} className="h-1 w-3.5 rounded-full" style={{ background: k < (chem[i] ?? 0) ? '#22e07a' : 'rgba(255,255,255,.18)' }} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className={`flex w-[64px] flex-col items-center sm:w-[84px] ${isActive ? 'animate-pulse' : ''}`}>
            <div className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed text-xs font-black sm:h-14 sm:w-14 ${
              isActive ? 'border-[#22e07a] bg-[#22e07a]/15 text-[#22e07a]' : 'border-[#3d4d3d] bg-black/40 text-[#9aa79c]'
            }`}>
              {pos}
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#9aa79c]">{isActive ? 'PICK' : 'Empty'}</div>
          </div>
        );
        const style = { left: `${slot.x}%`, top: `${slot.y}%`, transform: 'translate(-50%,-50%)' } as const;
        return onSlotClick ? (
          <button key={i} type="button" style={style} onClick={() => onSlotClick(i)}
            aria-label={p ? `${pos}: ${p.n}, ${p.ovr}` : `Empty ${pos} slot`}
            className="absolute z-10 rounded-2xl p-0.5 transition hover:scale-105">
            {inner}
          </button>
        ) : (
          <div key={i} style={style} className="absolute z-10">{inner}</div>
        );
      })}
      <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-white">
        <Icon name="builder" size={13} /> {formation.name}
      </div>
    </div>
  );
}

export function MiniPitch({ formation }: { formation: Formation }) {
  return (
    <svg viewBox="0 0 100 125" className="h-16 w-[52px] shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="96" height="121" rx="6" fill="#0e150e" stroke="#2c362c" />
      <line x1="2" y1="62" x2="98" y2="62" stroke="#2c362c" />
      <circle cx="50" cy="62" r="13" fill="none" stroke="#2c362c" />
      {formation.slots.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y * 1.25} r={s.pos === 'GK' ? 4.4 : 3.8}
          fill={s.pos === 'GK' ? '#d4af37' : '#22e07a'} opacity="0.9" />
      ))}
    </svg>
  );
}
