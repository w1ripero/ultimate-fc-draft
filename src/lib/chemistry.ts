import type { Player } from '../types';
import { canPlay } from './positions';

/**
 * Chemistry — documented approximation of the modern FC (24/25-style) system.
 * NOT the official EA formula; a close public approximation:
 *  - A player only earns chemistry when played in a correct position
 *    (primary or alternate). Out of position = 0.
 *  - Points come from shared links among the starting XI:
 *      same club:   2 starters -> 1pt, 4 -> 2pts, 7 -> 3pts
 *      same league: 3 starters -> 1pt, 5 -> 2pts, 8 -> 3pts
 *      same nation: 2 starters -> 1pt, 4 -> 2pts, 6 -> 3pts
 *  - Individual chemistry = min(3, club + league + nation points).
 *  - Team chemistry = sum of individual chemistry, max 33.
 *  - No manager in the dataset, so the manager league/nation bonus of the
 *    real game is not modelled.
 */
export const CHEM_THRESHOLDS = {
  club: [2, 4, 7],
  league: [3, 5, 8],
  nation: [2, 4, 6],
} as const;

export function thresholdPoints(count: number, thresholds: readonly number[]): number {
  let pts = 0;
  thresholds.forEach((t, i) => { if (count >= t) pts = i + 1; });
  return pts;
}

export interface ChemBreakdown {
  total: number; // 0..33
  perPlayer: number[]; // aligned with input slots, 0..3 (0 for empty)
  detail: { club: number; league: number; nation: number; inPosition: boolean }[];
}

export function computeChemistry(
  xi: (Player | null)[],
  slotPositions: string[],
): ChemBreakdown {
  const starters = xi.filter((p): p is Player => p !== null);
  const countBy = (key: (p: Player) => string) => {
    const m = new Map<string, number>();
    for (const p of starters) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
    return m;
  };
  const clubs = countBy((p) => p.club);
  const leagues = countBy((p) => p.lg);
  const nations = countBy((p) => p.nat);

  const perPlayer: number[] = [];
  const detail: ChemBreakdown['detail'] = [];
  xi.forEach((p, i) => {
    if (!p) { perPlayer.push(0); detail.push({ club: 0, league: 0, nation: 0, inPosition: false }); return; }
    const inPosition = canPlay(p, slotPositions[i] ?? p.pos);
    const club = thresholdPoints(clubs.get(p.club) ?? 0, CHEM_THRESHOLDS.club);
    const league = thresholdPoints(leagues.get(p.lg) ?? 0, CHEM_THRESHOLDS.league);
    const nation = thresholdPoints(nations.get(p.nat) ?? 0, CHEM_THRESHOLDS.nation);
    detail.push({ club, league, nation, inPosition });
    perPlayer.push(inPosition ? Math.min(3, club + league + nation) : 0);
  });
  return { total: perPlayer.reduce((a, b) => a + b, 0), perPlayer, detail };
}
