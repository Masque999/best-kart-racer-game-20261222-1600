[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Masque999/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Masque999/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Lantern Loop Karts

An original eight-kart racer on the Moonlit Mangrove circuit, built for the
make.fun "best kart racer game" bounty. Pure static files under `game/` —
no build step, no network requests, no libraries.

![Start grid](screenshots/1-grid.jpg)
![Mid-race pack fight](screenshots/2-race.jpg)
![Finish](screenshots/3-finish.jpg)

## How to play

Serve the game folder with any static server, or open `game/index.html`
in desktop Chrome.

- **W A S D / arrow keys** — drive
- **Shift** — drift through a corner; release to cash the drift in as boost
  (blue charge, then orange for a longer burn)
- **Space or mouse click** — use the item you are holding
- **1 / 2 / 3** on the title screen — 3, 5 (default) or 8 laps
- **P / Esc** pause, **R** restart, **M** mute

You start fourth of eight. Drive through glowing `?` crates to pick up an
item: **Comet Boost**, **Bubble Shield**, **Ink Slick** (dropped behind you)
or a homing **Seeker Spark**. Leaders draw mostly defence while the back of
the field draws speed, so no race is settled on lap one. A hit spins a kart
exactly once, then grants brief immunity; a shield blocks one hit outright.

The circuit rewards learning: a hairpin by the lagoon, an S-curve under the
lanterns, and a narrow **gravel cut** across the infield that is shorter but
loose — brave, clean lines gain time, sloppy ones bog down. Grass is slow,
kerbs are neutral, and the minimap tracks all eight karts live.

## Features

- 8 distinct racers with names, colours and driving skill; AI brakes for
  curvature, changes line to pass, and spends items with intent
- Arcade kart physics: lateral grip, intentional drifting with charge tiers,
  boost flames, skid marks, drift smoke, kart-to-kart collisions
- Lap counter, live standings, position, speedometer, drift meter, minimap,
  countdown, final-lap banner and a full results table with best laps
- Synthesised WebAudio engine hum and effects (no audio files)
- Deterministic screenshot scenes via `?shot=start|play|end&seed=7`

## Layout

- `game/index.html` — page shell
- `game/src/track.js` — circuit geometry, racing line, item pads, grid
- `game/src/kart.js` — kart physics, drifting, AI drivers, ranking
- `game/src/items.js` — item crates and the four comeback tools
- `game/src/render.js` — circuit, karts, HUD and screens
- `game/src/audio.js` — synthesised sound
- `game/src/main.js` — race flow, input, camera, screenshot scenes
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (kit library in `vendor/`)

Run the hand-in locally with Node 22+:
`MAKEFUN_OUTPUT_DIR=/tmp/kart-out node main.ts`
