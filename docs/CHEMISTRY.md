# Chemistry & Team Rating

This document describes the chemistry and rating model **as implemented**
in `src/lib/chemistry.ts` and `src/lib/rating.ts`.

> **Approximation disclaimer.** This is a documented approximation of
> modern EA SPORTS FC chemistry, built for a fan project from publicly
> understood rules. It is not EA's official formula, is not affiliated
> with EA Sports, and may differ from in-game results in edge cases
> (special cards, position changes, manager/league effects, and any
> season-specific tuning are not modelled).

## Chemistry rules

Chemistry is calculated over the starting XI only.

1. **In-position requirement.** A player earns chemistry only when played
   in one of their listed positions. A player out of position earns
   **0 chemistry**, regardless of club, league, or nation links.
2. **Three link types.** For an in-position player, count how many
   players in the starting XI — **including the player themselves** —
   share their club, their league, and their nation. Each count maps to
   0–3 points via the thresholds below.
3. **Per-player cap.** The three link scores are summed and capped at
   **3 points per player**.
4. **Team chemistry.** The capped per-player scores are summed across
   the XI, giving a team chemistry out of **33** (11 × 3).

There is **no manager** in the model: the datasets contain no manager
data, so no manager club/league/nation bonus is applied.

### Thresholds

| Players sharing the link (incl. self) | Club | League | Nation |
| --- | ---: | ---: | ---: |
| 1 point | 2 | 3 | 2 |
| 2 points | 4 | 5 | 4 |
| 3 points | 7 | 8 | 6 |

Below the first threshold a link scores 0. For example, 5 players from
the same league score 2 league points; a 6th and 7th add nothing until
the count reaches 8.

### Worked example

Three players from the same starting XI:

| Player | In position? | Same club | Same league | Same nation | Link points | Chemistry |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| A | Yes | 4 → 2 | 6 → 2 | 3 → 1 | 2 + 2 + 1 = 5 | **3** (capped) |
| B | Yes | 2 → 1 | 4 → 1 | 1 → 0 | 1 + 1 + 0 = 2 | **2** |
| C | No | 7 | 8 | 6 | — | **0** (out of position) |

Player A shows the cap: strong links everywhere still yield at most 3.
Player C shows the position rule: perfect links earn nothing out of
position. Summing the capped scores of all eleven players gives the team
chemistry, displayed as `X / 33`.

## Team rating

Team rating uses the FC-style weighted mean implemented in
`src/lib/rating.ts`: the plain mean of the XI overalls plus a small bonus
for how far the best players sit above that mean (the well-known public
approximation of the in-game squad rating):

```
mean   = (sum of XI overall ratings) / 11
excess = sum of (ovr - mean) for players above the mean
team rating = round( mean + excess / 18 )
```

Empty slots are excluded, so a partial squad shows the rating of its
filled slots. Bench/reserve players do not count.

## Data notes

- **Base cards only.** The FC 26 and FC 25 datasets contain base cards;
  special-card chemistry behavior (e.g. cards that always play on full
  chemistry or link differently) is out of scope.
- **Derived rarity tiers.** Card tiers shown in the app are derived from
  overall rating during data ingestion; they are display tiers, not
  official EA card types, and they do not affect chemistry.
- **Positions** come from each player's listed positions in the dataset;
  alternate positions count as in-position, exactly as listed.
