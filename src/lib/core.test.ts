import { describe, expect, it } from 'vitest';
import { FORMATIONS } from './formations';
import { computeChemistry, thresholdPoints, CHEM_THRESHOLDS } from './chemistry';
import { squadRating, derivedTier } from './rating';
import { normalizeText, matchesQuery } from './search';
import { serialize, deserialize } from './storage';
import { encodeSquad, decodeSquad } from './share';
import { FIXTURE_PLAYERS, fixtureById } from '../fixtures/players';
import type { Player } from '../types';

describe('formations', () => {
  it('every formation has 11 slots and exactly 1 GK', () => {
    for (const f of FORMATIONS) {
      expect(f.slots).toHaveLength(11);
      expect(f.slots.filter((s) => s.pos === 'GK')).toHaveLength(1);
      for (const s of f.slots) {
        expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThanOrEqual(100);
        expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y).toBeLessThanOrEqual(100);
      }
    }
  });
  it('includes all required formations', () => {
    const names = FORMATIONS.map((f) => f.name);
    for (const n of ['4-3-3', '4-3-3 (4)', '4-2-3-1', '4-4-2', '4-1-2-1-2', '4-1-2-1-2 (2)', '3-5-2', '3-4-3', '5-3-2', '5-2-1-2', '4-5-1']) {
      expect(names).toContain(n);
    }
  });
});

describe('chemistry thresholds', () => {
  it('club 2/4/7, league 3/5/8, nation 2/4/6', () => {
    expect(thresholdPoints(1, CHEM_THRESHOLDS.club)).toBe(0);
    expect(thresholdPoints(2, CHEM_THRESHOLDS.club)).toBe(1);
    expect(thresholdPoints(4, CHEM_THRESHOLDS.club)).toBe(2);
    expect(thresholdPoints(7, CHEM_THRESHOLDS.club)).toBe(3);
    expect(thresholdPoints(3, CHEM_THRESHOLDS.league)).toBe(1);
    expect(thresholdPoints(5, CHEM_THRESHOLDS.league)).toBe(2);
    expect(thresholdPoints(8, CHEM_THRESHOLDS.league)).toBe(3);
    expect(thresholdPoints(2, CHEM_THRESHOLDS.nation)).toBe(1);
    expect(thresholdPoints(4, CHEM_THRESHOLDS.nation)).toBe(2);
    expect(thresholdPoints(6, CHEM_THRESHOLDS.nation)).toBe(3);
  });

  it('out-of-position player gets 0 chemistry', () => {
    const byId = fixtureById();
    const xi: (Player | null)[] = ['1', '10', '11', '12', '13', '20', '21', '22', '30', '31', '32']
      .map((id) => byId.get(id) as Player);
    const positions = ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CDM', 'LW', 'ST', 'RW'];
    const chem = computeChemistry(xi, positions);
    expect(chem.total).toBeGreaterThan(20);
    // Move the ST into the GK slot: chemistry must drop to 0 for him.
    const swapped = [...xi];
    swapped[0] = xi[9] as Player; swapped[9] = xi[0] as Player;
    const chem2 = computeChemistry(swapped, positions);
    expect(chem2.perPlayer[0]).toBe(0);
    expect(chem2.perPlayer[9]).toBe(0);
  });

  it('individual chemistry caps at 3, team at 33', () => {
    const same = FIXTURE_PLAYERS.filter((p) => p.club === 'Alpha FC').slice(0, 11);
    const chem = computeChemistry(same, same.map((p) => p.pos));
    expect(Math.max(...chem.perPlayer)).toBeLessThanOrEqual(3);
    expect(chem.total).toBeLessThanOrEqual(33);
  });
});

describe('rating', () => {
  it('empty squad is 0, uniform squad equals that overall', () => {
    expect(squadRating([null, null])).toBe(0);
    const p = { ...(FIXTURE_PLAYERS[0] as Player), ovr: 85 };
    expect(squadRating([p, p, p])).toBe(85);
  });
  it('derived tiers', () => {
    expect(derivedTier(90)).toBe('gold-rare');
    expect(derivedTier(80)).toBe('gold');
    expect(derivedTier(70)).toBe('silver');
    expect(derivedTier(60)).toBe('bronze');
  });
});

describe('search normalization', () => {
  it('strips accents', () => {
    expect(normalizeText('Mbappé')).toBe('mbappe');
    expect(matchesQuery(['Kylian Mbappé'], 'mbappe')).toBe(true);
    expect(matchesQuery(['Kylian Mbappé'], 'kylian mbappe')).toBe(true);
    expect(matchesQuery(['Kylian Mbappé'], 'haaland')).toBe(false);
  });
});

describe('storage serialization', () => {
  it('round-trips and survives corruption', () => {
    expect(deserialize(serialize({ a: [1, 2] }), null)).toEqual({ a: [1, 2] });
    expect(deserialize('{corrupted', 'fallback')).toBe('fallback');
    expect(deserialize(null, 42)).toBe(42);
    expect(deserialize('null', 'fb')).toBe('fb');
  });
});

describe('share encoding', () => {
  it('round-trips squad ids', () => {
    const s = { e: 'fc26', f: '433', p: ['1', null, '30'], c: '30' };
    expect(decodeSquad(encodeSquad(s))).toEqual(s);
    expect(decodeSquad('!!!not-base64!!!')).toBeNull();
  });
});
