[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/rongt9161-oss/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/rongt9161-oss/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Voidchart — Chart the Veil

A complete space exploration game for the make.fun bounty
**[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)**.
Pilot the survey vessel **SS Kestrel** through the Veil sector: eight worlds and three
anomalies to chart before the expedition window closes — on one tank of fuel.

## The game

- **Fly with feel:** thrust, drift, brake, and click any world to set an autopilot course.
  Momentum is real; arriving slow enough to scan is half the skill.
- **Fuel is the decision:** every burn costs fuel, docking at Harbor Ring or Wayfarer Depot
  refuels for credits, and the Veil Rift jumps you across the sector for 10 fuel.
- **Scan to chart:** hold **E** near a world or anomaly and the ship matches its motion while
  the scan ring closes in. Each discovery pays credits and writes itself into the log.
- **A map that rewards going further:** the outer worlds and the ancient beacon pay the most;
  the asteroid belt between the inner and outer worlds charges a hull toll.
- **The clock:** 8:00 on the mission timer. Chart all 11 wonders to finish as
  Keeper of the Veil — or come home with what you found.

## Controls

| Input | Action |
| --- | --- |
| W / ↑, A / ←, D / → | Thrust, steer |
| S / ↓, Space | Brake |
| Click a world, station or anomaly | Set autopilot course |
| E (hold) | Scan the nearest chartable body |
| P / Esc | Pause |
| R | Fly again (after the expedition ends) |

## Play it

No build step, no network: open `game/index.html` in desktop Chrome, or serve it:

```bash
node serve.ts   # http://localhost:8080
```

`?seed=N` fixes the sector; `?shot=cover|play|start|end&seed=N` stages the screenshot
scenes (they play the real rules forward from a fresh sector, and the two play scenes
hunt for the richest frame of the flight).

## Layout

- `game/` — the game itself, static files only: `index.html` plus one-job ES modules
  under `game/src/` (`config`, `random`, `world`, `ship`, `scan`, `log`, `input`,
  `render`, `audio`, `shots`, `main`). No libraries, no assets, no network requests.
- `screenshots/` — three renders of the game's own code: title, mid-scan play, expedition end.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.

## Hand in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or later, standard library only. Two runs write the same bytes.
