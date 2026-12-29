import type { Player } from '../types';

export interface ChallengeDef {
  id: string;
  name: string;
  desc: string;
  needsParam?: 'league' | 'nation';
  /** Filter applied to the choice pool. ctx = players already picked. */
  filter?: (p: Player, picked: Player[], param: string | null) => boolean;
  targetChem?: number;
  mystery?: boolean;
  roulette?: boolean;
  randomPick?: boolean;
}

export const LOW_CAP = 78;
export const HIGH_FLOOR = 84;
export const ELITE_FLOOR = 88;
export const BUDGET_AVG_CAP = 82;

export const CHALLENGES: ChallengeDef[] = [
  { id: 'random', name: 'Random Challenge', desc: 'A surprise rule is rolled for you at draft start.', randomPick: true },
  { id: 'low-rating', name: 'Low-Rating Draft', desc: `Every pick must be ${LOW_CAP} OVR or lower. Build a giant-killer XI from modest cards.`,
    filter: (p) => p.ovr <= LOW_CAP },
  { id: 'high-rating', name: 'High-Rating Draft', desc: `Every pick must be ${HIGH_FLOOR} OVR or higher. No weak links allowed.`,
    filter: (p) => p.ovr >= HIGH_FLOOR },
  { id: 'one-league', name: 'One League', desc: 'Pick a league — every player must come from it.', needsParam: 'league',
    filter: (p, _picked, param) => !param || p.lg === param },
  { id: 'one-nation', name: 'One Nation', desc: 'Pick a nation — every player must share it.', needsParam: 'nation',
    filter: (p, _picked, param) => !param || p.nat === param },
  { id: 'base-cards', name: 'Base Cards Only', desc: 'Honest note: this dataset contains base cards only — there are no Icons or special cards in the data, so this is a standard draft with no special-card pool to exclude.' },
  { id: 'elite-only', name: 'Elite Only', desc: `Every pick must be ${ELITE_FLOOR} OVR or higher. (Not "Icons Only" — the dataset has no Icon cards.)`,
    filter: (p) => p.ovr >= ELITE_FLOOR },
  { id: 'mixed-league', name: 'Mixed League', desc: 'At most 2 players from any single league in your whole squad.',
    filter: (p, picked) => picked.filter((x) => x.lg === p.lg).length < 2 },
  { id: 'chemistry', name: 'Chemistry Challenge', desc: 'Reach at least 30/33 team chemistry with your starting XI.', targetChem: 30 },
  { id: 'budget', name: 'Rating-Cap Budget', desc: `Your XI average must stay at or below ${BUDGET_AVG_CAP} OVR. Choices that would break the cap are removed.`,
    filter: (p, picked) => {
      const xi = picked.slice(0, 11);
      const sum = xi.reduce((a, x) => a + x.ovr, 0);
      // Enforce on the projected final average: remaining slots assumed 60 OVR min.
      const filledAfter = xi.length + 1;
      const remaining = Math.max(0, 11 - filledAfter);
      return sum + p.ovr + remaining * 60 <= BUDGET_AVG_CAP * 11;
    } },
  { id: 'mystery', name: 'Mystery Draft', desc: 'Ratings and attributes are hidden until you pick. Trust your football knowledge.', mystery: true },
  { id: 'roulette', name: 'Position Roulette', desc: 'Slot order is randomized and one pair of XI positions is force-swapped before you start.', roulette: true },
];

export const getChallenge = (id: string | null): ChallengeDef | null =>
  id ? CHALLENGES.find((c) => c.id === id) ?? null : null;
