// Waves: the fourteen named waves, their spawn mix and the quota that
// must be cleared before the upgrade choice. One job: decide what the
// reef throws at the boat, and when a wave is done.
import { WAVES, W, PLAY_TOP } from './config.js';
import { makeEnemy, makeShard } from './entities.js';

export class WaveDirector {
  constructor(game) {
    this.game = game;
    this.waveIndex = 0; // 0-based
    this.spawned = 0;
    this.killed = 0;
    this.spawnTimer = 0;
    this.shardTimer = 0;
    this.clearTimer = 0;
    this.state = 'intro'; // intro -> active -> clearing -> done
    this.introT = 0;
  }

  get wave() { return WAVES[this.waveIndex]; }
  get waveNumber() { return this.waveIndex + 1; }
  get totalWaves() { return WAVES.length; }

  startWave(i) {
    this.waveIndex = i;
    this.spawned = 0;
    this.killed = 0;
    this.spawnTimer = 0.4;
    this.shardTimer = 0.2;
    this.clearTimer = 0;
    this.state = 'intro';
    this.introT = 0;
  }

  update(dt) {
    const g = this.game;
    if (this.state === 'intro') {
      this.introT += dt;
      if (this.introT > 1.6) this.state = 'active';
      return;
    }
    if (this.state !== 'active') return;
    const w = this.wave;
    this.spawnTimer -= dt;
    if (this.spawned < w.quota && this.spawnTimer <= 0) {
      this.spawnTimer = w.interval * g.rng.range(0.75, 1.25);
      const kind = g.rng.weighted(w.mix);
      const x = g.rng.range(50, W - 50);
      g.enemies.push(makeEnemy(kind, x, PLAY_TOP - 30, w.fall, g.rng, 0));
      this.spawned += 1;
    }
    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      this.shardTimer = w.shardRate * g.rng.range(0.7, 1.3);
      g.shards.push(makeShard(g.rng.range(50, W - 50), PLAY_TOP - 20, g.rng));
    }
    // Wave ends when the quota is spawned and nothing hostile is left.
    if (this.spawned >= w.quota && g.enemies.length === 0) {
      this.state = 'clearing';
      this.clearTimer = 0;
      g.onWaveCleared();
    }
  }

  onEnemyKilled() {
    this.killed += 1;
  }
}
