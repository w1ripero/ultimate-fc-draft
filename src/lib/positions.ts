import type { Player } from '../types';

export type Line = 'GK' | 'DEF' | 'MID' | 'FWD';

export const POSITION_LINE: Record<string, Line> = {
  GK: 'GK',
  LB: 'DEF', LWB: 'DEF', CB: 'DEF', RB: 'DEF', RWB: 'DEF',
  CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID',
  LW: 'FWD', RW: 'FWD', CF: 'FWD', ST: 'FWD',
};

export const ALL_POSITIONS = Object.keys(POSITION_LINE);

export const lineOf = (pos: string): Line => POSITION_LINE[pos] ?? 'MID';

export const playerPositions = (p: Player): string[] => [p.pos, ...(p.alt ?? [])];

export const isGK = (p: Player): boolean => p.pos === 'GK';

/**
 * Slot position -> player positions accepted as "in position".
 * The FC datasets contain no LWB/RWB/CF primary or alternate positions, so
 * wing-back slots accept the corresponding full-back / wide-midfield players
 * and CF accepts ST/CAM. Without this those formation slots would have an
 * empty draft pool.
 */
export const POSITION_EQUIVALENTS: Record<string, string[]> = {
  LWB: ['LWB', 'LB', 'LM'],
  RWB: ['RWB', 'RB', 'RM'],
  LB: ['LB', 'LWB'],
  RB: ['RB', 'RWB'],
  CF: ['CF', 'ST', 'CAM'],
  ST: ['ST', 'CF'],
};

/** Player can play a slot position (primary, alternate, or equivalent). */
export const canPlay = (p: Player, pos: string): boolean => {
  const accepted = POSITION_EQUIVALENTS[pos] ?? [pos];
  return playerPositions(p).some((x) => accepted.includes(x));
};

/** Player has any position in the given line. */
export const canPlayLine = (p: Player, line: Line): boolean =>
  playerPositions(p).some((x) => lineOf(x) === line);
