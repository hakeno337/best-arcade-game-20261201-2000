// STARSHARD REEF — tuning, palette, wave table.
// One job: every number the game balances on lives here, so tuning a wave
// never means hunting through the simulation.
export const W = 1280;
export const H = 720;
export const PLAY_TOP = 96; // playfield starts below the HUD band
export const PLAY_BOTTOM = 668;
export const FLOOR_Y = 648; // the boat's waterline

export const PALETTE = {
  deep: '#04141f',
  waterTop: '#0a2e3d',
  waterMid: '#0d3a4a',
  waterBot: '#06222e',
  reef: '#0e4a4d',
  cyan: '#35f2e8',
  cyanDim: '#1fa8a0',
  gold: '#ffd166',
  coral: '#ff7a59',
  magenta: '#ff5da2',
  violet: '#b78cff',
  ink: '#1b1030',
  foam: '#eafcff',
  sand: '#f2e3b3',
};

export const PLAYER = {
  x0: W / 2,
  y: FLOOR_Y,
  w: 74,
  h: 34,
  speed: 560,
  accel: 4200,
  friction: 9.5,
  fireInterval: 0.22,
  bulletSpeed: 720,
  bulletDamage: 1,
  radius: 26,
  lives: 3,
  maxLives: 5,
  invulnTime: 2.0,
};

export const SCORING = {
  shard: 10,
  shardShot: 5, // a shard destroyed by a bullet pays half
  glimmer: 50,
  darter: 80,
  inkMine: 120,
  eelWeaver: 150,
  maelstrom: 250,
  shardEater: 100,
  nearMiss: 25,
  waveClear: 200,
  comboStep: 0.5, // +0.5x per 5 combo, capped
  comboCap: 5,
  comboWindow: 4.0, // seconds before the combo decays
};

export const POWERUPS = {
  wideNet: { name: 'Wide Net', color: PALETTE.gold, dur: 0 },
  rapid: { name: 'Rapid Pulse', color: PALETTE.cyan, dur: 12 },
  shield: { name: 'Aegis Shield', color: PALETTE.violet, dur: 0 },
  magnet: { name: 'Shard Magnet', color: PALETTE.magenta, dur: 14 },
};

// Fourteen named waves. Each row: which enemies appear (weights), how many
// spawns the wave must clear, how fast they fall, and how often shards rain.
export const WAVES = [
  { name: 'First Light', quota: 10, interval: 1.15, fall: 95, mix: { glimmer: 1 }, shardRate: 1.6 },
  { name: 'Driftwood', quota: 14, interval: 1.0, fall: 105, mix: { glimmer: 0.75, darter: 0.25 }, shardRate: 1.5 },
  { name: 'Ink Bloom', quota: 18, interval: 0.95, fall: 112, mix: { glimmer: 0.55, darter: 0.25, inkMine: 0.2 }, shardRate: 1.5 },
  { name: 'Eel Run', quota: 22, interval: 0.9, fall: 120, mix: { glimmer: 0.4, darter: 0.3, eelWeaver: 0.3 }, shardRate: 1.4 },
  { name: 'Shard Rain', quota: 26, interval: 0.85, fall: 128, mix: { glimmer: 0.5, darter: 0.25, inkMine: 0.25 }, shardRate: 0.8 },
  { name: 'Crosscurrent', quota: 30, interval: 0.8, fall: 136, mix: { glimmer: 0.35, darter: 0.3, eelWeaver: 0.2, shardEater: 0.15 }, shardRate: 1.3 },
  { name: 'Maelstrom Rising', quota: 34, interval: 0.75, fall: 145, mix: { darter: 0.3, eelWeaver: 0.25, maelstrom: 0.15, inkMine: 0.3 }, shardRate: 1.2 },
  { name: 'The Long Dark', quota: 38, interval: 0.7, fall: 152, mix: { glimmer: 0.25, darter: 0.3, eelWeaver: 0.25, maelstrom: 0.2 }, shardRate: 1.2 },
  { name: 'Glass Tide', quota: 42, interval: 0.66, fall: 160, mix: { darter: 0.35, eelWeaver: 0.25, maelstrom: 0.2, shardEater: 0.2 }, shardRate: 1.1 },
  { name: 'Thorn Reef', quota: 46, interval: 0.62, fall: 168, mix: { inkMine: 0.35, eelWeaver: 0.3, maelstrom: 0.2, darter: 0.15 }, shardRate: 1.1 },
  { name: 'Storm Surge', quota: 50, interval: 0.58, fall: 176, mix: { darter: 0.3, eelWeaver: 0.3, maelstrom: 0.25, shardEater: 0.15 }, shardRate: 1.0 },
  { name: 'Inkfall', quota: 54, interval: 0.55, fall: 184, mix: { inkMine: 0.35, maelstrom: 0.3, eelWeaver: 0.2, darter: 0.15 }, shardRate: 1.0 },
  { name: 'The Deep Choir', quota: 58, interval: 0.52, fall: 192, mix: { eelWeaver: 0.35, maelstrom: 0.3, shardEater: 0.2, darter: 0.15 }, shardRate: 0.95 },
  { name: 'Heart of the Reef', quota: 64, interval: 0.48, fall: 200, mix: { maelstrom: 0.35, eelWeaver: 0.3, inkMine: 0.2, darter: 0.15 }, shardRate: 0.9 },
];

export const ENEMY_STATS = {
  glimmer: { hp: 1, r: 20, speed: 1.0, score: SCORING.glimmer, color: PALETTE.gold, label: 'Glimmer' },
  darter: { hp: 1, r: 16, speed: 1.9, score: SCORING.darter, color: PALETTE.coral, label: 'Darter' },
  inkMine: { hp: 2, r: 24, speed: 0.65, score: SCORING.inkMine, color: PALETTE.violet, label: 'Ink Mine' },
  eelWeaver: { hp: 2, r: 18, speed: 1.25, score: SCORING.eelWeaver, color: PALETTE.magenta, label: 'Eel-Weaver' },
  maelstrom: { hp: 3, r: 30, speed: 0.9, score: SCORING.maelstrom, color: PALETTE.cyan, label: 'Maelstrom' },
  shardEater: { hp: 1, r: 18, speed: 1.4, score: SCORING.shardEater, color: '#8dff6e', label: 'Shard-Eater' },
};
