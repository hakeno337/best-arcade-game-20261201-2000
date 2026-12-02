// HUD and screens: score band, lives, wave, combo, title, upgrade choice
// and the game-over screen with its death diagnosis. One job: everything
// the player reads, nothing the player shoots.
import { H, PALETTE, W } from './config.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px ${FONT}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke || 'rgba(53,242,232,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

export function drawHud(ctx, game) {
  const g = game;
  // Top band.
  ctx.fillStyle = 'rgba(3,16,24,0.72)';
  ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(0, 84, W, 2);
  // Wave, top-left.
  text(ctx, `WAVE ${g.waves.waveNumber}`, 28, 36, 26, PALETTE.cyan, 'left');
  text(ctx, g.waves.wave.name.toUpperCase(), 28, 64, 15, PALETTE.foam, 'left');
  // Lives as hearts, top-left corner under the wave label.
  for (let i = 0; i < g.player.lives; i += 1) {
    drawHeart(ctx, 40 + i * 30, 74 - 0, 9);
  }
  // Score, top-centre, biggest thing on the screen.
  text(ctx, 'SCORE', W / 2, 28, 15, PALETTE.foam, 'center');
  text(ctx, String(g.score).padStart(6, '0'), W / 2, 62, 34, PALETTE.gold, 'center');
  // Hi-score + combo, top-right.
  text(ctx, `HI ${String(g.hiScore).padStart(6, '0')}`, W - 28, 32, 16, PALETTE.foam, 'right');
  const mult = g.comboMult();
  const comboW = 150;
  const cx = W - 28 - comboW;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(cx, 44, comboW, 14, 7);
  ctx.fill();
  if (g.combo > 0) {
    const frac = Math.min(1, g.comboTimer / g.player.comboWindow);
    ctx.fillStyle = g.combo >= 10 ? PALETTE.magenta : PALETTE.cyan;
    ctx.beginPath();
    ctx.roundRect(cx, 44, comboW * frac, 14, 7);
    ctx.fill();
  }
  text(ctx, `COMBO x${mult.toFixed(1)}  (${g.combo})`, W - 28, 74, 14, g.combo > 0 ? PALETTE.cyan : 'rgba(234,252,255,0.55)', 'right');
  // Active power-up timers, under the top band.
  let py = 104;
  if (g.powerTimers.rapid > 0) {
    text(ctx, `RAPID PULSE ${Math.ceil(g.powerTimers.rapid)}s`, W - 28, py, 14, PALETTE.cyan, 'right');
    py += 20;
  }
  if (g.powerTimers.magnet > 0) {
    text(ctx, `MAGNET ${Math.ceil(g.powerTimers.magnet)}s`, W - 28, py, 14, PALETTE.magenta, 'right');
    py += 20;
  }
  if (g.player.shield) {
    text(ctx, 'AEGIS SHIELD READY', W - 28, py, 14, PALETTE.violet, 'right');
  }
  // Toast line, centre, just under the band.
  if (g.toastText && g.toastT > 0) {
    ctx.globalAlpha = Math.min(1, g.toastT * 2);
    text(ctx, g.toastText, W / 2, 116, 20, g.toastGood ? PALETTE.gold : PALETTE.foam, 'center');
    ctx.globalAlpha = 1;
  }
  // Wave intro banner.
  if (g.waves.state === 'intro') {
    const a = Math.min(1, g.waves.introT * 2);
    ctx.globalAlpha = a;
    text(ctx, `WAVE ${g.waves.waveNumber}`, W / 2, 300, 44, PALETTE.cyan, 'center');
    text(ctx, g.waves.wave.name.toUpperCase(), W / 2, 344, 26, PALETTE.gold, 'center');
    ctx.globalAlpha = 1;
  }
  // Bottom hints (hidden in shot mode so the frame stays clean).
  if (!g.shotMode) {
    text(ctx, '← → / A D move · SPACE or CLICK fire · mouse steers · P pause · M mute', W / 2, H - 12, 14, 'rgba(234,252,255,0.6)', 'center');
    if (g.fps > 0) text(ctx, `${g.fps} fps`, W - 14, H - 12, 13, 'rgba(234,252,255,0.45)', 'right');
  }
}

function drawHeart(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.coral;
  ctx.shadowColor = PALETTE.coral;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.3, 0, -s * 0.7, -s, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.7, -s, s * 1.3, 0, 0, s * 0.9);
  ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, game) {
  const t = game.time;
  ctx.fillStyle = 'rgba(3,14,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  // Big title, breathing glow.
  const glow = 0.75 + Math.sin(t * 2) * 0.25;
  ctx.save();
  ctx.globalAlpha = glow;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 34;
  text(ctx, 'STARSHARD', W / 2, 210, 84, PALETTE.cyan, 'center');
  ctx.restore();
  text(ctx, 'R E E F', W / 2, 280, 54, PALETTE.gold, 'center');
  text(ctx, 'Catch the falling shards. Blast the reef\'s teeth. Don\'t let the ink touch you.', W / 2, 330, 19, PALETTE.foam, 'center');
  // How to play, three short lines.
  panel(ctx, W / 2 - 330, 372, 660, 118, 'rgba(4,20,31,0.85)');
  text(ctx, '← →  or  MOUSE — steer the prism boat', W / 2, 404, 19, PALETTE.foam, 'center');
  text(ctx, 'SPACE  or  CLICK — fire the shard-net pulse', W / 2, 434, 19, PALETTE.foam, 'center');
  text(ctx, 'Catch shards for score — chain them for a combo. Ink mines and eels cost a life.', W / 2, 464, 19, PALETTE.foam, 'center');
  const blink = Math.floor(t * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO SAIL', W / 2, 548, 24, PALETTE.gold, 'center');
  text(ctx, '14 named waves · 6 reef foes · upgrades between waves · hi-score saved', W / 2, 596, 15, 'rgba(234,252,255,0.65)', 'center');
  if (game.hiScore > 0) text(ctx, `BEST RUN: ${game.hiScore}`, W / 2, 626, 16, PALETTE.cyan, 'center');
}

export function drawUpgradeChoice(ctx, game) {
  ctx.fillStyle = 'rgba(3,14,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'WAVE CLEARED', W / 2, 150, 30, PALETTE.gold, 'center');
  text(ctx, `+${game.lastWaveBonus} wave bonus · choose one upgrade`, W / 2, 186, 19, PALETTE.foam, 'center');
  const cards = game.upgradeChoices;
  const cw = 300;
  const ch = 210;
  const gap = 36;
  const total = cards.length * cw + (cards.length - 1) * gap;
  const x0 = (W - total) / 2;
  cards.forEach((u, i) => {
    const x = x0 + i * (cw + gap);
    const y = 240;
    const hover = game.input.mouseX >= x && game.input.mouseX <= x + cw && game.input.mouseY >= y && game.input.mouseY <= y + ch;
    panel(ctx, x, y, cw, ch, hover ? 'rgba(20,60,70,0.95)' : 'rgba(4,20,31,0.92)', hover ? u.color : 'rgba(53,242,232,0.4)');
    text(ctx, u.icon, x + cw / 2, y + 62, 44, u.color, 'center');
    text(ctx, u.name.toUpperCase(), x + cw / 2, y + 106, 21, PALETTE.foam, 'center');
    wrapText(ctx, u.desc, x + 18, y + 136, cw - 36, 17, 'rgba(234,252,255,0.85)');
    text(ctx, `press ${i + 1}  or  click`, x + cw / 2, y + ch - 16, 14, 'rgba(234,252,255,0.55)', 'center');
  });
  text(ctx, 'The reef gets meaner every wave — spend the calm wisely.', W / 2, 500, 16, 'rgba(234,252,255,0.6)', 'center');
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = `16px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += size + 4;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(8,6,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE REEF CLAIMS YOU', W / 2, 150, 52, PALETTE.coral, 'center');
  text(ctx, 'GAME OVER', W / 2, 196, 24, PALETTE.foam, 'center');
  // Final score, huge.
  text(ctx, 'FINAL SCORE', W / 2, 258, 17, PALETTE.foam, 'center');
  text(ctx, String(game.score).padStart(6, '0'), W / 2, 316, 56, PALETTE.gold, 'center');
  const best = game.score >= game.hiScore && game.score > 0;
  text(ctx, best ? '★ NEW HI-SCORE ★' : `HI-SCORE ${game.hiScore}`, W / 2, 350, 18, best ? PALETTE.magenta : PALETTE.cyan, 'center');
  // The diagnosis: why you died, and what to do next run.
  panel(ctx, W / 2 - 380, 382, 760, 132, 'rgba(4,20,31,0.92)', 'rgba(255,93,162,0.6)');
  text(ctx, 'WHY YOU SANK', W / 2, 414, 16, PALETTE.magenta, 'center');
  wrapText(ctx, game.deathCause, W / 2 - 356, 442, 712, 18, PALETTE.foam);
  wrapText(ctx, game.deathTip, W / 2 - 356, 478, 712, 18, PALETTE.gold);
  text(ctx, `Waves cleared: ${game.wavesCleared} · Shards caught: ${game.stats.shardsCaught} · Best combo: x${game.stats.bestCombo.toFixed(1)}`, W / 2, 552, 16, 'rgba(234,252,255,0.75)', 'center');
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO SAIL AGAIN', W / 2, 606, 22, PALETTE.gold, 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3,14,22,0.6)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, 340, 48, PALETTE.cyan, 'center');
  text(ctx, 'press P to resume', W / 2, 384, 18, PALETTE.foam, 'center');
}
