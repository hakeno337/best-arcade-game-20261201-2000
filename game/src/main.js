// STARSHARD REEF — main loop, state machine and self-test.
// One job: wire every system together and own the game state.
import { H, PALETTE, PLAY_BOTTOM, PLAY_TOP, PLAYER, SCORING, W } from './config.js';
import { makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { makePlayer, makeBullet, makePowerup, updateBullet, updateEnemy, updatePowerup, updateShard } from './entities.js';
import { WaveDirector } from './waves.js';
import { applyPowerup, rollUpgrades } from './upgrades.js';
import { Particles } from './particles.js';
import { drawBackground, drawBullet, drawEnemy, drawPlayer, drawPowerup, drawShard } from './render.js';
import { drawGameOver, drawHud, drawPaused, drawTitle, drawUpgradeChoice } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export class Game {
  constructor() {
    this.rng = makeRng(1);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.particles = new Particles();
    this.waves = new WaveDirector(this);
    this.state = 'title'; // title | play | upgrade | over
    this.paused = false;
    this.shotMode = false;
    this.time = 0;
    this.score = 0;
    this.hiScore = 0;
    try { this.hiScore = Number(localStorage.getItem('starshard-hiscore') || 0) || 0; } catch { this.hiScore = 0; }
    this.combo = 0;
    this.comboTimer = 0;
    this.enemies = [];
    this.shards = [];
    this.bullets = [];
    this.powerups = [];
    this.powerTimers = { rapid: 0, magnet: 0, wideNet: 0 };
    this.player = makePlayer();
    this.trauma = 0;
    this.hitStop = 0;
    this.toastText = '';
    this.toastT = 0;
    this.toastGood = true;
    this.lastWaveBonus = 0;
    this.wavesCleared = 0;
    this.upgradeChoices = [];
    this.deathCause = '';
    this.deathTip = '';
    this.stats = { shardsCaught: 0, bestCombo: 0, kills: 0, nearMisses: 0 };
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTime = 0;
    this._shakeT = 0;
    this._lastKiller = 'a reef foe';
  }

  newGame(seed) {
    this.rng = makeRng(seed || Math.floor(Math.random() * 1e9));
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.enemies = [];
    this.shards = [];
    this.bullets = [];
    this.powerups = [];
    this.powerTimers = { rapid: 0, magnet: 0, wideNet: 0 };
    this.player = makePlayer();
    this.trauma = 0;
    this.hitStop = 0;
    this.toastText = '';
    this.toastT = 0;
    this.lastWaveBonus = 0;
    this.wavesCleared = 0;
    this.upgradeChoices = [];
    this.deathCause = '';
    this.deathTip = '';
    this.stats = { shardsCaught: 0, bestCombo: 0, kills: 0, nearMisses: 0 };
    this.waves.startWave(0);
    this.state = 'play';
    this.paused = false;
  }

  comboMult() {
    return Math.min(SCORING.comboCap, 1 + Math.floor(this.combo / 5) * SCORING.comboStep);
  }

  addScore(base, x, y, label) {
    const pts = Math.round(base * this.comboMult());
    this.score += pts;
    if (label || pts !== base) this.particles.scorePop(x, y, `+${pts}`, '#ffd166');
    return pts;
  }

  toast(text, good) {
    this.toastText = text;
    this.toastT = 2.2;
    this.toastGood = good !== false;
  }

  rollChoices() {
    return rollUpgrades(this.rng, this.player);
  }

  onWaveCleared() {
    const bonus = SCORING.waveClear + this.waves.waveNumber * 25;
    this.lastWaveBonus = bonus;
    this.score += bonus;
    this.wavesCleared = this.waves.waveNumber;
    this.sound.waveClear();
    this.particles.ring(this.player.x, this.player.y, PALETTE.gold);
    if (this.waves.waveNumber >= this.waves.totalWaves) {
      // The reef is beaten: loop back harder, waves keep their names.
      this.waves.startWave(0);
      this.toast(`REEF CLEARED — it starts again, faster`, true);
      this.state = 'play';
      return;
    }
    this.upgradeChoices = this.rollChoices();
    this.state = 'upgrade';
    this.toast(`Wave ${this.waves.waveNumber} cleared — +${bonus}`, true);
  }

  onShardEaten(eater) {
    this.combo = 0;
    this.comboTimer = 0;
    this.toast('A Shard-Eater stole a shard — combo lost!', false);
  }

  killPlayer(killerLabel) {
    const p = this.player;
    this._lastKiller = killerLabel;
    if (p.shield) {
      p.shield = false;
      p.invuln = 1.5;
      this.trauma = Math.min(1, this.trauma + 0.5);
      this.particles.ring(p.x, p.y, PALETTE.violet);
      this.sound.hurt();
      this.toast('Aegis Shield absorbed the hit!', true);
      return;
    }
    p.lives -= 1;
    p.invuln = PLAYER.invulnTime;
    this.combo = 0;
    this.comboTimer = 0;
    this.trauma = 1;
    this.hitStop = 0.12;
    this.particles.burst(p.x, p.y, PALETTE.coral, 26, 280);
    this.sound.hurt();
    if (p.lives <= 0) {
      this.gameOver(killerLabel);
    } else {
      this.toast(`${killerLabel} hit you — ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left`, false);
    }
  }

  gameOver(killerLabel) {
    this.state = 'over';
    this.sound.gameOver();
    const waveName = this.waves.wave.name;
    const w = this.waves.waveNumber;
    this.deathCause = `${killerLabel} got you on Wave ${w} — ${waveName}.`;
    const tips = {
      'Ink Mine': 'Next run: shoot mines from below the blast line, and take Aegis Plating when it is offered.',
      'Eel-Weaver': 'Next run: eels weave in a sine — sit in the gaps, not on their path.',
      'Maelstrom': 'Next run: maelstroms spin wide — keep moving and pick them off from the side.',
      'Darter': 'Next run: darters dive in bursts — watch the hang, dodge the dive.',
      'Glimmer': 'Next run: even a glimmer hurts — never let one drift onto the boat.',
      'Shard-Eater': 'Next run: shard-eaters steal your combo — shoot them first.',
    };
    this.deathTip = tips[killerLabel] || 'Next run: grab a Shield upgrade and keep the boat moving.';
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      try { localStorage.setItem('starshard-hiscore', String(this.hiScore)); } catch { /* offline-safe */ }
    }
  }

  // ---- per-frame update ----

  step(dt) {
    this.time += dt;
    if (this.toastT > 0) this.toastT -= dt;
    this.particles.update(dt);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.4);
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return; // frozen pose: the hit lands, then time resumes
    }
    if (this.state === 'play' && !this.paused) this.updatePlay(dt);
  }

  updatePlay(dt) {
    const p = this.player;
    const inp = this.input;
    // Steering: keyboard accel, or the mouse when it moved recently.
    const steer = 0;
    if (inp.left) p.vx -= PLAYER.accel * dt;
    if (inp.right) p.vx += PLAYER.accel * dt;
    if (!inp.left && !inp.right && inp.usingMouse) {
      const dx = inp.mouseX - p.x;
      p.vx += Math.max(-PLAYER.accel, Math.min(PLAYER.accel, dx * 14)) * dt;
    }
    p.vx -= p.vx * Math.min(1, PLAYER.friction * dt);
    p.vx = Math.max(-PLAYER.speed, Math.min(PLAYER.speed, p.vx));
    p.x += p.vx * dt;
    p.x = Math.max(40, Math.min(W - 40, p.x));
    p.tilt += (Math.max(-1, Math.min(1, p.vx / PLAYER.speed)) - p.tilt) * Math.min(1, dt * 10);
    p.bobPhase += dt;
    if (p.invuln > 0) p.invuln -= dt;
    // Firing.
    p.fireTimer -= dt;
    const interval = this.powerTimers.rapid > 0 ? p.fireInterval * 0.55 : p.fireInterval;
    if (inp.firing && p.fireTimer <= 0) {
      p.fireTimer = interval;
      const spread = p.streams === 1 ? [0] : p.streams === 2 ? [-0.09, 0.09] : [-0.16, 0, 0.16];
      for (const a of spread) {
        this.bullets.push(makeBullet(p.x + Math.sin(a) * 30, p.y - 26, a, PLAYER.bulletDamage));
      }
      this.sound.shoot();
      this.particles.bubbles(p.x, p.y - 20, 1);
    }
    // Power-up timers.
    if (this.powerTimers.rapid > 0) this.powerTimers.rapid -= dt;
    if (this.powerTimers.magnet > 0) this.powerTimers.magnet -= dt;
    // Combo decay.
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    this.waves.update(dt);
    // Bullets.
    for (const b of this.bullets) updateBullet(b, dt);
    this.bullets = this.bullets.filter((b) => !b.dead);
    // Enemies.
    for (const e of this.enemies) updateEnemy(e, dt, this);
    // Shards.
    const magnetR = this.powerTimers.magnet > 0 ? 220 : p.magnetR;
    for (const s of this.shards) updateShard(s, dt, p, magnetR);
    // Power-ups.
    for (const u of this.powerups) updatePowerup(u, dt);
    this.collide();
    // Sweep the dead.
    this.enemies = this.enemies.filter((e) => !e.dead && !e.offBottom);
    this.shards = this.shards.filter((s) => !s.dead && !s.missed && !s.eaten);
    this.powerups = this.powerups.filter((u) => !u.dead);
  }

  collide() {
    const p = this.player;
    // Bullets vs enemies and vs shards.
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 6) {
          b.dead = true;
          e.hp -= b.damage;
          e.flash = 0.12;
          this.particles.burst(b.x, b.y, e.color, 4, 120);
          if (e.hp <= 0) {
            e.dead = true;
            this.stats.kills += 1;
            this.waves.onEnemyKilled();
            this.combo += 1;
            this.comboTimer = p.comboWindow;
            this.stats.bestCombo = Math.max(this.stats.bestCombo, this.comboMult());
            this.addScore(e.score, e.x, e.y, true);
            this.particles.burst(e.x, e.y, e.color, 16, 220);
            this.particles.ring(e.x, e.y, e.color);
            this.sound.kill();
            this.trauma = Math.min(1, this.trauma + 0.22);
            if (this.rng.next() < 0.22) {
              const kind = this.rng.pick(['wideNet', 'rapid', 'shield', 'magnet']);
              this.powerups.push(makePowerup(kind, e.x, e.y));
            }
          }
          break;
        }
      }
      if (b.dead) continue;
      for (const s of this.shards) {
        if (s.dead) continue;
        if (Math.hypot(b.x - s.x, b.y - s.y) < s.size + 6) {
          b.dead = true;
          s.dead = true;
          this.addScore(SCORING.shardShot, s.x, s.y, true);
          this.particles.burst(s.x, s.y, s.hue, 6, 140);
          break;
        }
      }
    }
    // Player vs shards (catch) and vs power-ups.
    for (const s of this.shards) {
      if (s.dead) continue;
      if (Math.abs(s.x - p.x) < 46 && Math.abs(s.y - p.y) < 26) {
        s.dead = true;
        this.combo += 1;
        this.comboTimer = p.comboWindow;
        this.stats.bestCombo = Math.max(this.stats.bestCombo, this.comboMult());
        this.stats.shardsCaught += 1;
        this.addScore(SCORING.shard + p.shardBonus, s.x, s.y, true);
        this.particles.burst(s.x, s.y, s.hue, 8, 160);
        this.sound.catchShard();
      }
    }
    for (const u of this.powerups) {
      if (u.dead) continue;
      if (Math.hypot(u.x - p.x, u.y - p.y) < 46) {
        u.dead = true;
        const label = applyPowerup(u.kind, p, this);
        this.toast(label, true);
        this.particles.ring(p.x, p.y, PALETTE.gold);
        this.sound.powerup();
      }
    }
    // Player vs enemies.
    if (p.invuln <= 0) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + PLAYER.radius - 6) {
          e.dead = true;
          this.particles.burst(e.x, e.y, e.color, 14, 200);
          this.killPlayer(e.label);
          break;
        }
      }
    }
    // Near-miss: an enemy slips past the boat's line, close but untouched.
    for (const e of this.enemies) {
      if (e.dead || e.nearMissed || e.offBottom) continue;
      if (e.y > p.y + 14 && e.y < p.y + 60) {
        const dx = Math.abs(e.x - p.x);
        if (dx > e.r + PLAYER.radius && dx < 110) {
          e.nearMissed = true;
          this.stats.nearMisses += 1;
          this.addScore(SCORING.nearMiss, e.x, e.y, true);
          this.toast('NEAR MISS +25', true);
          this.sound.nearMiss();
        }
      }
    }
    // A shard that reaches the floor breaks the combo.
    for (const s of this.shards) {
      if (s.missed && !s.dead) {
        s.dead = true;
        if (this.combo > 0) {
          this.combo = 0;
          this.comboTimer = 0;
        }
      }
    }
  }

  // ---- input edges, per state ----

  handleEdges() {
    const inp = this.input;
    if (inp.wasPressed('Enter', ' ') || inp.mouseClicked) {
      this.sound.unlock();
      this.sound.startMusic();
      if (this.state === 'title') {
        this.newGame(1);
        this.sound.click();
      } else if (this.state === 'over') {
        this.newGame(1);
        this.sound.click();
      }
    }
    if (inp.wasPressed('r', 'R') && this.state === 'over') {
      this.newGame(1);
      this.sound.click();
    }
    if (inp.wasPressed('p', 'P') && this.state === 'play') this.paused = !this.paused;
    if (inp.wasPressed('m', 'M')) {
      this.sound.muted = !this.sound.muted;
      this.toast(this.sound.muted ? 'Sound off' : 'Sound on', true);
    }
    if (this.state === 'upgrade') {
      const pick = (i) => {
        const u = this.upgradeChoices[i];
        if (!u) return;
        u.apply(this.player);
        this.sound.powerup();
        this.toast(`${u.name} — wave ${this.waves.waveNumber + 1} ahead`, true);
        this.waves.startWave(this.waves.waveIndex + 1);
        this.state = 'play';
      };
      if (inp.wasPressed('1')) pick(0);
      if (inp.wasPressed('2')) pick(1);
      if (inp.wasPressed('3')) pick(2);
      if (inp.mouseClicked) {
        const cards = this.upgradeChoices;
        const cw = 300;
        const ch = 210;
        const gap = 36;
        const total = cards.length * cw + (cards.length - 1) * gap;
        const x0 = (W - total) / 2;
        cards.forEach((u, i) => {
          const x = x0 + i * (cw + gap);
          if (inp.mouseX >= x && inp.mouseX <= x + cw && inp.mouseY >= 240 && inp.mouseY <= 240 + ch) pick(i);
        });
      }
    }
  }

  // ---- render ----

  render() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (this.trauma > 0) {
      const s = this.trauma * this.trauma;
      this._shakeT += 0.016;
      const ox = 10 * s * Math.sin(this._shakeT * 47);
      const oy = 8 * s * Math.sin(this._shakeT * 39);
      ctx.translate(ox, oy);
    }
    drawBackground(ctx, this.rng, this.time);
    if (this.state !== 'title') {
      for (const s of this.shards) drawShard(ctx, s);
      for (const u of this.powerups) drawPowerup(ctx, u, this.time);
      for (const e of this.enemies) drawEnemy(ctx, e, this.time);
      for (const b of this.bullets) drawBullet(ctx, b);
      if (this.state !== 'over') drawPlayer(ctx, this.player, this.time);
      this.particles.draw(ctx);
    } else {
      // Title screen: a quiet reef behind the words.
      this.particles.draw(ctx);
    }
    ctx.restore();
    if (this.state === 'title') drawTitle(ctx, this);
    else drawHud(ctx, this);
    if (this.state === 'upgrade') drawUpgradeChoice(ctx, this);
    if (this.state === 'over') drawGameOver(ctx, this);
    if (this.paused && this.state === 'play') drawPaused(ctx);
  }

  frame(now) {
    const dt = Math.min(0.033, (now - this._last) / 1000 || 0.016);
    this._last = now;
    this._fpsFrames += 1;
    this._fpsTime += dt;
    if (this._fpsTime >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTime);
      this._fpsFrames = 0;
      this._fpsTime = 0;
    }
    if (!this.shotMode) {
      this.handleEdges();
      this.step(dt);
    }
    this.render();
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    this._last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
}

