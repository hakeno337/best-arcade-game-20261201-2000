// Upgrades: the between-wave choice (pick 1 of 3) and the dropped
// power-ups. One job: what the boat can become, and how a pick applies.
import { PALETTE, POWERUPS } from './config.js';

export const UPGRADE_POOL = [
  {
    id: 'hull', icon: '♥', name: '+1 Life', color: PALETTE.coral,
    desc: 'Patch the hull. Gain one life, up to five.',
    apply(p) { p.lives = Math.min(5, p.lives + 1); },
    ok(p) { return p.lives < 5; },
  },
  {
    id: 'twin', icon: '⋔', name: 'Twin Net', color: PALETTE.gold,
    desc: 'Fire a second shard-net stream beside the first.',
    apply(p) { p.streams = Math.min(3, p.streams + 1); },
    ok(p) { return p.streams < 3; },
  },
  {
    id: 'rapid', icon: '»', name: 'Rapid Pulse', color: PALETTE.cyan,
    desc: 'Pulse 18% faster. Stacks every time you take it.',
    apply(p) { p.fireInterval = Math.max(0.09, p.fireInterval * 0.82); },
    ok() { return true; },
  },
  {
    id: 'magnet', icon: '◎', name: 'Magnet Coil', color: PALETTE.magenta,
    desc: 'Shards drift toward the boat from 220 px away.',
    apply(p) { p.magnetR = Math.max(p.magnetR, 220); },
    ok(p) { return p.magnetR === 0; },
  },
  {
    id: 'aegis', icon: '⬡', name: 'Aegis Plating', color: PALETTE.violet,
    desc: 'Begin the next wave behind a shield that eats one hit.',
    apply(p) { p.shield = true; },
    ok(p) { return !p.shield; },
  },
  {
    id: 'bounty', icon: '✦', name: 'Shard Bounty', color: PALETTE.gold,
    desc: 'Every shard you catch pays +5 more. Stacks.',
    apply(p) { p.shardBonus += 5; },
    ok() { return true; },
  },
  {
    id: 'focus', icon: '◉', name: 'Long Focus', color: PALETTE.cyan,
    desc: 'Combo lasts 2 s longer before it fades.',
    apply(p) { p.comboWindow += 2; },
    ok() { return true; },
  },
  {
    id: 'repair', icon: '✚', name: 'Reef Mend', color: '#8dff6e',
    desc: 'Restore one life and clear the ink from the hull.',
    apply(p) { p.lives = Math.min(5, p.lives + 1); },
    ok(p) { return p.lives < 5; },
  },
];

// Draw three distinct, currently-applicable upgrades for the choice screen.
export function rollUpgrades(rng, player) {
  const usable = UPGRADE_POOL.filter((u) => u.ok(player));
  const picked = [];
  const pool = usable.slice();
  while (picked.length < 3 && pool.length > 0) {
    const i = Math.floor(rng.next() * pool.length);
    picked.push(pool.splice(i, 1)[0]);
  }
  // Fallbacks keep the screen at three cards even late in a run.
  while (picked.length < 3) picked.push(UPGRADE_POOL[2]);
  return picked;
}

// Apply a dropped power-up to the player; returns a label for the toast.
export function applyPowerup(kind, player, game) {
  if (kind === 'wideNet') {
    player.streams = Math.min(3, player.streams + 1);
    game.powerTimers.wideNet = 0; // permanent widening
    return 'WIDE NET — +1 stream';
  }
  if (kind === 'rapid') {
    game.powerTimers.rapid = POWERUPS.rapid.dur;
    return 'RAPID PULSE — 12 s';
  }
  if (kind === 'shield') {
    player.shield = true;
    return 'AEGIS SHIELD — eats one hit';
  }
  if (kind === 'magnet') {
    game.powerTimers.magnet = POWERUPS.magnet.dur;
    return 'SHARD MAGNET — 14 s';
  }
  return '';
}
