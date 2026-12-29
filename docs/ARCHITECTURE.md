# Architecture

ULTIMATE FC is a fully static, local-first single-page application. There is
no backend, no account system, and no runtime database: player data ships
as static JSON, all game logic runs in the browser, and everything the user
creates is persisted locally in IndexedDB.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React + TypeScript |
| Build | Vite, with `base: './'` so the build works from any static path |
| Styling | Tailwind CSS, premium dark design system |
| Routing | Hash routing (no server rewrites needed on GitHub Pages) |
| Player data | Static per-edition JSON under `public/data/` |
| Persistence | IndexedDB in the browser |
| Hosting / CI | GitHub Pages, built and deployed by GitHub Actions |
| Languages | English and Persian (FA), with full RTL layout for Persian |

Editions shipped: **FC 26** and **FC 25**, base cards only. Card rarity
tiers are derived from rating (they are not official card types), and the
app ships no player photos or club badges. Data sources and licenses are
documented in [`DATA_SOURCES.md`](DATA_SOURCES.md); the chemistry model is
documented in [`CHEMISTRY.md`](CHEMISTRY.md).

## Folder structure

```
ultimate-fc-draft/
├── .github/workflows/deploy.yml   # CI: typecheck, test, build, deploy
├── docs/                          # architecture, chemistry, data sources
├── public/
│   └── data/                      # static per-edition player JSON
├── scripts/                       # data ingestion / processing scripts
└── src/
    ├── components/                # shared UI (cards, pitch, controls…)
    ├── pages/                     # one component per route
    └── lib/                       # framework-free engines and utilities
        ├── draft.ts               # draft flow state machine
        ├── chemistry.ts           # chemistry calculation
        ├── rating.ts              # team rating calculation
        ├── simulator.ts           # match simulation
        ├── challenges.ts          # challenge definitions + validation
        ├── formations.ts          # formation definitions
        ├── storage.ts             # IndexedDB persistence layer
        └── search.ts              # in-memory player index + querying
```

The `src/lib/` engines are deliberately framework-free pure TypeScript:
they take plain data in and return plain data out, which keeps them unit
testable without rendering React and reusable across the draft, squad
builder, challenges, and simulator pages.

## Data flow

1. **Ingestion (build time, offline).** Scripts in `scripts/` convert raw
   source datasets (kept locally in `data-raw/`, never committed) into
   compact, normalized JSON — one file per edition — in `public/data/`.
   Records are trimmed to the fields the app uses and rarity tiers are
   derived during this step.
2. **Lazy loading (runtime).** The app fetches only the selected edition's
   JSON, on demand, with a relative path so it resolves under the GitHub
   Pages project path. Switching editions fetches that edition and swaps
   the in-memory dataset; nothing is bundled into the JavaScript.
3. **In-memory index.** On load, `src/lib/search.ts` builds lookup indexes
   (by id, name tokens, club, league, nation, position) so explorer
   search/filter/sort and draft pick pools are answered from memory
   without re-scanning raw arrays on every keystroke.
4. **Engines.** Pages hand the current XI (player records + formation
   slots) to the chemistry, rating, challenge, and simulator engines and
   render their results; engines never fetch or mutate app state.

## State and persistence

Transient UI state (current draft picks, explorer filters, selected
edition and language) lives in React state. Durable user data is written
through `src/lib/storage.ts` to IndexedDB:

| Store / key | Contents |
| --- | --- |
| Saved squads | Named squads: edition, formation, slot → player id map |
| Draft history | Completed drafts with final rating/chemistry summary |
| Challenge progress | Per-challenge completion state |
| Settings | Language (EN/FA), selected edition, UI preferences |

Squads and history store player **ids plus edition**, not full player
records, so stored data stays small and always renders against the current
dataset. Because persistence is local to the browser, there is no sync,
no account, and clearing site data removes saved squads.

## Routing

Hash-based routes (`#/home`, `#/draft`, `#/builder`, `#/players`,
`#/compare`, `#/simulator`, `#/challenges`, `#/history`, `#/settings`,
and shareable `#/squad/<encoded>`) so every page
works on GitHub Pages without server-side rewrites and deep links survive
a refresh. The Vite `base: './'` setting keeps asset and data URLs
relative for the same reason.

## Performance

- **Per-edition lazy fetch** — users download one edition's data, not all
  of them, and not as part of the JS bundle.
- **Compact records** — ingestion strips unused fields and shortens the
  payload before it is committed to `public/data/`.
- **Pagination / windowing** — the explorer renders a page of results at
  a time instead of thousands of cards.
- **Code splitting** — routes are split so the initial load carries the
  shell and first page, not every feature.
- **In-memory indexes** — search and filtering avoid repeated full scans.

## Testing

- Unit tests cover the `src/lib/` engines (chemistry thresholds and caps,
  rating, draft flow, challenge validation, simulator invariants, search
  filtering) with small fixture squads.
- `npm run typecheck` and `npm run test` run in CI on every push to
  `main`; a failing typecheck or test blocks deployment.
- Responsive and accessibility behavior (keyboard navigation, focus
  states, RTL layout, reduced motion) is checked across phone, tablet,
  and desktop widths in both languages.

## Deployment

Pushing to `main` (or running the workflow manually) triggers
`.github/workflows/deploy.yml`: checkout → Node 24 with npm cache →
`npm ci` → typecheck → test → `npm run build` → upload `dist/` as the
Pages artifact → deploy with `actions/deploy-pages`. The workflow runs
with least-privilege permissions (`contents: read`, `pages: write`,
`id-token: write`) and a `pages` concurrency group so deployments never
overlap. The site is served from the `w1ripero/ultimate-fc-draft`
repository's GitHub Pages.

## Adding a new edition

1. Place the raw source dataset in `data-raw/` (git-ignored).
2. Run the ingestion script in `scripts/` to produce the normalized
   per-edition JSON in `public/data/`, following the existing record
   shape (ids, positions, club/league/nation, attributes, derived tier).
3. Register the edition in the app's edition list so the edition switcher
   and lazy loader know its id, label, and data file.
4. Verify the edition loads, search indexes build, and chemistry/rating
   behave on a sample XI; add fixture tests if the data shape changed.
5. Record the source and its license in `docs/DATA_SOURCES.md` and note
   the addition in `CHANGELOG.md`.
