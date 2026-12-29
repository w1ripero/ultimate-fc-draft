# Changelog

All notable changes to ULTIMATE FC are recorded here. Versions 0.1–1.9 are
the development milestones that led to the first public release; they were
built in phases during December 2026 and are listed with the 2.0 release
date rather than as separate published releases.

## [2.0.0] — 2026-12-29

First public release, deployed to GitHub Pages.

- Complete draft and squad-building experience over the FC 26 and FC 25
  base-card databases: player explorer, formations, draft mode, chemistry
  and team rating, squad builder, saved squads and draft history,
  challenges, player comparison, and a match simulator.
- Premium dark design system with an English/Persian language toggle,
  including full right-to-left layout for Persian.
- Local-first persistence: squads, history, settings, and challenge
  progress are stored in the browser (IndexedDB); no account or server.
- Automated build, typecheck, test, and deployment pipeline via GitHub
  Actions.

## [1.9.0] — 2026-12-29

- Optimization pass: lazy per-edition data loading, paginated player
  lists, code-split routes, and compact player records so the database
  stays fast to load and search.
- Final QA sweep across pages, viewports, and both languages.

## [1.8.0] — 2026-12-29

- Responsive layout pass for phone, tablet, and desktop widths.
- Accessibility pass: keyboard navigation, focus states, semantic
  landmarks, and reduced-motion support.

## [1.7.0] — 2026-12-29

- Match simulator: simulate a fixture between two built squads from their
  ratings and chemistry.

## [1.6.0] — 2026-12-29

- Player comparison: side-by-side attribute and profile comparison.

## [1.5.0] — 2026-12-29

- Challenges: build squads against stated constraints (rating, chemistry,
  league/nation/club requirements) with local progress tracking.

## [1.4.0] — 2026-12-29

- Persistence and history: saved squads, completed-draft history, and
  settings stored in IndexedDB, restored on return visits.

## [1.3.0] — 2026-12-29

- Squad builder: free-form squad construction from the full database with
  live chemistry and rating feedback.

## [1.2.0] — 2026-12-29

- Chemistry and rating engines: documented approximation of modern FC
  chemistry (in-position requirement, club/league/nation thresholds,
  3 points per player, team chemistry out of 33) and team rating.
  See `docs/CHEMISTRY.md`.

## [1.1.0] — 2026-12-29

- Draft mode: formation-first draft flow with round-by-round player picks.
- Formation library shared by draft and squad builder.

## [1.0.0] — 2026-12-29

- Player explorer: search, filter, and sort across the database with
  player detail views and rendered player cards.

## [0.4.0] — 2026-12-29

- Card engine: procedurally rendered player cards with derived rarity
  tiers (no official photos or badges).

## [0.3.0] — 2026-12-29

- Data ingestion: FC 26 and FC 25 base cards processed into compact
  static JSON editions under `public/data/`; sources and licenses
  documented in `docs/DATA_SOURCES.md`.

## [0.2.0] — 2026-12-29

- Database architecture: per-edition static JSON, lazy loading, and an
  in-memory search index; no backend or runtime database.

## [0.1.0] — 2026-12-29

- Project architecture: React + TypeScript + Vite + Tailwind single-page
  app with hash routing, relative asset base for GitHub Pages, and the
  premium dark design system with English/Persian (RTL) support.
