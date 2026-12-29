export interface GkAttrs { div: number; han: number; kic: number; ref: number; spd: number; pos: number }

export interface Player {
  id: string;
  n: string;
  fn?: string;
  ovr: number;
  pos: string;
  alt: string[];
  pac: number; sho: number; pas: number; dri: number; def: number; phy: number;
  wf?: number; sm?: number; foot?: string; h?: number;
  nat: string; club: string; lg: string;
  age?: number; gen?: string; wr?: string;
  gk?: GkAttrs;
}

export interface EditionMeta {
  edition: string;
  season?: string;
  source?: string;
  sourceUrl?: string;
  license?: string;
  snapshot?: string;
  count?: number;
  custom?: boolean;
}

export interface EditionData {
  meta: EditionMeta;
  players: Player[];
  byId: Map<string, Player>;
}

export type Difficulty = 'casual' | 'standard' | 'elite' | 'mystery';

export interface DraftSlot {
  kind: 'xi' | 'bench' | 'reserve';
  pos: string; // exact position for xi, line label (GK/DEF/MID/FWD) for bench/reserve
  playerId: string | null;
}

export interface DraftState {
  id: string;
  edition: string;
  formationId: string;
  difficulty: Difficulty;
  challengeId: string | null;
  challengeParam: string | null;
  seed: string;
  slots: DraftSlot[]; // 11 xi + 7 bench + 5 reserves
  attempts: Record<number, number>;
  captainId: string | null;
  unassigned: string[];
  slotOrder: number[]; // draft order of slot indices (roulette shuffles xi part)
  forcedSwap: [number, number] | null;
  startedAt: number;
  finishedAt: number | null;
}

export interface HistoryEntry {
  id: string;
  edition: string;
  formationId: string;
  difficulty: Difficulty;
  challengeId: string | null;
  seed: string;
  playerIds: (string | null)[]; // xi
  benchIds: (string | null)[];
  captainId: string | null;
  rating: number;
  chem: number;
  durationMs: number;
  completedAt: number;
}

export interface SavedSquad {
  id: string;
  name: string;
  edition: string;
  formationId: string;
  slots: (string | null)[];
  captainId: string | null;
  updatedAt: number;
}

export interface Prefs {
  lang: 'en' | 'fa';
  edition: string;
  difficulty: Difficulty;
  formationId: string;
}

export interface ChallengeRecord {
  completions: number;
  bestRating: number;
  bestChem: number;
  lastAt: number;
}

export type ChallengeRecords = Record<string, ChallengeRecord>;
