import type { Player } from '../types';
import { lineOf } from './positions';

/**
 * Squad rating formula (documented choice):
 * FC-style weighted mean — the plain mean of the XI overalls, plus a small
 * bonus for how far the best players sit above that mean, mirroring the
 * well-known public approximation of the in-game squad rating:
 *   rating = round( mean + (sum of (ovr - mean) for players above mean) / 18 )
 * Empty slots are excluded (partial squads show the rating of filled slots).
 */
export function squadRating(xi: (Player | null)[]): number {
  const players = xi.filter((p): p is Player => p !== null);
  if (players.length === 0) return 0;
  const mean = players.reduce((a, p) => a + p.ovr, 0) / players.length;
  const excess = players.reduce((a, p) => a + Math.max(0, p.ovr - mean), 0);
  return Math.round(mean + excess / 18);
}

export function lineAverages(xi: (Player | null)[], slotPositions: string[]) {
  const groups: Record<string, number[]> = { GK: [], DEF: [], MID: [], FWD: [] };
  xi.forEach((p, i) => {
    if (!p) return;
    const line = lineOf(slotPositions[i] ?? p.pos);
    (groups[line] as number[]).push(p.ovr);
  });
  const avg = (a: number[]) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : 0);
  return { GK: avg(groups.GK as number[]), DEF: avg(groups.DEF as number[]), MID: avg(groups.MID as number[]), FWD: avg(groups.FWD as number[]) };
}

export type Tier = 'gold-rare' | 'gold' | 'silver' | 'bronze';

/** Derived tier from overall (the dataset has no card-type field). */
export function derivedTier(ovr: number): Tier {
  if (ovr >= 85) return 'gold-rare';
  if (ovr >= 75) return 'gold';
  if (ovr >= 65) return 'silver';
  return 'bronze';
}

export const TIER_LABEL: Record<Tier, string> = {
  'gold-rare': 'Gold Rare (derived)',
  gold: 'Gold (derived)',
  silver: 'Silver (derived)',
  bronze: 'Bronze (derived)',
};
