# Data sources

Player data shipped in `public/data/` comes from the public Kaggle datasets below.
Licenses were verified against the Kaggle dataset metadata API
(`https://www.kaggle.com/api/v1/datasets/view/<owner>/<slug>`, field `licenseName`)
at download time. Ratings are copied verbatim from the sources — nothing is
derived, estimated, or fabricated. No FUTBIN (or other anti-bot-protected site)
scraping was used.

## Shipped editions

### FC 26 — `public/data/fc26.json`

- Source: rovnez, “FC 26 (FIFA 26) Player Data” (Kaggle; author states it was
  curated by scraping sofifa.com, for educational/research purposes)
- URL: https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data
- License (verified via Kaggle metadata): **Attribution 4.0 International (CC BY 4.0)**
  — attribution to rovnez / the dataset page is required; this file and the
  `source`/`sourceUrl`/`license` fields in `fc26.json` provide it.
- Snapshot: source rows carry `fifa_update_date` 2025-09-19 (update 4);
  dataset last updated 2025-09-22. Shipped `snapshot` is `2025-09-19`.
- Raw file: `data-raw/fc26/FC26_20250921.csv` (18,405 rows)

### FC 25 — `public/data/fc25.json`

- Source: nyagami (Davis Nyagami), “EA SPORTS FC 25 Database, Ratings and Stats”
  (Kaggle; author states it was derived from EA's official ratings site,
  https://www.ea.com/games/ea-sports-fc/ratings)
- URL: https://www.kaggle.com/datasets/nyagami/ea-sports-fc-25-database-ratings-and-stats
- License (verified via Kaggle metadata): **Apache 2.0**
- Snapshot: dataset last updated 2024-09-26 (no per-row date in source).
  Shipped `snapshot` is `2024-09-26`.
- Raw files: `data-raw/fc25-nyagami/male_players.csv` (16,161 rows) and
  `data-raw/fc25-nyagami/female_players.csv` (1,576 rows). Gender (`gen`) is
  tagged from which file a row came from; it is not a source column.
  (`all_players.csv` in the same download is the union of the two and is not used.)

### Evaluated but not shipped

- aniss7, “Fifa/EA FC 25 player data from Sofifa (2025-06-03)”
  (https://www.kaggle.com/datasets/aniss7/fifa-player-data-from-sofifa-2025-06-03,
  license verified via Kaggle metadata: **MIT**, 18,205 rows). It contains only
  sub-attributes (acceleration, finishing, …), no PAC/SHO/PAS/DRI/DEF/PHY face
  stats. Deriving face stats from sub-attributes would mean inventing ratings,
  so it was not used. It remains in `data-raw/` for reference only.

## What is / isn't included

- **Base cards only**: one record per player per edition, with the source's
  overall, primary/alternative positions, face stats (outfield) or GK
  attributes (goalkeepers), weak foot, skill moves, preferred foot, height,
  nation, club, league, and age where the source provides them.
- **No official promo / Icon / Hero / TOTY etc. cards**: the sources contain
  base ratings only, so no special-card variants exist in the data. Any rarity
  tier shown in the app (e.g. bronze/silver/gold) is **derived from the overall
  rating by the app** and must be labelled as derived, not as an official card type.
- **No player photos, club badges, or nation flags**: the sources' image URLs
  point at third-party CDNs (SoFIFA/EA assets) whose reuse rights are not
  covered by the dataset licenses above, so no image URLs are shipped.
  The app should use generated/initial-based artwork instead.
- **Goalkeepers**: `pac/sho/pas/dri/def/phy` are omitted for GKs. In the FC 25
  source those columns are the GK attributes relabelled (PAC=diving,
  SHO=handling, PAS=kicking, DRI=reflexes, PHY=positioning — verified equal for
  all 1,999 GKs); in the FC 26 source they are empty for GKs. GKs instead carry
  `gk:{div,han,kic,ref,spd,pos}` (`spd` only where the source has GK speed:
  FC 26 yes, FC 25 no).
- **Missing fields are omitted, never invented**: e.g. FC 26 has no gender
  column and an empty `work_rate` column, so `gen`/`wr` are absent in
  `fc26.json`; FC 25 has no full-name or work-rate column, so `fn`/`wr` are
  absent in `fc25.json`; 89 FC 26 players have no club/league in the source.
  See `docs/DATABASE_REPORT.md` for computed missing-field counts.
- Player/club/league names and ratings are factual game data as published in
  the licensed datasets; this project is not affiliated with EA Sports.

## Schema

Each `public/data/<edition>.json` is
`{edition, season, source, sourceUrl, license, snapshot, count, players:[...]}`
sorted by overall descending. Each player is a compact object; absent fields
mean “unknown in source”:

```json
{"id":"231747","n":"K. Mbappé","fn":"Kylian Mbappé Lottin","ovr":91,"pos":"ST",
 "alt":["LW","LM"],"pac":97,"sho":90,"pas":81,"dri":92,"def":37,"phy":76,
 "wf":4,"sm":5,"foot":"R","h":182,"nat":"France","club":"Real Madrid",
 "lg":"La Liga","age":26}
```

`id` is the source player id where available (FC 26), otherwise
`<gen>-<name-slug>-<source-row-index>` (FC 25). `public/data/index.json` lists
the shipped editions with counts, source, license, and snapshot.

## Rebuilding / updating / adding an edition

Raw downloads live in `data-raw/` and are **gitignored** (along with `*.zip`);
only the built JSON in `public/data/` is committed.

Download (Kaggle public endpoint, no auth):

```bash
mkdir -p data-raw/fc26 data-raw/fc25-nyagami
curl -L https://www.kaggle.com/api/v1/datasets/download/rovnez/fc-26-fifa-26-player-data -o data-raw/fc26-rovnez.zip
curl -L https://www.kaggle.com/api/v1/datasets/download/nyagami/ea-sports-fc-25-database-ratings-and-stats -o data-raw/fc25-nyagami.zip
# unzip fc26-rovnez.zip into data-raw/fc26/ and fc25-nyagami.zip into data-raw/fc25-nyagami/
```

Verify a dataset's license before use:

```bash
curl -s https://www.kaggle.com/api/v1/datasets/view/<owner>/<slug> | grep -o '"licenseName":"[^"]*"'
```

Rebuild everything (pure Node, no dependencies):

```bash
node scripts/build-data.mjs     # public/data/*.json + index.json + docs/DATABASE_REPORT.md
node scripts/report.mjs         # regenerate the report only
```

Import a single new/updated file (CSV or JSON array; common column aliases are
mapped, invalid rows are rejected with a printed report):

```bash
node scripts/import-players.mjs <input.csv|json> "<edition label>" [output.json] \
  [--season=2025/26] [--source="..."] [--source-url=...] [--license="..."] \
  [--snapshot=YYYY-MM-DD] [--gen=M|F]
```

To add an edition permanently, add an entry to `EDITIONS` in
`scripts/build-data.mjs` with its raw path(s) and verified license metadata,
then rerun the build. Never ship a dataset whose license you have not verified,
and never derive face stats that the source does not contain.
