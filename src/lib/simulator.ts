import type { Player } from '../types';
import { lineOf } from './positions';
import { rngFromString } from './rng';

/**
 * Match simulator — an entertainment model, NOT the EA engine and not real
 * match probabilities. Transparent inputs:
 *  - Team strength from squad rating + chemistry bonus (chem/33 * 3).
 *  - Attack = mean SHO/PAC of forwards, Midfield = mean PAS/DRI of mids,
 *    Defense = mean DEF/PHY of defenders, GK = GK overall.
 *  - Expected goals (xG-ish model estimate) per team:
 *      base 1.35, scaled by attack-vs-opponent-defense/GK differential and
 *      tactics (mentality/tempo/pressing multipliers, documented below).
 *  - Goals sampled Poisson(xG) with a seeded RNG (deterministic per seed).
 *  - Scorers weighted by SHO (forwards favoured), minutes uniform-ish.
 *  - Possession from midfield share; shots derived from xG + noise.
 */
export interface Tactics { mentality: 'defensive' | 'balanced' | 'attacking'; tempo: 'slow' | 'normal' | 'fast'; pressing: 'low' | 'medium' | 'high' }
export const DEFAULT_TACTICS: Tactics = { mentality: 'balanced', tempo: 'normal', pressing: 'medium' };

export interface TeamInput { name: string; xi: (Player | null)[]; slotPositions: string[]; rating: number; chem: number; tactics: Tactics }
export interface MatchEvent { minute: number; team: 0 | 1; type: 'goal' | 'chance' | 'save'; scorer?: string; text: string }
export interface TeamModel { strength: number; attack: number; midfield: number; defense: number; gk: number; xg: number }
export interface MatchResult {
  score: [number, number];
  events: MatchEvent[];
  models: [TeamModel, TeamModel];
  stats: { possession: [number, number]; shots: [number, number]; shotsOnTarget: [number, number] };
}

const avg = (a: number[], fallback = 70) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : fallback);

function teamUnits(t: TeamInput) {
  const fwd: Player[] = [], mid: Player[] = [], def: Player[] = [];
  let gk: Player | null = null;
  t.xi.forEach((p, i) => {
    if (!p) return;
    const line = lineOf(t.slotPositions[i] ?? p.pos);
    if (line === 'GK') gk = p;
    else if (line === 'FWD') fwd.push(p);
    else if (line === 'MID') mid.push(p);
    else def.push(p);
  });
  return {
    attack: avg(fwd.map((p) => (p.sho * 0.65 + p.pac * 0.35))),
    midfield: avg(mid.map((p) => (p.pas * 0.55 + p.dri * 0.45))),
    defense: avg(def.map((p) => (p.def * 0.65 + p.phy * 0.35))),
    gk: gk ? (gk as Player).ovr : 70,
    fwd, mid,
  };
}

const MENTALITY = { defensive: { att: 0.82, def: 1.08 }, balanced: { att: 1, def: 1 }, attacking: { att: 1.18, def: 0.92 } };
const TEMPO = { slow: 0.9, normal: 1, fast: 1.12 };
const PRESSING = { low: { att: 0.96, def: 0.98 }, medium: { att: 1, def: 1 }, high: { att: 1.08, def: 0.96 } };

function poisson(lambda: number, rng: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= rng(); } while (p > L && k < 12);
  return k - 1;
}

