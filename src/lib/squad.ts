import type { EditionData, Player } from '../types';
import { getFormation } from './formations';
import { computeChemistry } from './chemistry';
import { squadRating, derivedTier, lineAverages } from './rating';
import { canPlay, isGK } from './positions';
import { rngFromString } from './rng';

export const resolve = (data: EditionData | null, ids: (string | null)[]): (Player | null)[] =>
  ids.map((id) => (id && data ? data.byId.get(id) ?? null : null));

export function squadSummary(data: EditionData | null, formationId: string, ids: (string | null)[], slotPositions?: string[]) {
  const formation = getFormation(formationId);
  const positions = slotPositions ?? formation.slots.map((s) => s.pos);
  const xi = resolve(data, ids);
  const chem = computeChemistry(xi, positions);
  return {
    formation, positions, xi, chem,
    rating: squadRating(xi),
    lines: lineAverages(xi, positions),
    filled: xi.filter(Boolean).length,
  };
}

export function distribution(xi: (Player | null)[], key: (p: Player) => string): [string, number][] {
  const m = new Map<string, number>();
  for (const p of xi) if (p) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const tierDistribution = (xi: (Player | null)[]) => distribution(xi, (p) => derivedTier(p.ovr));

export function summaryText(opts: {
  title: string; edition: string; formationId: string; xi: (Player | null)[];
  positions: string[]; rating: number; chem: number; seed?: string; url?: string;
}): string {
  const lines = [
    `${opts.title} — ${opts.edition.toUpperCase()} · ${getFormation(opts.formationId).name}`,
    `Rating ${opts.rating} · Chemistry ${opts.chem}/33${opts.seed ? ` · Seed ${opts.seed}` : ''}`,
    ...opts.xi.map((p, i) => `${opts.positions[i] ?? ''}: ${p ? `${p.n} (${p.ovr})` : '—'}`),
  ];
  if (opts.url) lines.push(opts.url);
  return lines.join('\n');
}

export function download(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/** Best XI by rating respecting positions (greedy, slot order GK->FWD). */
export function bestXI(data: EditionData, formationId: string): (string | null)[] {
  const formation = getFormation(formationId);
  const used = new Set<string>();
  return formation.slots.map((slot) => {
    const pick = data.players.find((p) =>
      !used.has(p.id) && canPlay(p, slot.pos) && (slot.pos === 'GK') === isGK(p));
    if (pick) used.add(pick.id);
    return pick?.id ?? null;
  });
}

/** Random XI (seeded) from the top slice of each position pool. */
export function randomXI(data: EditionData, formationId: string, seed: string): (string | null)[] {
  const formation = getFormation(formationId);
  const rng = rngFromString(`random-xi:${seed}`);
  const used = new Set<string>();
  return formation.slots.map((slot) => {
    const pool = data.players
      .filter((p) => !used.has(p.id) && canPlay(p, slot.pos) && (slot.pos === 'GK') === isGK(p))
      .slice(0, 60);
    if (pool.length === 0) return null;
    const pick = pool[Math.floor(Math.pow(rng(), 1.6) * pool.length)] as Player;
    used.add(pick.id);
    return pick.id;
  });
}

export const fmtDuration = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
};
