// Pooled particles: sparks, bubbles, rings and floating score pops.
// One job: juice without allocation — a fixed pool, reused, never freed
// mid-frame, so the hot path stays allocation-free.
const POOL_SIZE = 320;

export class Particles {
  constructor() {
    this.pool = [];
    for (let i = 0; i < POOL_SIZE; i += 1) {
      this.pool.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff', kind: 'dot', text: '', grav: 0, drag: 0 });
    }
    this.cursor = 0;
  }

  _spawn(kind, x, y, vx, vy, life, size, color, text) {
    for (let n = 0; n < POOL_SIZE; n += 1) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;
      if (!p.alive) {
        p.alive = true; p.kind = kind; p.x = x; p.y = y;
        p.vx = vx; p.vy = vy; p.life = life; p.max = life;
        p.size = size; p.color = color; p.text = text || '';
        p.grav = 0; p.drag = 0;
        return p;
      }
    }
    return null;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this._spawn('dot', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.4 + Math.random() * 0.4, 2 + Math.random() * 3, color, '');
    }
  }

  ring(x, y, color) {
    const p = this._spawn('ring', x, y, 0, 0, 0.45, 6, color, '');
    if (p) p.grav = 0;
  }

  bubbles(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const p = this._spawn('bubble', x + (Math.random() - 0.5) * 30, y + Math.random() * 10,
        (Math.random() - 0.5) * 20, -30 - Math.random() * 40, 1 + Math.random(), 2 + Math.random() * 3, '#9fe8ff', '');
      if (p) p.grav = -30;
    }
  }

  scorePop(x, y, text, color) {
    this._spawn('text', x, y, 0, -46, 0.9, 18, color || '#ffd166', text);
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.vy += p.grav * dt;
      p.vx *= 1 - p.drag * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'dot') {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        const prog = 1 - a;
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + prog * 46, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'bubble') {
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}
