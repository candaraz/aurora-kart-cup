[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/candaraz/aurora-kart-cup/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/candaraz/aurora-kart-cup/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

# Aurora Kart Cup

A neon glacier kart racer. Race 3 laps on a glowing ice circuit under aurora ribbons, with 7 rivals, drift boosts, items, and a frozen-lake shortcut.

## How to run

Serve the `game/` directory statically, for example:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080. Shot URLs: `?shot=cover`, `?shot=drift`, `?shot=item`, `?shot=finish`.