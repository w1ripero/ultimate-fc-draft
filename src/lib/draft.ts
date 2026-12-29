import type { Difficulty, DraftSlot, DraftState, Player } from '../types';
import { getFormation } from './formations';
import { canPlay, canPlayLine, isGK, lineOf, type Line } from './positions';
import { getChallenge } from './challenges';
import { rngFromString, shuffle, uid } from './rng';

export const BENCH_POSITIONS = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'FWD', 'FWD'];
export const RESERVE_POSITIONS = ['GK', 'DEF', 'MID', 'MID', 'FWD'];

/**
 * Difficulty rating bands. Choices are sampled from eligible players inside
 * the band; if fewer than 5 are eligible the band widens stepwise (then the
 * whole eligible pool) so a draft can never dead-end.
 * Weighted sampling without replacement: weight = exp((ovr - bandMin) / 6),
 * so higher-rated players inside the band are favoured but not guaranteed.
 */
export const DIFFICULTY_BANDS: Record<Difficulty, { min: number; max: number; label: string; desc: string }> = {
  casual: { min: 62, max: 83, label: 'Casual', desc: 'Relaxed pool, mostly 62–83 OVR' },
  standard: { min: 72, max: 89, label: 'Standard', desc: 'Classic draft pool, 72–89 OVR' },
  elite: { min: 82, max: 99, label: 'Elite', desc: 'Star-studded pool, 82+ OVR' },
  mystery: { min: 70, max: 99, label: 'Mystery', desc: 'Ratings hidden until picked' },
};

export function newDraft(opts: {
  edition: string; formationId: string; difficulty: Difficulty;
  challengeId: string | null; challengeParam: string | null; seed: string;
}): DraftState {
  const formation = getFormation(opts.formationId);
  const challenge = getChallenge(opts.challengeId);
  const slots: DraftSlot[] = [
    ...formation.slots.map((s) => ({ kind: 'xi' as const, pos: s.pos, playerId: null })),
    ...BENCH_POSITIONS.map((pos) => ({ kind: 'bench' as const, pos, playerId: null })),
    ...RESERVE_POSITIONS.map((pos) => ({ kind: 'reserve' as const, pos, playerId: null })),
  ];
  let slotOrder = slots.map((_, i) => i);
  let forcedSwap: [number, number] | null = null;
  if (challenge?.roulette) {
    const rng = rngFromString(`${opts.seed}:roulette`);
    const xiOrder = shuffle(slots.slice(0, 11).map((_, i) => i), rng);
    slotOrder = [...xiOrder, ...slots.slice(11).map((_, i) => i + 11)];
    // One random forced position swap between two outfield XI slots.
    const a = 1 + Math.floor(rng() * 10);
    let b = 1 + Math.floor(rng() * 10);
    if (b === a) b = a === 10 ? 1 : a + 1;
    const pa = (slots[a] as DraftSlot).pos;
    (slots[a] as DraftSlot).pos = (slots[b] as DraftSlot).pos;
    (slots[b] as DraftSlot).pos = pa;
    forcedSwap = [a, b];
  }
  return {
    id: uid(), ...opts, slots, attempts: {}, captainId: null,
    unassigned: [], slotOrder, forcedSwap,
    startedAt: Date.now(), finishedAt: null,
  };
}

/** Is a player eligible for a draft slot (position rules only)? */
export function eligibleForSlot(p: Player, slot: DraftSlot): boolean {
  if (slot.kind === 'xi') {
    if (slot.pos === 'GK') return isGK(p);
    if (isGK(p)) return false;
    return canPlay(p, slot.pos);
  }
  const line = slot.pos as Line;
  if (line === 'GK') return isGK(p);
  if (isGK(p)) return false;
  return canPlayLine(p, line);
}

/**
 * The 5 choices for a slot. Deterministic for a given (seed, slot, attempt,
 * already-picked ids, difficulty, challenge) so a shared seed reproduces.
 */
