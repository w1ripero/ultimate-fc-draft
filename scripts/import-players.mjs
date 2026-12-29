#!/usr/bin/env node
// Import a player dataset (CSV or JSON array) into the compact edition schema.
// Pure Node, no external deps.
// CLI: node scripts/import-players.mjs <input.csv|json> <edition-label> [output.json]
//        [--season=2025/26] [--source=...] [--source-url=...] [--license=...]
//        [--snapshot=YYYY-MM-DD] [--gen=M|F]
// Ratings are copied verbatim from the source; nothing is derived or invented.
// For GKs whose source face stats are the GK attributes relabelled (PAC=diving,
// SHO=handling, PAS=kicking, DRI=reflexes, PHY=positioning in EA/Kaggle exports),
// pac/sho/pas/dri/def/phy are omitted and gk:{div,han,kic,ref,spd,pos} is emitted
// instead, so GK attributes are never mislabelled as outfield face stats.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VALID_POSITIONS = new Set([
  'GK', 'LB', 'LCB', 'CB', 'RCB', 'RB', 'LWB', 'RWB',
  'CDM', 'LDM', 'RDM', 'CM', 'LCM', 'RCM', 'CAM', 'LAM', 'RAM',
  'LM', 'RM', 'LW', 'RW', 'ST', 'CF', 'LF', 'RF', 'LS', 'RS',
]);

// Canonical field -> accepted source column aliases (headers are normalised to
// lowercase with non-alphanumerics replaced by "_" before matching).
const ALIASES = {
  id: ['player_id', 'id', 'sofifa_id'],
  n: ['short_name', 'name', 'player_name', 'display_name'],
  fn: ['long_name', 'full_name'],
  ovr: ['overall', 'ovr', 'overall_rating', 'rating'],
  positions: ['player_positions', 'positions', 'position', 'primary_position', 'pos'],
  alt: ['alternative_positions', 'alt_positions', 'secondary_positions'],
  pac: ['pace', 'pac'],
  sho: ['shooting', 'sho'],
  pas: ['passing', 'pas'],
  dri: ['dribbling', 'dri'],
  def: ['defending', 'def'],
  phy: ['physic', 'physicality', 'phy', 'physical'],
  wf: ['weak_foot', 'weakfoot'],
  sm: ['skill_moves', 'skillmoves'],
  foot: ['preferred_foot', 'foot'],
  h: ['height_cm', 'height'],
  nat: ['nationality_name', 'nation', 'nationality', 'country_name', 'country'],
  club: ['club_name', 'team', 'club'],
  lg: ['league_name', 'league', 'club_league_name'],
  age: ['age'],
  gen: ['gender', 'gen', 'sex'],
  wr: ['work_rate', 'work_rates', 'workrate'],
  gkDiv: ['goalkeeping_diving', 'gk_diving'],
  gkHan: ['goalkeeping_handling', 'gk_handling'],
  gkKic: ['goalkeeping_kicking', 'gk_kicking'],
  gkRef: ['goalkeeping_reflexes', 'gk_reflexes'],
  gkSpd: ['goalkeeping_speed', 'gk_speed'],
  gkPos: ['goalkeeping_positioning', 'gk_positioning'],
};

const normHeader = (h) => String(h).replace(/^﻿/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

// Minimal RFC-4180 CSV parser: quoted fields, embedded commas/newlines, "" escapes, CRLF, BOM.
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.length > 1 || row[0] !== '') rows.push(row); }
  if (!rows.length) return [];
  const headers = rows[0];
  return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ''])));
}

const clean = (v) => (v == null ? '' : String(v).replace(/ /g, ' ').trim());
const toInt = (v) => {
  const s = clean(v);
  if (!s) return null;
  const num = Number(s);
  return Number.isFinite(num) ? Math.round(num) : null;
};
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'player';

function parseHeight(v) {
  const s = clean(v);
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)/);
  if (!m) return null;
  let h = Number(m[1]);
  if (h > 0 && h < 3) h *= 100; // metres
  h = Math.round(h);
  return h >= 120 && h <= 230 ? h : null;
}

function parsePositions(v) {
  return clean(v).toUpperCase().split(/[,;/|]+/).map((p) => p.trim()).filter(Boolean);
}

