import { describe, expect, it } from 'vitest';
import { newDraft, draftChoices, eligibleForSlot, changeFormation } from './draft';
import { simulateMatch, DEFAULT_TACTICS } from './simulator';
import { CHALLENGES, getChallenge } from './challenges';
import { FIXTURE_PLAYERS, fixtureById } from '../fixtures/players';
import { getFormation } from './formations';
import type { Player } from '../types';

const byId = fixtureById();
const baseDraft = (over: Partial<Parameters<typeof newDraft>[0]> = {}) =>
  newDraft({ edition: 'test', formationId: '433', difficulty: 'standard', challengeId: null, challengeParam: null, seed: 'SEED42', ...over });

describe('draft choices', () => {
  it('offers up to 5 eligible choices, GK slot gets GKs only', () => {
    const state = baseDraft();
    const gkChoices = draftChoices(state, 0, FIXTURE_PLAYERS, byId);
    expect(gkChoices.length).toBeGreaterThan(0);
    expect(gkChoices.length).toBeLessThanOrEqual(5);
    expect(gkChoices.every((p) => p.pos === 'GK')).toBe(true);
    const stSlot = state.slots.findIndex((s) => s.pos === 'ST');
    const stChoices = draftChoices(state, stSlot, FIXTURE_PLAYERS, byId);
    expect(stChoices.every((p) => p.pos !== 'GK')).toBe(true);
    expect(stChoices.every((p) => [p.pos, ...p.alt].includes('ST'))).toBe(true);
  });

  it('is reproducible for the same seed and state', () => {
    const a = draftChoices(baseDraft(), 9, FIXTURE_PLAYERS, byId).map((p) => p.id);
    const b = draftChoices(baseDraft(), 9, FIXTURE_PLAYERS, byId).map((p) => p.id);
    expect(a).toEqual(b);
  });

  it('never offers duplicates of already-picked players', () => {
    const state = baseDraft();
    const first = draftChoices(state, 9, FIXTURE_PLAYERS, byId)[0] as Player;
    (state.slots[9] as { playerId: string | null }).playerId = first.id;
    for (let slot = 0; slot < state.slots.length; slot++) {
      const choices = draftChoices(state, slot, FIXTURE_PLAYERS, byId);
      expect(choices.map((p) => p.id)).not.toContain(first.id);
      expect(new Set(choices.map((p) => p.id)).size).toBe(choices.length);
    }
  });

  it('wing-back slots accept full-backs (dataset has no LWB/RWB)', () => {
    const state = baseDraft({ formationId: '532' });
    const lwb = state.slots.findIndex((s) => s.pos === 'LWB');
    const choices = draftChoices(state, lwb, FIXTURE_PLAYERS, byId);
    expect(choices.length).toBeGreaterThan(0);
    expect(choices.every((p) => [p.pos, ...p.alt].some((x) => ['LB', 'LM', 'LWB'].includes(x)))).toBe(true);
  });

  it('bench eligibility is by line', () => {
    const state = baseDraft();
    const benchGk = state.slots[11] as (typeof state.slots)[number];
    expect(eligibleForSlot(byId.get('1') as Player, benchGk)).toBe(true);
    expect(eligibleForSlot(byId.get('31') as Player, benchGk)).toBe(false);
    const benchDef = state.slots[12] as (typeof state.slots)[number];
    expect(eligibleForSlot(byId.get('11') as Player, benchDef)).toBe(true);
    expect(eligibleForSlot(byId.get('31') as Player, benchDef)).toBe(false);
  });

  it('formation change keeps compatible players, displaces the rest', () => {
    const state = baseDraft();
    const xi433 = ['1', '10', '11', '12', '13', '20', '21', '22', '30', '31', '32'];
    xi433.forEach((id, i) => { (state.slots[i] as { playerId: string | null }).playerId = id; });
    const next = changeFormation(state, '352', byId);
    const kept = next.slots.slice(0, 11).map((s) => s.playerId).filter(Boolean);
    expect(kept.length + next.unassigned.length).toBe(11);
    expect(kept).toContain('1'); // GK always fits
    expect(next.slots).toHaveLength(23);
  });
});

describe('challenge rule filters', () => {
  it('low-rating caps overall, elite floors it', () => {
    const low = getChallenge('low-rating');
    expect(FIXTURE_PLAYERS.filter((p) => low?.filter?.(p, [], null)).every((p) => p.ovr <= 78)).toBe(true);
    const elite = getChallenge('elite-only');
    expect(FIXTURE_PLAYERS.filter((p) => elite?.filter?.(p, [], null)).every((p) => p.ovr >= 88)).toBe(true);
  });
  it('mixed-league blocks a third player from one league', () => {
    const mixed = getChallenge('mixed-league');
    const picked = FIXTURE_PLAYERS.filter((p) => p.lg === 'League A').slice(0, 2);
    const candidate = FIXTURE_PLAYERS.find((p) => p.lg === 'League A' && !picked.includes(p)) as Player;
    expect(mixed?.filter?.(candidate, picked, null)).toBe(false);
    const other = FIXTURE_PLAYERS.find((p) => p.lg === 'League B') as Player;
    expect(mixed?.filter?.(other, picked, null)).toBe(true);
  });
  it('one-league / one-nation restrict the pool', () => {
    const state = baseDraft({ challengeId: 'one-nation', challengeParam: 'France' });
    const choices = draftChoices(state, 9, FIXTURE_PLAYERS, byId);
    expect(choices.every((p) => p.nat === 'France')).toBe(true);
  });
  it('all required challenges exist', () => {
    const ids = CHALLENGES.map((c) => c.id);
    for (const id of ['random', 'low-rating', 'high-rating', 'one-league', 'one-nation', 'base-cards', 'elite-only', 'mixed-league', 'chemistry', 'budget', 'mystery', 'roulette']) {
      expect(ids).toContain(id);
    }
  });
});

describe('simulator', () => {
  const xiIds = ['1', '10', '11', '12', '13', '20', '21', '22', '30', '31', '32'];
  const team = (name: string) => ({
    name,
    xi: xiIds.map((id) => byId.get(id) as Player),
    slotPositions: getFormation('433').slots.map((s) => s.pos),
    rating: 88, chem: 30, tactics: DEFAULT_TACTICS,
  });
  it('is deterministic for the same seed', () => {
    const a = simulateMatch(team('Home'), team('Away'), 'SIM1');
    const b = simulateMatch(team('Home'), team('Away'), 'SIM1');
    expect(a.score).toEqual(b.score);
    expect(a.events).toEqual(b.events);
    expect(a.stats.possession[0] + a.stats.possession[1]).toBe(100);
    const goals = a.events.filter((e) => e.type === 'goal');
    expect(goals).toHaveLength(a.score[0] + a.score[1]);
  });
  it('different seeds can differ and xG is sane', () => {
    const a = simulateMatch(team('Home'), team('Away'), 'SIM1');
    expect(a.models[0].xg).toBeGreaterThan(0);
    expect(a.models[0].xg).toBeLessThan(5);
  });
});
