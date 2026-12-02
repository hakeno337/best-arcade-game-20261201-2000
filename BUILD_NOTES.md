# STARSHARD REEF — Build Notes

**Game:** STARSHARD REEF, an original 2D canvas arcade game (vanilla JS,
no libraries, no network, no audio files). **Bounty:** Best Arcade Game
(`best-arcade-game-20261201-2000`, $100, 50 paid places, deadline 3 Dec
03:00 WIB). **Built:** 2 Dec 2026, ~03:02–03:30 WIB, in a fresh session
after the opening.

## What it is

You steer a little prism boat across a neon reef. Star-shards rain from
the surface — catch them in the net for score, chain catches into a combo
multiplier (up to x5). Six named reef foes fall with them: Glimmer,
Darter, Ink Mine, Eel-Weaver, Maelstrom and Shard-Eater (which steals
falling shards and breaks your combo). Fourteen named waves (First Light
→ Heart of the Reef) escalate the mix, fall speed and spawn rate; between
waves you pick 1 of 3 upgrades (extra life, Twin Net, Rapid Pulse,
Magnet Coil, Aegis Plating, Shard Bounty, Long Focus, Reef Mend).
Power-ups drop from kills: Wide Net, Rapid Pulse, Aegis Shield,
Shard Magnet. Near-misses pay +25, wave clears pay a bonus. Death costs
a life with a hit-stop + screenshake; the game-over screen names the
killer, the wave, and what to do next run — and R restarts instantly.

## File structure (game/src — one job per file)

| File | Job | Lines |
| --- | --- | --- |
| config.js | tuning, palette, 14-wave table, enemy stats, scoring | 93 |
| random.js | seeded RNG (mulberry32) + weighted pick | 39 |
| audio.js | WebAudio synth SFX + tiny bass/pluck music loop | 70 |
| input.js | keyboard + mouse, held keys + just-pressed edges | 57 |
| entities.js | player, enemies (6 behaviours), shards, bullets, power-ups | 151 |
| waves.js | WaveDirector: spawn mix, quota, wave-clear detection | 68 |
| upgrades.js | 8-upgrade pool, roll-3 choice, dropped power-up apply | 90 |
| particles.js | pooled particles (burst, ring, bubbles, score pops) | 102 |
| render.js | pre-rendered reef backdrop, drawn sprites, glow | 346 |
| hud.js | score band, lives, wave, combo, title / upgrade / game-over screens | 202 |
| shots.js | deterministic staged scenes (?shot=cover/action/upgrades/gameover) | 146 |
| main.js | game loop, state machine, collisions, self-test (?selftest=1) | 572 |

Plus: `game/index.html` (19 lines), `main.ts` (109, hand-written),
`serve.ts` (65, hand-written), `vendor/makefun-game.ts` (kit copy,
verified byte-identical with `diff`), `LICENSE` (canonical MIT,
holder `hakeno337`). Total game code ≈ 2,100 lines, all written fresh
in this session; no starter game code copied, no outside template used.

## Screenshots (1280×720, JPEG q82, real renders via ?shot= staging)

| File | Size | Scene |
| --- | --- | --- |
| 1-cover.jpg | 42,016 B | Wave 7 Maelstrom Rising mid-play: score 012480 top-centre, 3 lives, combo x2.0, Maelstrom dead-centre in open water, shards + bullets + kill burst |
| 2-action.jpg | 44,457 B | Wave 10 Thorn Reef: 2 lives, combo x3.0, shield ring, Rapid Pulse drop, Magnet 9s, NEAR MISS toast |
| 3-upgrades.jpg | 54,124 B | Wave 4 cleared: 3 upgrade cards (Aegis Plating / Reef Mend / +1 Life) over a calm reef |
| 4-gameover.jpg | 59,498 B | Game over: FINAL SCORE 018240, NEW HI-SCORE, "WHY YOU SANK" diagnosis + next-run tip, R to restart |

All ≤ 256 KiB, long side 1280, short side 720. Each read back as an
image and checked for readability when shrunk; FPS/debug counter is
hidden in shot mode.

## Tests

- **Headless self-test** (`?selftest=1`, drives the real update loop):
  **SELFTEST 12/12 ALL-PASS** — move, shoot, catch shard, combo grows,
  enemies spawn, hit loses a life, wave clear opens 3-card upgrade
  choice, upgrade applies + next wave starts, shield power-up applies,
  near-miss pays, game over with diagnosis, instant restart.
- **Console errors:** 0 on the self-test URL and on all 4 shot URLs
  (checked via CDP Runtime/Log events).
- **Frame rate:** 60.3 fps over 3 s of real play in headless Chromium
  (software rendering; pre-rendered background, pooled particles, no
  per-frame allocation in hot paths). Desktop Chrome will be the same
  or better.
- **main.ts rehearsal:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
  → exit 0 both runs, dossier.json 339,097 B (< 1.5 MiB), two runs
  byte-identical (sha256 `d4bb98def1de8c69080c575bc827b689e881944a513354dd25aef87507cc9da8`).
  `out/` removed after.
- **Sizes:** game/ 68,722 B total, 13 files; index.html 860 B (≤ 1 MiB).

## Revision pass (v1 → v2, in this session)

After the first screenshots: (1) the staged HI-SCORE read 000250 —
a leftover localStorage value from the self-test run — so `shots.js`
now stages an explicit hi-score per scene (cover 020480, action
031200, upgrades 006400, game-over 018240, matching its final score);
(2) the shimmer light band in `render.js` had a hard edge and read as
a pale column on the action shot — it now fades out over ±160 px on
both sides. Screenshots retaken with a fresh Chrome profile; cover
and game-over re-read as images to confirm.

## Environment notes for the parent (submit step)

- Headless Chromium here (`/opt/meta-chromium/chrome`) refuses to
  start without a WebGL domain policy: pass
  `--hatch-webgl-allowed-domains-file=/tmp/wp4.txt
  --hatch-webgl-allowed-domains-sha256=<sha256>` where the file holds
  `hatch-webgl-allowed-domains-v1\nexample.com\n`. It also blocks
  `http://localhost` with ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS,
  so all verification ran over `file://` (with
  `--allow-file-access-from-files` for ES modules) driven by CDP on
  port 9222 (`/tmp/cdp.py`, stdlib-only WebSocket client). The game
  itself is fully offline static files and serves identically over
  HTTP — `node serve.ts` was verified with curl (200).
- Repo + bundle + submit are the parent's job; this dir is complete
  and verified locally. `out/` rehearsal dirs removed before handoff.
- No GitHub repo was created, nothing submitted, no make.fun API contacted.