export function simulateMatch(home: TeamInput, away: TeamInput, seed: string): MatchResult {
  const rng = rngFromString(`sim:${seed}:${home.name}:${away.name}`);
  const hu = teamUnits(home), au = teamUnits(away);
  const strength = (t: TeamInput) => t.rating + (t.chem / 33) * 3;

  const xgFor = (att: ReturnType<typeof teamUnits>, def: ReturnType<typeof teamUnits>, t: TeamInput, o: TeamInput) => {
    const diff = (att.attack - (def.defense * 0.7 + def.gk * 0.3)) / 10;
    const midDiff = (att.midfield - def.midfield) / 25;
    const strengthDiff = (strength(t) - strength(o)) / 12;
    let xg = 1.35 * Math.exp(diff * 0.55 + midDiff + strengthDiff);
    xg *= MENTALITY[t.tactics.mentality].att / MENTALITY[o.tactics.mentality].def;
    xg *= TEMPO[t.tactics.tempo];
    xg *= PRESSING[t.tactics.pressing].att / PRESSING[o.tactics.pressing].def;
    return Math.min(4.5, Math.max(0.15, xg));
  };

  const homeXg = xgFor(hu, au, home, away);
  const awayXg = xgFor(au, hu, away, home);
  const homeGoals = poisson(homeXg, rng);
  const awayGoals = poisson(awayXg, rng);

  const pickScorer = (units: ReturnType<typeof teamUnits>): Player | null => {
    const pool = [...units.fwd, ...units.mid];
    if (pool.length === 0) return null;
    const weights = pool.map((p) => Math.max(1, p.sho - 40) * (units.fwd.includes(p) ? 1.6 : 0.7));
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= weights[i] as number; if (r <= 0) return pool[i] as Player; }
    return pool[pool.length - 1] as Player;
  };

  const events: MatchEvent[] = [];
  const addGoals = (count: number, team: 0 | 1, units: ReturnType<typeof teamUnits>, name: string) => {
    for (let i = 0; i < count; i++) {
      const scorer = pickScorer(units);
      const minute = 1 + Math.floor(Math.pow(rng(), 0.85) * 90);
      events.push({ minute, team, type: 'goal', scorer: scorer?.n, text: `GOAL ${name} — ${scorer?.n ?? 'Unknown'} scores!` });
    }
  };
  addGoals(homeGoals, 0, hu, home.name);
  addGoals(awayGoals, 1, au, away.name);

  // Non-goal flavour events: chances & saves.
  const flavour = 6 + Math.floor(rng() * 6);
  for (let i = 0; i < flavour; i++) {
    const team = (rng() < homeXg / (homeXg + awayXg) ? 0 : 1) as 0 | 1;
    const units = team === 0 ? hu : au;
    const p = pickScorer(units);
    const minute = 1 + Math.floor(rng() * 90);
    const save = rng() < 0.45;
    events.push({
      minute, team, type: save ? 'save' : 'chance', scorer: p?.n,
      text: save ? `${p?.n ?? 'Attacker'} forces a big save!` : `${p?.n ?? 'Attacker'} drags the shot wide.`,
    });
  }
  events.sort((a, b) => a.minute - b.minute);

  const midShare = hu.midfield / (hu.midfield + au.midfield);
  const possessionHome = Math.round(Math.min(72, Math.max(28, midShare * 100 + (rng() - 0.5) * 8)));
  const shots = (xg: number, goals: number): [number, number] => {
    const total = Math.max(goals, Math.round(xg * 5.2 + rng() * 5));
    const onTarget = Math.min(total, Math.max(goals, Math.round(total * (0.32 + rng() * 0.18))));
    return [total, onTarget];
  };
  const [hs, hst] = shots(homeXg, homeGoals);
  const [as, ast] = shots(awayXg, awayGoals);

  return {
    score: [homeGoals, awayGoals],
    events,
    models: [
      { strength: Math.round(strength(home) * 10) / 10, attack: Math.round(hu.attack), midfield: Math.round(hu.midfield), defense: Math.round(hu.defense), gk: hu.gk, xg: Math.round(homeXg * 100) / 100 },
      { strength: Math.round(strength(away) * 10) / 10, attack: Math.round(au.attack), midfield: Math.round(au.midfield), defense: Math.round(au.defense), gk: au.gk, xg: Math.round(awayXg * 100) / 100 },
    ],
    stats: { possession: [possessionHome, 100 - possessionHome], shots: [hs, as], shotsOnTarget: [hst, ast] },
  };
}
