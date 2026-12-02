[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/hakeno337/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/hakeno337/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# STARSHARD REEF — an arcade game on a neon reef

A complete arcade game that runs offline in a desktop browser from static
files. Steer a little prism boat across a neon reef: catch falling
star-shards in your net, chain catches into a combo multiplier (up to x5),
and shoot the reef foes that fall with them. Survive 14 named waves, pick
an upgrade between waves, and chase the hi-score.

**Play:** `node serve.ts`, then open http://localhost:8080

## The game

- **Score chase** — score at the top, hi-score beside it, lives as hearts
  in the corner, wave name and number always visible, combo meter that
  pays for risk.
- **14 named waves** — from "First Light" to "Heart of the Reef", each with
  its own enemy mix, fall speed and spawn rate.
- **6 named foes** — Glimmer, Darter, Ink Mine, Eel-Weaver, Maelstrom and
  Shard-Eater (which steals falling shards and breaks your combo).
- **Upgrades between waves** — pick 1 of 3 from a pool of 8 (extra life,
  Twin Net, Rapid Pulse, Magnet Coil, Aegis Plating, Shard Bounty,
  Long Focus, Reef Mend).
- **Power-up drops** — Wide Net, Rapid Pulse, Aegis Shield, Shard Magnet.
- **Risk pays** — near-misses pay +25, wave clears pay a bonus.
- **Death with a diagnosis** — the game-over screen names what killed you,
  on which wave, and what to do next run. R restarts instantly.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Steer the boat |
| Space / hold mouse | Fire pulse |
| Mouse | Aim |
| 1–3 / click | Pick an upgrade between waves |
| R / click | Restart after game over · P pause · M mute |

## Structure

- `game/src/config.js` — tuning, palette, 14-wave table, enemy stats, scoring
- `game/src/random.js` — seeded RNG (mulberry32) + weighted pick
- `game/src/audio.js` — WebAudio synth SFX + tiny bass/pluck music loop
- `game/src/input.js` — keyboard + mouse, held keys + just-pressed edges
- `game/src/entities.js` — player, enemies (6 behaviours), shards, bullets, power-ups
- `game/src/waves.js` — WaveDirector: spawn mix, quota, wave-clear detection
- `game/src/upgrades.js` — 8-upgrade pool, roll-3 choice, dropped power-up apply
- `game/src/particles.js` — pooled particles (burst, ring, bubbles, score pops)
- `game/src/render.js` — pre-rendered reef backdrop, drawn sprites, glow
- `game/src/hud.js` — score band, lives, wave, combo, title / upgrade / game-over screens
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|action|upgrades|gameover`)
- `game/src/main.js` — game loop, state machine, collisions, self-test (`?selftest=1`)

Vanilla JavaScript + Canvas 2D only. No libraries, no network requests, no
external assets — every pixel and sound is drawn or synthesised by this code.

Built for the [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000)
best arcade game bounty.
