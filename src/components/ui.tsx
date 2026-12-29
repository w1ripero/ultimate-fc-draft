import { useEffect, type ReactNode } from 'react';
import Icon, { type IconName } from './Icon';

export function Btn({
  children, onClick, variant = 'ghost', icon, disabled, className = '', ariaLabel,
}: {
  children?: ReactNode; onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  icon?: IconName; disabled?: boolean; className?: string; ariaLabel?: string;
}) {
  const styles = {
    primary: 'bg-[#22e07a] text-[#06130b] font-extrabold hover:bg-[#3bf08c]',
    ghost: 'bg-[#181d18] text-[#eef3ee] hover:bg-[#20271f] border border-[#262e26]',
    outline: 'border border-[#22e07a]/60 text-[#22e07a] hover:bg-[#22e07a]/10 font-bold',
    danger: 'bg-[#2a1512] text-[#ff8a7a] border border-[#5a2a22] hover:bg-[#3a1a15]',
  }[variant];
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}>
      {icon && <Icon name={icon} size={17} />}
      {children}
    </button>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`rise-in max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-[#262e26] bg-[#121612] p-5 shadow-2xl sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close"
            className="rounded-lg bg-[#181d18] p-2 text-[#9aa79c] hover:text-white">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-black tracking-tight sm:text-2xl">{children}</h2>
      {sub && <p className="mt-1 text-sm text-[#9aa79c]">{sub}</p>}
    </div>
  );
}

export function Stat({ label, value, accent }: { label: string; value: ReactNode; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-[#262e26] bg-[#121612] px-4 py-3">
      <div className="text-[11px] font-bold uppercase tracking-widest text-[#9aa79c]">{label}</div>
      <div className={`mt-0.5 text-2xl font-black ${accent ? 'text-[#22e07a]' : ''}`}>{value}</div>
    </div>
  );
}

export function AttrBar({ label, value, hidden }: { label: string; value: number; hidden?: boolean }) {
  const color = value >= 85 ? '#22e07a' : value >= 70 ? '#a3e635' : value >= 55 ? '#eab308' : '#f87171';
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-10 font-bold text-[#9aa79c]">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#232a23]">
        <div className="h-full rounded-full transition-all" style={{ width: hidden ? '0%' : `${Math.min(100, value)}%`, background: color }} />
      </div>
      <span className="w-8 text-end font-extrabold">{hidden ? '??' : value}</span>
    </div>
  );
}

export const inputCls = 'w-full rounded-xl border border-[#262e26] bg-[#0e120e] px-3 py-2.5 text-sm text-[#eef3ee] placeholder:text-[#5f6d61]';
export const labelCls = 'mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-[#9aa79c]';

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#2e382e] bg-[#101410] px-6 py-10 text-center">
      <div className="text-lg font-extrabold">{title}</div>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#9aa79c]">{body}</p>
      {action && <div className="mt-5 flex justify-center gap-3">{action}</div>}
    </div>
  );
}
