# ULTIMATE FC — FC Draft & Squad Builder

A complete, production-quality FC Draft simulator and Ultimate Team squad
builder that runs entirely in the browser. Draft a dream XI from **36,142
real player records** (FC 26 + FC 25), with seeded five-choice picks,
chemistry, a squad builder, a player database explorer, comparisons, a
match simulator and rule-enforced draft challenges. English + Persian
(فارسی, RTL) UI.

**Live site:** https://w1ripero.github.io/ultimate-fc-draft/
(deployed from `main` via GitHub Actions → GitHub Pages)

> Unofficial fan-made project. Not affiliated with EA Sports. Player data
> comes from openly licensed community datasets (see
> [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)); card frames are original
> artwork — no official photos, badges or card designs are used.

## Features

- **Draft Mode** — 13 formations with accurate pitch layouts; five
  randomized, position-eligible choices per slot (GK slots are GK-only);
  reproducible seed; difficulty bands (Casual / Standard / Elite /
  Mystery); starting XI + 7 subs + 5 reserves; captain selection;
  mid-draft formation changes that keep compatible players; replace /
  re-pick any slot; progress auto-saves after every pick and survives
  refresh; results screen with rating, chemistry, best player, strongest
  line, club/league/nation/tier distributions, completion time, and
  shareable squad links.
- **Squad Builder** — search the full database per slot, add / remove /
  replace / swap, multiple saved squads (duplicate, rename, delete),
  auto-fill best XI, random fill, JSON export/import, share links, live
  rating + chemistry.
- **Chemistry & rating engines** — documented approximation of the modern
  FC chemistry system (in-position required; club 2/4/7, league 3/5/8,
  nation 2/4/6 thresholds; 3 points per player, 33 total) and the FC-style
  weighted squad rating. See [docs/CHEMISTRY.md](docs/CHEMISTRY.md). It is
  labeled as an approximation in the UI — not the official EA formula, and
  there is no manager bonus (no manager data).
- **Players explorer** — accent-insensitive partial-name search; filters
  for rating, position, club, league, nation, derived tier, edition and
  gender (where the source provides it); sorting by OVR/PAC/SHO/PAS/DRI/
  DEF/PHY; grid + list views; pagination; full attribute detail modal.
- **Compare** — 2–4 players side by side with bar charts and best-value
  highlighting per row (no "universal winner" is declared).
- **Match simulator** — two saved squads (or random XIs), tactics
  (mentality / tempo / pressing), a transparent seeded Poisson model built
  from rating, chemistry and ATT/MID/DEF/GK unit strengths, animated event
  timeline and final stats. Entertainment only — not EA's match engine and
  not real-world probabilities.
- **Challenges** — 12 rule-enforced draft challenges (one-league,
  one-nation, rating caps/floors, mixed-league, chemistry target, budget
  cap, mystery, position roulette, …) with completion records and
  personal bests.
- **Persistence** — IndexedDB (localStorage fallback) for draft progress,
  draft history, saved squads, preferences, challenge records and custom
  imported editions; full export/import of your data as JSON;
  corruption-safe loading.
- **Accessibility & mobile** — keyboard navigation, visible focus, ARIA
  labels, `prefers-reduced-motion` support, mobile bottom navigation, no
  horizontal overflow.

## Player database

| Edition | Players | Snapshot | Source | License |
|---|---|---|---|---|
| FC 26 (2025/26) | 18,405 | 2025-09-19 | [rovnez — FC 26 Player Data](https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data) (SoFIFA-derived) | CC BY 4.0 |
| FC 25 (2024/25) | 17,737 (16,161 M / 1,576 F) | 2024-09-26 | [nyagami — EA Sports FC 25 Database](https://www.kaggle.com/datasets/nyagami/ea-sports-fc-25-database-ratings-and-stats) | Apache 2.0 |

36,142 card records total, zero rows dropped or fabricated. Full computed
coverage numbers: [docs/DATABASE_REPORT.md](docs/DATABASE_REPORT.md).
Sources, inclusions/exclusions and licenses:
[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

Honest scope notes:

- **Base cards only.** The licensed sources contain no promo, TOTW, Icon
  or Hero variants, so none are invented. Gold/Silver/Bronze "rare" tiers
  are *derived from overall rating* and labeled as derived everywhere.
- **No player photos or club badges** — original card frames with
  silhouette/initials, nation code chips and initials crests instead.
- Goalkeepers carry real GK attributes (DIV/HAN/KIC/REF/SPD/POS) where the
  source provides them; outfield face stats are never relabeled.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript strict
npm test           # Vitest unit tests (engines, chemistry, draft, simulator…)
npm run build      # production build into dist/
npm run preview    # serve the production build
```

Requires Node 20+ (developed on Node 24). No backend, no API keys — the
player data ships as static per-edition JSON in `public/data/`, fetched on
demand.

## Updating / adding player data

```bash
# Rebuild shipped editions from raw downloads in data-raw/ (see DATA_SOURCES.md)
node scripts/build-data.mjs

# Import any CSV/JSON player file as a new edition (validates every row,
# prints a rejection report, never invents missing stats)
node scripts/import-players.mjs <input.csv|json> "<edition label>" [output.json] \
  [--season=2026/27] [--source=...] [--source-url=...] [--license=...] [--snapshot=YYYY-MM-DD]
```

You can also import a CSV/JSON edition directly in the app under
**Settings → Data**; it is stored locally and usable in every mode.

## Architecture

React 19 + TypeScript (strict) + Vite + Tailwind CSS 4. Hash routing and a
relative Vite base (`./`) so GitHub Pages refreshes and sub-path hosting
just work. Business logic lives in pure, unit-tested engines under
`src/lib/` (draft, chemistry, rating, simulator, challenges, formations,
search, storage, share). Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Version history: [CHANGELOG.md](CHANGELOG.md).

## Deployment

Pushing to `main` runs
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): install →
typecheck → test → build → deploy `dist/` to GitHub Pages
(`pages: write` + `id-token: write`, `github-pages` environment). One-time
setup: repository **Settings → Pages → Source: GitHub Actions**.

## License

Code: [MIT](LICENSE). Datasets remain under their own licenses (CC BY 4.0
for FC 26 with attribution to rovnez; Apache 2.0 for FC 25) — see
[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).
