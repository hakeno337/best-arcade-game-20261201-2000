// Screenshot staging behind ?shot=cover|action|upgrades|gameover.
// Each scene stages a real game state (same world, same rules, same
// render) with a fixed seed, so the frame is what a real session looks
// like — never a mockup. shotMode freezes the sim, so staged positions
// are the positions in the frame. The nearest threat is always placed in
// open water near the centre of the frame, never at an edge.
import { makeEnemy, makeShard, makePowerup } from './entities.js';
import { ENEMY_STATS } from './config.js';

function stageBase(game, seed, waveIndex, score, lives, combo, hiScore) {
  game.newGame(seed);
  game.state = 'play';
  game.waves.startWave(waveIndex);
  game.waves.state = 'active';
  game.score = score;
  game.hiScore = hiScore;
  game.player.lives = lives;
  game.combo = combo;
  game.comboTimer = game.player.comboWindow;
  game.player.x = 640;
  game.player.y = 648;
}

function placeEnemy(game, kind, x, y) {
  const e = makeEnemy(kind, x, y, game.waves.wave.fall, game.rng, 0);
  e.baseX = x;
  game.enemies.push(e);
  return e;
}

function placeShard(game, x, y) {
  const s = makeShard(x, y, game.rng);
  s.y = y;
  s.x = x;
  game.shards.push(s);
  return s;
}

/** Cover: Wave 7, mid-play, the reef at its busiest — and the Maelstrom
 *  dead-centre in open water, glowing, impossible to miss when shrunk. */
function stageCover(game) {
  stageBase(game, 11, 6, 12480, 3, 12, 20480);
  const p = game.player;
  p.x = 640;
  p.tilt = 0.12;
  // The threat, centre-frame in open water: a Maelstrom at (640, 330),
  // screen-centre, with a Darter diving beside it.
  placeEnemy(game, 'maelstrom', 640, 330);
  placeEnemy(game, 'darter', 770, 296);
  placeEnemy(game, 'inkMine', 500, 268);
  placeEnemy(game, 'eelWeaver', 880, 210);
  placeEnemy(game, 'glimmer', 380, 190);
  placeEnemy(game, 'glimmer', 950, 350);
  placeEnemy(game, 'darter', 240, 300);
  // Shards raining in a readable arc above the boat.
  placeShard(game, 560, 420);
  placeShard(game, 640, 470);
  placeShard(game, 720, 400);
  placeShard(game, 480, 520);
  placeShard(game, 820, 500);
  // Bullets mid-flight, fired a moment ago.
  game.bullets.push({ x: 628, y: 560, vx: 0, vy: -720, damage: 1, dead: false });
  game.bullets.push({ x: 652, y: 520, vx: 0, vy: -720, damage: 1, dead: false });
  game.bullets.push({ x: 640, y: 600, vx: 0, vy: -720, damage: 1, dead: false });
  // A fresh kill bursting beside the boat, and a power-up drifting down.
  game.particles.burst(700, 380, ENEMY_STATS.glimmer.color, 14, 200);
  game.particles.ring(700, 380, '#ffd166');
  const pw = makePowerup('shield', 430, 300);
  game.powerups.push(pw);
  game.particles.bubbles(640, 620, 8);
  game.toast('Ink Mine down — +120', true);
  game.time = 3.2;
}

/** Action: Wave 10, two lives left, combo x4, eels weaving through a
 *  shard rain while a power-up drops into the boat's lane. */
function stageAction(game) {
  stageBase(game, 23, 9, 24860, 2, 24, 31200);
  const p = game.player;
  p.x = 520;
  p.tilt = -0.18;
  p.shield = true;
  placeEnemy(game, 'eelWeaver', 640, 300);
  placeEnemy(game, 'eelWeaver', 760, 240);
  placeEnemy(game, 'maelstrom', 420, 260);
  placeEnemy(game, 'inkMine', 900, 330);
  placeEnemy(game, 'darter', 580, 200);
  placeEnemy(game, 'shardEater', 980, 380);
  placeEnemy(game, 'glimmer', 300, 220);
  placeShard(game, 520, 430);
  placeShard(game, 600, 380);
  placeShard(game, 680, 470);
  placeShard(game, 440, 500);
  placeShard(game, 760, 540);
  placeShard(game, 900, 420);
  game.bullets.push({ x: 508, y: 560, vx: 0, vy: -720, damage: 1, dead: false });
  game.bullets.push({ x: 532, y: 500, vx: 0, vy: -720, damage: 1, dead: false });
  game.particles.burst(640, 300, ENEMY_STATS.eelWeaver.color, 10, 160);
  const pw = makePowerup('rapid', 640, 260);
  game.powerups.push(pw);
  game.powerTimers.magnet = 9;
  game.toast('NEAR MISS +25', true);
  game.time = 5.1;
}

/** Upgrades: wave 4 cleared, the three-card choice open over a calm reef. */
function stageUpgrades(game) {
  stageBase(game, 37, 3, 5320, 3, 0, 6400);
  game.wavesCleared = 4;
  game.lastWaveBonus = 300;
  game.state = 'upgrade';
  game.upgradeChoices = game.rollChoices();
  placeEnemy(game, 'glimmer', 300, 200);
  placeEnemy(game, 'glimmer', 980, 240);
  placeShard(game, 640, 300);
  placeShard(game, 760, 360);
  game.particles.bubbles(640, 600, 6);
  game.time = 2.4;
}

/** Game over: sunk by an Ink Mine on Wave 7, with the diagnosis on screen. */
function stageGameOver(game) {
  stageBase(game, 51, 6, 18240, 0, 0, 18240);
  game.wavesCleared = 6;
  game.stats.shardsCaught = 87;
  game.stats.bestCombo = 3.5;
  game.state = 'over';
  game.deathCause = 'An Ink Mine drifted into your hull on Wave 7 — Maelstrom Rising.';
  game.deathTip = 'Next run: shoot mines from below the blast line, and take Aegis Plating when it is offered.';
  placeEnemy(game, 'inkMine', 640, 420);
  placeEnemy(game, 'maelstrom', 860, 300);
  game.particles.burst(640, 620, '#ff5da2', 26, 260);
  game.particles.ring(640, 620, '#ff7a59');
  game.time = 4.4;
}

/**
 * Set the game to the named scene and return nothing; the main loop renders
 * the next frame from this state. Unknown names fall back to the cover.
 */
export function stageShot(name, game) {
  if (name === 'action') stageAction(game);
  else if (name === 'upgrades') stageUpgrades(game);
  else if (name === 'gameover') stageGameOver(game);
  else stageCover(game);
}
