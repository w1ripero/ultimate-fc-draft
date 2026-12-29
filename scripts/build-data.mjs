#!/usr/bin/env node
// Regenerate public/data/ + docs/DATABASE_REPORT.md from raw downloads in data-raw/.
// Pure Node, no deps. Run from repo root: node scripts/build-data.mjs
//
// Expected raw files (gitignored; see docs/DATA_SOURCES.md for download commands):
//   data-raw/fc26/FC26_20250921.csv                     (rovnez FC 26, CC BY 4.0)
//   data-raw/fc25-nyagami/male_players.csv              (nyagami FC 25, Apache 2.0)
//   data-raw/fc25-nyagami/female_players.csv            (nyagami FC 25, Apache 2.0)
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { readInput, convertRows, buildEdition } from './import-players.mjs';
import { generateReport } from './report.mjs';

const EDITIONS = [
  {
    file: 'fc26.json',
    meta: {
      edition: 'FC 26', season: '2025/26',
      source: 'rovnez — FC 26 (FIFA 26) Player Data (Kaggle, SoFIFA-derived)',
      sourceUrl: 'https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data',
      license: 'CC BY 4.0 (Attribution 4.0 International)',
      snapshot: '2025-09-19', // fifa_update_date in source rows; dataset last updated 2025-09-22
    },
    inputs: [{ path: 'data-raw/fc26/FC26_20250921.csv' }],
  },
  {
    file: 'fc25.json',
    meta: {
      edition: 'FC 25', season: '2024/25',
      source: 'nyagami (Davis Nyagami) — EA SPORTS FC 25 Database, Ratings and Stats (Kaggle, derived from EA ratings site)',
      sourceUrl: 'https://www.kaggle.com/datasets/nyagami/ea-sports-fc-25-database-ratings-and-stats',
      license: 'Apache 2.0',
      snapshot: '2024-09-26', // dataset last-updated date (no per-row date in source)
    },
    // Gender is not a column; it is known from which source file a row came from.
    inputs: [
      { path: 'data-raw/fc25-nyagami/male_players.csv', gen: 'M' },
      { path: 'data-raw/fc25-nyagami/female_players.csv', gen: 'F' },
    ],
  },
];

mkdirSync('public/data', { recursive: true });
mkdirSync('docs', { recursive: true });
mkdirSync('data-raw', { recursive: true });

const editions = [];
const byEdition = {};
for (const { file, meta, inputs } of EDITIONS) {
  let players = [];
  const agg = { rowsIn: 0, dropped: 0, dropReasons: {}, dupesRemoved: 0 };
  for (const input of inputs) {
    const rows = readInput(input.path);
    const res = convertRows(rows, { gen: input.gen });
    players = players.concat(res.players);
    agg.rowsIn += res.stats.rowsIn;
    agg.dropped += res.stats.dropped;
    agg.dupesRemoved += res.stats.dupesRemoved;
    for (const [k, v] of Object.entries(res.stats.dropReasons)) agg.dropReasons[k] = (agg.dropReasons[k] || 0) + v;
    console.log(`${meta.edition} <- ${input.path}: rows=${res.stats.rowsIn} kept=${res.players.length} dropped=${res.stats.dropped} dupes=${res.stats.dupesRemoved}`);
  }
  // Cross-file dedupe (e.g. male/female overlap) by id, then re-sort.
  const seen = new Set();
  players = players.filter((p) => (seen.has(p.id) ? (agg.dupesRemoved++, false) : (seen.add(p.id), true)));
  players.sort((a, b) => b.ovr - a.ovr || a.n.localeCompare(b.n));

  const data = buildEdition(players, meta);
  writeFileSync(`public/data/${file}`, JSON.stringify(data));
  editions.push({ ...data, file });
  byEdition[meta.edition] = agg;
  console.log(`${meta.edition}: ${players.length} players -> public/data/${file} (${statSync(`public/data/${file}`).size} bytes)`);
}

const index = {
  generatedAt: new Date().toISOString(),
  editions: editions.map(({ edition, season, file, count, source, sourceUrl, license, snapshot }) =>
    ({ edition, season, file, count, source, sourceUrl, license, snapshot })),
};
writeFileSync('public/data/index.json', JSON.stringify(index));
console.log(`index -> public/data/index.json (${statSync('public/data/index.json').size} bytes)`);

const stats = { generatedAt: index.generatedAt, byEdition };
writeFileSync('data-raw/build-stats.json', JSON.stringify(stats, null, 2));
writeFileSync('docs/DATABASE_REPORT.md', generateReport(editions, byEdition, index.generatedAt));
console.log('report -> docs/DATABASE_REPORT.md');
