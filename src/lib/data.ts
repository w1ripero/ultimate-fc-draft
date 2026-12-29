import type { EditionData, EditionMeta, Player } from '../types';

/**
 * Loads public/data/index.json + edition files produced by the data pipeline.
 * Tolerant of shape variations: index may be {editions:[{edition,file,count,…}]}
 * or a bare array; edition files follow the documented schema. Either/both of
 * fc26/fc25 may be present. Missing optional player fields are defaulted.
 */
export interface IndexInfo {
  raw: unknown;
  entries: { edition: string; file: string; count?: number; season?: string; source?: string; license?: string; snapshot?: string }[];
}

const base = (): string => {
  const b = import.meta.env.BASE_URL || './';
  return b.endsWith('/') ? b : `${b}/`;
};

export function normalizePlayer(raw: Record<string, unknown>): Player | null {
  const id = raw.id != null ? String(raw.id) : '';
  const n = typeof raw.n === 'string' ? raw.n : typeof raw.name === 'string' ? raw.name : '';
  const ovr = Number(raw.ovr);
  if (!id || !n || !Number.isFinite(ovr)) return null;
  const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const gkRaw = raw.gk as Record<string, unknown> | undefined;
  return {
    id, n,
    fn: typeof raw.fn === 'string' ? raw.fn : undefined,
    ovr,
    pos: typeof raw.pos === 'string' ? raw.pos : 'CM',
    alt: Array.isArray(raw.alt) ? raw.alt.filter((x): x is string => typeof x === 'string') : [],
    // GK rows omit outfield attrs; pace falls back to GK speed when present.
    pac: raw.pac != null ? num(raw.pac) : num(gkRaw?.spd), sho: num(raw.sho), pas: num(raw.pas),
    dri: num(raw.dri), def: num(raw.def), phy: num(raw.phy),
    wf: raw.wf != null ? num(raw.wf) : undefined,
    sm: raw.sm != null ? num(raw.sm) : undefined,
    foot: typeof raw.foot === 'string' ? raw.foot : undefined,
    h: raw.h != null ? num(raw.h) : undefined,
    nat: typeof raw.nat === 'string' ? raw.nat : '',
    club: typeof raw.club === 'string' ? raw.club : '',
    lg: typeof raw.lg === 'string' ? raw.lg : '',
    age: raw.age != null ? num(raw.age) : undefined,
    gen: typeof raw.gen === 'string' ? raw.gen : undefined,
    wr: typeof raw.wr === 'string' ? raw.wr : undefined,
    gk: gkRaw ? {
      div: num(gkRaw.div), han: num(gkRaw.han), kic: num(gkRaw.kic),
      ref: num(gkRaw.ref), spd: num(gkRaw.spd), pos: num(gkRaw.pos),
    } : undefined,
  };
}

export function editionFromJson(json: unknown, fallbackEdition: string): EditionData | null {
  if (!json || typeof json !== 'object') return null;
  const obj = json as Record<string, unknown>;
  const rawPlayers = Array.isArray(obj.players) ? obj.players : Array.isArray(json) ? json : null;
  if (!rawPlayers) return null;
  const players = rawPlayers
    .map((p) => normalizePlayer(p as Record<string, unknown>))
    .filter((p): p is Player => p !== null)
    .sort((a, b) => b.ovr - a.ovr);
  const meta: EditionMeta = {
    edition: typeof obj.edition === 'string' ? obj.edition : fallbackEdition,
    season: typeof obj.season === 'string' ? obj.season : undefined,
    source: typeof obj.source === 'string' ? obj.source : undefined,
    sourceUrl: typeof obj.sourceUrl === 'string' ? obj.sourceUrl : undefined,
    license: typeof obj.license === 'string' ? obj.license : undefined,
    snapshot: typeof obj.snapshot === 'string' ? obj.snapshot : undefined,
    count: typeof obj.count === 'number' ? obj.count : players.length,
  };
  return { meta, players, byId: new Map(players.map((p) => [p.id, p])) };
}

async function fetchJson(path: string): Promise<unknown | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function loadEditions(): Promise<{ editions: Map<string, EditionData>; index: IndexInfo | null }> {
  const editions = new Map<string, EditionData>();
  const indexJson = await fetchJson(`${base()}data/index.json`);
  const entries: IndexInfo['entries'] = [];
  if (indexJson && typeof indexJson === 'object') {
    const list = Array.isArray(indexJson)
      ? indexJson
      : Array.isArray((indexJson as Record<string, unknown>).editions)
        ? ((indexJson as Record<string, unknown>).editions as unknown[])
        : [];
    for (const item of list) {
      if (typeof item === 'string') {
        entries.push({ edition: item, file: `${item}.json` });
      } else if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        const edition = String(o.edition ?? o.id ?? o.name ?? '');
        if (!edition) continue;
        entries.push({
          edition,
          file: typeof o.file === 'string' ? o.file : typeof o.path === 'string' ? o.path : `${edition}.json`,
          count: typeof o.count === 'number' ? o.count : undefined,
          season: typeof o.season === 'string' ? o.season : undefined,
          source: typeof o.source === 'string' ? o.source : undefined,
          license: typeof o.license === 'string' ? o.license : undefined,
          snapshot: typeof o.snapshot === 'string' ? o.snapshot : undefined,
        });
      }
    }
  }
  const toLoad = entries.length > 0 ? entries : [
    { edition: 'fc26', file: 'fc26.json' },
    { edition: 'fc25', file: 'fc25.json' },
  ];
  const loaded = await Promise.all(toLoad.map(async (entry) => {
    const file = entry.file.replace(/^\.?\//, '').replace(/^data\//, '');
    const json = await fetchJson(`${base()}data/${file}`);
    return { entry, data: json ? editionFromJson(json, entry.edition) : null };
  }));
  // Insert in index order (newest edition first in the index), not fetch order.
  for (const { entry, data } of loaded) {
    if (data && data.players.length > 0) {
      // Prefer index metadata when the edition file lacks it.
      data.meta = {
        ...data.meta,
        season: data.meta.season ?? entry.season,
        source: data.meta.source ?? entry.source,
        license: data.meta.license ?? entry.license,
        snapshot: data.meta.snapshot ?? entry.snapshot,
        count: data.players.length,
      };
      editions.set(data.meta.edition, data);
    }
  }
  return { editions, index: indexJson ? { raw: indexJson, entries } : null };
}