export function draftChoices(
  state: DraftState,
  slotIndex: number,
  players: Player[],
  byId: Map<string, Player>,
): Player[] {
  const slot = state.slots[slotIndex];
  if (!slot) return [];
  const pickedIds = new Set(state.slots.map((s) => s.playerId).filter(Boolean) as string[]);
  const picked = [...pickedIds].map((id) => byId.get(id)).filter((p): p is Player => !!p);
  const challenge = getChallenge(state.challengeId);

  let pool = players.filter((p) => !pickedIds.has(p.id) && eligibleForSlot(p, slot));
  if (challenge?.filter) {
    const filtered = pool.filter((p) => (challenge.filter as NonNullable<typeof challenge.filter>)(p, picked, state.challengeParam));
    if (filtered.length >= 1) pool = filtered; // never dead-end a draft
  }
  if (pool.length === 0) return [];

  const band = DIFFICULTY_BANDS[state.difficulty];
  let inBand = pool.filter((p) => p.ovr >= band.min && p.ovr <= band.max);
  // Widen stepwise until at least 5 candidates (or pool exhausted).
  let widen = 0;
  while (inBand.length < 5 && widen < 40) {
    widen += 4;
    inBand = pool.filter((p) => p.ovr >= band.min - widen && p.ovr <= band.max + widen);
    if (inBand.length >= pool.length) break;
  }
  const candidates = inBand.length > 0 ? inBand : pool;

  const attempt = state.attempts[slotIndex] ?? 0;
  const rng = rngFromString(
    `${state.seed}:${slotIndex}:${attempt}:${state.difficulty}:${state.challengeId ?? ''}:${[...pickedIds].sort().join(',')}`,
  );
  // Weighted sampling without replacement (Efraimidis–Spirakis keys).
  const keyed = candidates.map((p) => {
    const w = Math.exp((p.ovr - band.min) / 6);
    return { p, key: Math.pow(rng(), 1 / w) };
  });
  keyed.sort((a, b) => b.key - a.key);
  return keyed.slice(0, Math.min(5, keyed.length)).map((k) => k.p);
}

export const draftComplete = (s: DraftState): boolean =>
  s.slots.every((x) => x.playerId !== null);

export const nextEmptySlot = (s: DraftState): number | null => {
  for (const i of s.slotOrder) {
    if ((s.slots[i] as DraftSlot).playerId === null) return i;
  }
  return null;
};

/**
 * Mid-draft formation change: keep XI players whose position fits a slot in
 * the new formation (exact primary matches first, then alternates); displaced
 * players go to the unassigned list to be re-placed manually. Bench/reserves
 * are untouched.
 */
export function changeFormation(state: DraftState, formationId: string, byId: Map<string, Player>): DraftState {
  const formation = getFormation(formationId);
  const oldXi = state.slots.slice(0, 11);
  const players = oldXi.map((s) => (s.playerId ? byId.get(s.playerId) : undefined)).filter((p): p is Player => !!p);
  const newXi: DraftSlot[] = formation.slots.map((s) => ({ kind: 'xi', pos: s.pos, playerId: null }));
  const remaining = [...players];
  // Pass 1: primary position match. Pass 2: alternate match.
  for (const primaryOnly of [true, false]) {
    for (const slot of newXi) {
      if (slot.playerId) continue;
      const idx = remaining.findIndex((p) =>
        primaryOnly ? p.pos === slot.pos : canPlay(p, slot.pos) && (slot.pos === 'GK') === isGK(p));
      if (idx >= 0) {
        slot.playerId = (remaining[idx] as Player).id;
        remaining.splice(idx, 1);
      }
    }
  }
  return {
    ...state,
    formationId,
    slots: [...newXi, ...state.slots.slice(11)],
    unassigned: [...state.unassigned, ...remaining.map((p) => p.id)],
    forcedSwap: null,
  };
}

export { lineOf };