// ---- boot ----

const game = new Game();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  game.shotMode = true;
  stageShot(shotName, game);
  // One frozen frame: the staged state is the screenshot.
  game.render();
} else if (params.get('selftest') === '1') {
  runSelfTest(game);
} else {
  game.start();
}

// ---- headless self-test: drives the real update loop ----

function runSelfTest(g) {
  const results = [];
  const check = (name, ok) => {
    results.push([name, !!ok]);
    console.log(`SELFTEST ${ok ? 'PASS' : 'FAIL'} ${name}`);
  };
  const stepN = (n) => { for (let i = 0; i < n; i += 1) g.step(1 / 60); };

  g.newGame(7);
  const x0 = g.player.x;
  g.input.keys.add('ArrowRight');
  stepN(30);
  g.input.keys.delete('ArrowRight');
  check('move right', g.player.x > x0 + 40);

  g.input.keys.add(' ');
  stepN(20);
  g.input.keys.delete(' ');
  check('shoot fires bullets', g.bullets.length > 0);

  const score0 = g.score;
  const shard = { x: g.player.x, y: g.player.y - 30, vy: 90, sway: 0, swayAmp: 0, rot: 0, rotV: 0, size: 14, hue: '#ffd166', eaten: false, missed: false, dead: false };
  g.shards.push(shard);
  stepN(10);
  check('catch shard scores', g.score > score0 && g.stats.shardsCaught === 1);

  const combo0 = g.combo;
  const shard2 = { x: g.player.x, y: g.player.y - 30, vy: 90, sway: 0, swayAmp: 0, rot: 0, rotV: 0, size: 14, hue: '#35f2e8', eaten: false, missed: false, dead: false };
  g.shards.push(shard2);
  stepN(10);
  check('combo grows on catch', g.combo === combo0 + 1);

  g.newGame(7);
  stepN(60 * 4);
  check('enemies spawn', g.enemies.length > 0 || g.waves.spawned > 0);

  const lives0 = g.player.lives;
  g.player.invuln = 0;
  const foe = { kind: 'glimmer', x: g.player.x, y: g.player.y, r: 20, hp: 1, maxHp: 1, speed: 0, baseX: g.player.x, t: 0, seed: 0, score: 50, color: '#ffd166', label: 'Glimmer', flash: 0, nearMissed: false, dead: false };
  g.enemies.push(foe);
  stepN(5);
  check('hit loses a life', g.player.lives === lives0 - 1);

  // Wave clear -> upgrade choice with three cards.
  g.waves.spawned = g.waves.wave.quota;
  g.enemies.length = 0;
  g.waves.state = 'active';
  stepN(5);
  check('wave clear opens upgrade choice', g.state === 'upgrade' && g.upgradeChoices.length === 3);

  // Pick the first upgrade, next wave starts.
  const waveBefore = g.waves.waveNumber;
  g.upgradeChoices[0].apply(g.player);
  g.waves.startWave(g.waves.waveIndex + 1);
  g.state = 'play';
  check('upgrade applies, next wave starts', g.waves.waveNumber === waveBefore + 1);

  // Power-up: a shield drop caught by the boat.
  g.player.shield = false;
  const pw = { kind: 'shield', x: g.player.x, y: g.player.y, vy: 70, sway: 0, dead: false };
  g.powerups.push(pw);
  stepN(5);
  check('power-up shield applies', g.player.shield === true);

  // Near miss: an enemy slips past close to the boat.
  const scoreBefore = g.score;
  const nm = g.enemies.length;
  const near = { kind: 'darter', x: g.player.x + 70, y: g.player.y - 40, r: 16, hp: 1, maxHp: 1, speed: 120, baseX: g.player.x + 70, t: 0, seed: 0, score: 80, color: '#ff7a59', label: 'Darter', flash: 0, nearMissed: false, dead: false };
  g.enemies.push(near);
  stepN(60);
  check('near miss pays a bonus', g.score > scoreBefore && g.stats.nearMisses >= 1);

  // Game over + diagnosis, then instant restart.
  g.player.lives = 1;
  g.player.invuln = 0;
  g.player.shield = false;
  const killer = { kind: 'inkMine', x: g.player.x, y: g.player.y, r: 24, hp: 2, maxHp: 2, speed: 0, baseX: g.player.x, t: 0, seed: 0, score: 120, color: '#b78cff', label: 'Ink Mine', flash: 0, nearMissed: false, dead: false };
  g.enemies.push(killer);
  stepN(5);
  check('game over with diagnosis', g.state === 'over' && g.deathCause.length > 10 && g.deathTip.length > 10);
  g.newGame(7);
  check('restart is instant', g.state === 'play' && g.player.lives === 3 && g.score === 0);

  const passed = results.filter((r) => r[1]).length;
  const total = results.length;
  const line = `SELFTEST ${passed}/${total} ${passed === total ? 'ALL-PASS' : 'FAIL'}`;
  console.log(line);
  document.title = line;
  if (statusEl) statusEl.textContent = line + ' — ' + results.map((r) => `${r[1] ? 'PASS' : 'FAIL'}:${r[0]}`).join(' | ');
  g.render();
}