// Convert raw row objects to compact players. opts: { gen } forces gender tag.
// Returns { players, stats: { rowsIn, dropped, dropReasons, dupesRemoved } }.
export function convertRows(rawRows, opts = {}) {
  const stats = { rowsIn: rawRows.length, dropped: 0, dropReasons: {}, dupesRemoved: 0 };
  const drop = (reason) => { stats.dropped++; stats.dropReasons[reason] = (stats.dropReasons[reason] || 0) + 1; };
  const players = [];
  const seen = new Set();

  rawRows.forEach((raw, idx) => {
    const byNorm = {};
    for (const [k, v] of Object.entries(raw)) byNorm[normHeader(k)] = v;
    const get = (field) => {
      for (const alias of ALIASES[field]) if (byNorm[alias] != null && clean(byNorm[alias]) !== '') return byNorm[alias];
      return '';
    };

    const n = clean(get('n')).replace(/\s+-\s*$/, '');
    if (!n) return drop('missing name');
    const ovr = toInt(get('ovr'));
    if (ovr == null || ovr < 1 || ovr > 99) return drop('missing/invalid overall (1-99)');
    const posList = parsePositions(get('positions'));
    const pos = posList[0];
    if (!pos || !VALID_POSITIONS.has(pos)) return drop(`missing/invalid primary position (${pos || 'empty'})`);

    const face = {};
    for (const f of ['pac', 'sho', 'pas', 'dri', 'def', 'phy']) {
      const v = toInt(get(f));
      if (v != null && (v < 0 || v > 99)) return drop(`attribute ${f} outside 0-99`);
      if (v != null) face[f] = v;
    }
    const gkRaw = { div: toInt(get('gkDiv')), han: toInt(get('gkHan')), kic: toInt(get('gkKic')),
      ref: toInt(get('gkRef')), spd: toInt(get('gkSpd')), pos: toInt(get('gkPos')) };
    const gk = {};
    for (const [k, v] of Object.entries(gkRaw)) if (v != null && v >= 0 && v <= 99) gk[k] = v;

    const club = clean(get('club'));
    const srcId = clean(get('id'));
    const dedupeKey = srcId ? `id:${srcId}` : `${n.toLowerCase()}|${club.toLowerCase()}|${ovr}|${pos}`;
    if (seen.has(dedupeKey)) { stats.dupesRemoved++; return; }
    seen.add(dedupeKey);

    const p = { id: srcId || `${opts.gen ? opts.gen.toLowerCase() + '-' : ''}${slugify(n)}-${idx}`, n };
    const fn = clean(get('fn'));
    if (fn && fn.toLowerCase() !== n.toLowerCase()) p.fn = fn;
    p.ovr = ovr;
    p.pos = pos;
    const alt = [...new Set([...posList.slice(1), ...parsePositions(get('alt'))])]
      .filter((a) => VALID_POSITIONS.has(a) && a !== pos);
    if (alt.length) p.alt = alt;

    if (pos === 'GK' && Object.keys(gk).length) {
      p.gk = gk; // face stats omitted: in source exports they are GK attrs relabelled
    } else {
      Object.assign(p, face);
      if (pos === 'GK' && Object.keys(gk).length) p.gk = gk;
    }

    const wf = toInt(get('wf')); if (wf != null && wf >= 1 && wf <= 5) p.wf = wf;
    const sm = toInt(get('sm')); if (sm != null && sm >= 1 && sm <= 5) p.sm = sm;
    const foot = clean(get('foot')).toLowerCase();
    if (foot.startsWith('l')) p.foot = 'L'; else if (foot.startsWith('r')) p.foot = 'R';
    const h = parseHeight(get('h')); if (h != null) p.h = h;
    const nat = clean(get('nat')); if (nat) p.nat = nat;
    if (club) p.club = club;
    const lg = clean(get('lg')); if (lg) p.lg = lg;
    const age = toInt(get('age')); if (age != null && age >= 14 && age <= 60) p.age = age;
    const genRaw = clean(opts.gen || get('gen')).toLowerCase();
    if (genRaw === 'm' || genRaw === 'male') p.gen = 'M';
    else if (genRaw === 'f' || genRaw === 'female') p.gen = 'F';
    const wr = clean(get('wr')); if (wr) p.wr = wr;

    players.push(p);
  });

  players.sort((a, b) => b.ovr - a.ovr || a.n.localeCompare(b.n));
  return { players, stats };
}

export function buildEdition(players, meta) {
  return {
    edition: meta.edition, season: meta.season, source: meta.source,
    sourceUrl: meta.sourceUrl, license: meta.license, snapshot: meta.snapshot,
    count: players.length, players,
  };
}

export function readInput(path) {
  const text = readFileSync(path, 'utf8');
  if (path.toLowerCase().endsWith('.json')) {
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : data.players;
    if (!Array.isArray(arr)) throw new Error('JSON input must be an array of rows (or {players:[...]})');
    return arr;
  }
  return parseCSV(text);
}

function main(argv) {
  const flags = {};
  const positional = [];
  for (const a of argv) {
    if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); flags[k] = v ?? 'true'; }
    else positional.push(a);
  }
  const [input, editionLabel, outputArg] = positional;
  if (!input || !editionLabel) {
    console.error('Usage: node scripts/import-players.mjs <input.csv|json> <edition-label> [output.json] [--season=] [--source=] [--source-url=] [--license=] [--snapshot=YYYY-MM-DD] [--gen=M|F]');
    process.exit(1);
  }
  const rows = readInput(input);
  const { players, stats } = convertRows(rows, { gen: flags.gen });
  const edition = buildEdition(players, {
    edition: editionLabel,
    season: flags.season || '',
    source: flags.source || basename(input),
    sourceUrl: flags['source-url'] || '',
    license: flags.license || 'unspecified — verify before publishing',
    snapshot: flags.snapshot || new Date().toISOString().slice(0, 10),
  });
  const output = outputArg || `public/data/${slugify(editionLabel)}.json`;
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(edition));
  console.log(`rows in:        ${stats.rowsIn}`);
  console.log(`players kept:   ${players.length}`);
  console.log(`dropped:        ${stats.dropped}`, stats.dropReasons);
  console.log(`dupes removed:  ${stats.dupesRemoved}`);
  console.log(`wrote:          ${output}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
