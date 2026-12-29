import type { Player } from '../types';

/** Tiny fixture set — TESTS ONLY, never rendered in the UI. */
const mk = (id: string, n: string, ovr: number, pos: string, alt: string[], club: string, lg: string, nat: string): Player => ({
  id, n, ovr, pos, alt,
  pac: ovr - 5, sho: ovr - 8, pas: ovr - 6, dri: ovr - 4, def: ovr - 20, phy: ovr - 12,
  wf: 4, sm: 4, foot: 'Right', h: 180, nat, club, lg, age: 25, gen: 'M', wr: 'M/M',
  ...(pos === 'GK' ? { gk: { div: ovr, han: ovr - 2, kic: ovr - 6, ref: ovr + 1, spd: 45, pos: ovr - 1 } } : {}),
});

export const FIXTURE_PLAYERS: Player[] = [
  mk('1', 'Keeper One', 89, 'GK', [], 'Alpha FC', 'League A', 'France'),
  mk('2', 'Keeper Two', 85, 'GK', [], 'Beta FC', 'League A', 'Spain'),
  mk('3', 'Keeper Three', 80, 'GK', [], 'Gamma FC', 'League B', 'France'),
  mk('10', 'Left Back A', 86, 'LB', ['LWB'], 'Alpha FC', 'League A', 'France'),
  mk('11', 'Centre Back A', 88, 'CB', [], 'Alpha FC', 'League A', 'France'),
  mk('12', 'Centre Back B', 87, 'CB', [], 'Alpha FC', 'League A', 'Spain'),
  mk('13', 'Right Back A', 85, 'RB', ['RWB'], 'Alpha FC', 'League A', 'France'),
  mk('14', 'Centre Back C', 84, 'CB', [], 'Beta FC', 'League A', 'Germany'),
  mk('15', 'Left Back B', 82, 'LB', [], 'Beta FC', 'League A', 'Spain'),
  mk('16', 'Right Back B', 81, 'RB', [], 'Gamma FC', 'League B', 'Italy'),
  mk('20', 'Mid One', 90, 'CM', ['CDM', 'CAM'], 'Alpha FC', 'League A', 'France'),
  mk('21', 'Mid Two', 88, 'CM', ['CAM'], 'Alpha FC', 'League A', 'Spain'),
  mk('22', 'Mid Three', 86, 'CDM', ['CM'], 'Beta FC', 'League A', 'France'),
  mk('23', 'Mid Four', 84, 'CAM', ['CM'], 'Gamma FC', 'League B', 'Brazil'),
  mk('24', 'Mid Five', 83, 'CM', [], 'Delta FC', 'League B', 'Germany'),
  mk('25', 'Mid Six', 80, 'LM', ['LW'], 'Delta FC', 'League B', 'Italy'),
  mk('26', 'Mid Seven', 79, 'RM', ['RW'], 'Delta FC', 'League B', 'Spain'),
  mk('30', 'Winger L', 91, 'LW', ['LM'], 'Alpha FC', 'League A', 'France'),
  mk('31', 'Striker A', 92, 'ST', ['CF'], 'Alpha FC', 'League A', 'France'),
  mk('32', 'Winger R', 89, 'RW', ['RM'], 'Beta FC', 'League A', 'Spain'),
  mk('33', 'Striker B', 87, 'ST', [], 'Gamma FC', 'League B', 'Brazil'),
  mk('34', 'Winger C', 85, 'LW', [], 'Delta FC', 'League B', 'Germany'),
  mk('35', 'Striker C', 76, 'ST', [], 'Delta FC', 'League B', 'Italy'),
  mk('36', 'Young Star', 74, 'CAM', ['LW'], 'Epsilon FC', 'League C', 'Portugal'),
  mk('37', 'Veteran', 68, 'CB', [], 'Epsilon FC', 'League C', 'Portugal'),
  mk('38', 'Kylian Mbappé', 93, 'ST', ['LW'], 'Alpha FC', 'League A', 'France'),
];

export const fixtureById = (): Map<string, Player> => new Map(FIXTURE_PLAYERS.map((p) => [p.id, p]));
