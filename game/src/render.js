// Rendering: the reef backdrop (pre-rendered once to an offscreen canvas),
// the boat, enemies, shards, bullets and power-ups. One job: draw the
// world; the simulation never draws, the HUD never draws the world.
import { H, PALETTE, PLAY_BOTTOM, PLAY_TOP, W } from './config.js';

let bgCanvas = null;

function buildBackground(rng) {
  const bg = document.createElement('canvas');
  bg.width = W;
  bg.height = H;
  const c = bg.getContext('2d');
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, PALETTE.waterTop);
  grad.addColorStop(0.55, PALETTE.waterMid);
  grad.addColorStop(1, PALETTE.waterBot);
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  // God rays: soft vertical shafts from the surface.
  for (let i = 0; i < 7; i += 1) {
    const x = rng.range(40, W - 40);
    const wRay = rng.range(46, 130);
    const g2 = c.createLinearGradient(x, 0, x + wRay, 0);
    g2.addColorStop(0, 'rgba(53,242,232,0)');
    g2.addColorStop(0.5, 'rgba(53,242,232,0.07)');
    g2.addColorStop(1, 'rgba(53,242,232,0)');
    c.fillStyle = g2;
    c.save();
    c.translate(x, 0);
    c.rotate(0.08);
    c.fillRect(0, 0, wRay, H * 0.8);
    c.restore();
  }
  // Distant coral silhouettes.
  c.fillStyle = 'rgba(14,74,77,0.55)';
  for (let i = 0; i < 9; i += 1) {
    const x = rng.range(0, W);
    const hgt = rng.range(50, 150);
    c.beginPath();
    c.moveTo(x - 46, H);
    c.quadraticCurveTo(x - 30, H - hgt, x, H - hgt * 1.15);
    c.quadraticCurveTo(x + 30, H - hgt, x + 46, H);
    c.closePath();
    c.fill();
  }
  // Sandy floor with soft bumps.
  const sand = c.createLinearGradient(0, PLAY_BOTTOM - 6, 0, H);
  sand.addColorStop(0, '#3a5a4a');
  sand.addColorStop(1, '#223d33');
  c.fillStyle = sand;
  c.beginPath();
  c.moveTo(0, PLAY_BOTTOM + 8);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, PLAY_BOTTOM + 6 + Math.sin(x * 0.01) * 5);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();
  // Specks of plankton drifting in the water column.
  for (let i = 0; i < 130; i += 1) {
    c.globalAlpha = rng.range(0.08, 0.35);
    c.fillStyle = rng.pick(['#9fe8ff', '#ffd166', '#ff9ecf']);
    c.beginPath();
    c.arc(rng.range(0, W), rng.range(PLAY_TOP, PLAY_BOTTOM), rng.range(1, 2.6), 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  return bg;
}

export function drawBackground(ctx, rng, time) {
  if (!bgCanvas) bgCanvas = buildBackground(rng);
  ctx.drawImage(bgCanvas, 0, 0);
  // A slow shimmer band that slides across the water — soft edges both
  // sides, so it reads as a light shaft and never as a hard column.
  const shimmer = ctx.createLinearGradient(0, 0, W, 0);
  const px = ((time * 24) % (W + 400)) - 200;
  shimmer.addColorStop(0, 'rgba(53,242,232,0)');
  shimmer.addColorStop(Math.max(0, (px - 160) / W), 'rgba(53,242,232,0)');
  shimmer.addColorStop(Math.max(0, Math.min(1, px / W)), 'rgba(53,242,232,0.05)');
  shimmer.addColorStop(Math.min(1, (px + 160) / W), 'rgba(53,242,232,0)');
  shimmer.addColorStop(1, 'rgba(53,242,232,0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(0, PLAY_TOP, W, PLAY_BOTTOM - PLAY_TOP);
}

// ---- sprites, all drawn, never loaded ----

function starPath(ctx, x, y, r, points, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.shadowColor = s.hue;
  ctx.shadowBlur = 14;
  ctx.fillStyle = s.hue;
  starPath(ctx, 0, 0, s.size, 5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  starPath(ctx, 0, 0, s.size * 0.38, 5, 0);
  ctx.fill();
  ctx.restore();
}

export function drawPlayer(ctx, p, time) {
  const bob = Math.sin(time * 2.2 + p.bobPhase) * 2.5;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(p.tilt * 0.16);
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  // Wake glow under the hull.
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 22;
  // Hull: a little prism boat.
  ctx.fillStyle = '#0f6f74';
  ctx.beginPath();
  ctx.moveTo(-34, 2);
  ctx.quadraticCurveTo(0, 22, 34, 2);
  ctx.lineTo(24, 12);
  ctx.quadraticCurveTo(0, 26, -24, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2fd8cf';
  ctx.beginPath();
  ctx.moveTo(-34, 2);
  ctx.quadraticCurveTo(0, 16, 34, 2);
  ctx.lineTo(30, 6);
  ctx.lineTo(-30, 6);
  ctx.closePath();
  ctx.fill();
  // Prism sail: the catching net's mast.
  ctx.fillStyle = 'rgba(234,252,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(13, 0);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, -30, 4, 0, Math.PI * 2);
  ctx.fill();
  // The net rim the shards fall into.
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-36, -2);
  ctx.lineTo(-36, -10);
  ctx.moveTo(36, -2);
  ctx.lineTo(36, -10);
  ctx.stroke();
  if (p.shield) {
    ctx.strokeStyle = 'rgba(183,140,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = e.flash > 0 ? 26 : 14;
  if (e.flash > 0) ctx.globalAlpha = 0.9;
  switch (e.kind) {
    case 'glimmer': {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(-6, -6, 4, 0, Math.PI * 2);
      ctx.arc(6, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2a00';
      ctx.beginPath();
      ctx.arc(-6, -6, 2, 0, Math.PI * 2);
      ctx.arc(6, -6, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'darter': {
      ctx.rotate(Math.sin(e.t * 3 + e.seed) * 0.25);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.r - 8);
      ctx.lineTo(e.r, e.r * 0.6);
      ctx.lineTo(-e.r, e.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'inkMine': {
      const pulse = 1 + Math.sin(time * 5 + e.seed) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#241640';
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * e.r * 0.8, Math.sin(a) * e.r * 0.8);
        ctx.lineTo(Math.cos(a) * (e.r + 8), Math.sin(a) * (e.r + 8));
        ctx.stroke();
      }
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      break;
    }
    case 'eelWeaver': {
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 10; i += 1) {
        const yy = -e.r + (i / 10) * e.r * 2;
        const xx = Math.sin(e.t * 4 + i * 0.7) * 12;
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(Math.sin(e.t * 4) * 12, -e.r, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'maelstrom': {
      ctx.rotate(e.t * 1.6);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 5;
      for (let arm = 0; arm < 3; arm += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 12; i += 1) {
          const a = (arm / 3) * Math.PI * 2 + (i / 12) * 1.9;
          const rr = 4 + (i / 12) * e.r;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shardEater': {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(-e.r, 0);
      ctx.quadraticCurveTo(0, -e.r * 1.4, e.r, 0);
      ctx.quadraticCurveTo(0, e.r * 1.4, -e.r, 0);
      ctx.fill();
      ctx.fillStyle = '#12300a';
      ctx.beginPath();
      ctx.arc(6, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(7, -4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
  // HP pips for the tough ones.
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < e.maxHp; i += 1) {
      ctx.beginPath();
      ctx.arc(e.x - (e.maxHp - 1) * 6 + i * 12, e.y - e.r - 12, 3, 0, Math.PI * 2);
      ctx.fillStyle = i < e.hp ? '#ff5da2' : 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
  }
}

export function drawBullet(ctx, b) {
  ctx.save();
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#c8fffa';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y, 3.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPowerup(ctx, p, time) {
  const def = { wideNet: PALETTE.gold, rapid: PALETTE.cyan, shield: PALETTE.violet, magnet: PALETTE.magenta }[p.kind];
  const bob = Math.sin(time * 3 + p.sway) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.shadowColor = def;
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(4,20,31,0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = def;
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText({ wideNet: 'W', rapid: '»', shield: '⬡', magnet: '◎' }[p.kind], 0, 1);
  ctx.restore();
}
