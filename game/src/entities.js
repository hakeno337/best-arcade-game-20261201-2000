// Entities: the player boat, enemies, shards, bullets and power-ups.
// One job: hold their state and move them; rendering lives in render.js,
// spawning rules live in waves.js.
import { ENEMY_STATS, PALETTE, PLAYER, W, PLAY_TOP, PLAY_BOTTOM } from './config.js';

export function makePlayer() {
  return {
    x: PLAYER.x0,
    y: PLAYER.y,
    vx: 0,
    tilt: 0, // visual lean, eased toward velocity — the boat never snaps
    bobPhase: 0,
    lives: PLAYER.lives,
    invuln: 0,
    shield: false,
    fireTimer: 0,
    streams: 1, // bullet streams (Wide Net / Twin Net raise this)
    fireInterval: PLAYER.fireInterval,
    magnetR: 0, // 0 = off; >0 attracts shards within this radius
    shardBonus: 0, // +points per shard from upgrades
    comboWindow: 4.0,
    dead: false,
  };
}

export function makeEnemy(kind, x, y, fall, rng, t) {
  const s = ENEMY_STATS[kind];
  return {
    kind, x, y, r: s.r, hp: s.hp, maxHp: s.hp,
    speed: fall * s.speed,
    baseX: x, // anchor for sine / spiral drift
    t: t || 0,
    seed: rng.next() * Math.PI * 2,
    score: s.score,
    color: s.color,
    label: s.label,
    flash: 0, // hit flash timer
    nearMissed: false,
    dead: false,
  };
}

export function updateEnemy(e, dt, game) {
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  const wob = Math.sin(e.t * 2.1 + e.seed);
  switch (e.kind) {
    case 'glimmer':
      e.y += e.speed * dt;
      e.x = e.baseX + wob * 26;
      break;
    case 'darter':
      // Hangs, then dives in a burst toward the boat's lane.
      e.y += e.speed * dt * (0.55 + 0.45 * Math.max(0, Math.sin(e.t * 1.4 + e.seed)));
      e.x = e.baseX + wob * 46;
      break;
    case 'inkMine':
      e.y += e.speed * dt;
      e.x = e.baseX + wob * 10;
      break;
    case 'eelWeaver':
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(e.t * 2.6 + e.seed) * 150;
      break;
    case 'maelstrom':
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(e.t * 3.4 + e.seed) * 90;
      e.r = ENEMY_STATS.maelstrom.r + Math.sin(e.t * 5) * 4;
      break;
    case 'shardEater': {
      // Hunts the nearest falling shard and eats it.
      let target = null;
      let best = 1e9;
      for (const s of game.shards) {
        const d = Math.hypot(s.x - e.x, s.y - e.y);
        if (d < best) { best = d; target = s; }
      }
      if (target) {
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.x += (dx / len) * e.speed * 1.15 * dt;
        e.y += (dy / len) * e.speed * 0.8 * dt;
        if (best < e.r + 12) {
          target.eaten = true;
          game.onShardEaten(e);
        }
      } else {
        e.y += e.speed * dt;
      }
      break;
    }
    default:
      e.y += e.speed * dt;
  }
  if (e.y > PLAY_BOTTOM + 60) e.offBottom = true;
}

export function makeShard(x, y, rng) {
  return {
    x, y,
    vy: 90 + rng.next() * 50,
    sway: rng.next() * Math.PI * 2,
    swayAmp: 18 + rng.next() * 26,
    rot: rng.next() * Math.PI * 2,
    rotV: (rng.next() - 0.5) * 2.4,
    size: 13 + rng.next() * 5,
    hue: rng.pick([PALETTE.gold, PALETTE.cyan, PALETTE.magenta]),
    eaten: false,
    missed: false,
    dead: false,
  };
}

export function updateShard(s, dt, player, magnetR) {
  s.y += s.vy * dt;
  s.sway += dt * 1.8;
  s.x += Math.sin(s.sway) * 22 * dt;
  s.rot += s.rotV * dt;
  if (magnetR > 0 && player) {
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < magnetR && d > 1) {
      s.x += (dx / d) * 320 * dt;
      s.y += (dy / d) * 320 * dt;
    }
  }
  if (s.y > PLAY_BOTTOM + 20) s.missed = true;
}

export function makeBullet(x, y, angle, damage) {
  return { x, y, vx: Math.sin(angle) * 720, vy: -Math.cos(angle) * 720, damage, dead: false };
}

export function updateBullet(b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y < PLAY_TOP - 20 || b.x < -20 || b.x > W + 20) b.dead = true;
}

export function makePowerup(kind, x, y) {
  return { kind, x, y, vy: 70, sway: 0, dead: false };
}

export function updatePowerup(p, dt) {
  p.y += p.vy * dt;
  p.sway += dt * 2;
  p.x += Math.sin(p.sway) * 14 * dt;
  if (p.y > PLAY_BOTTOM + 20) p.dead = true;
}
