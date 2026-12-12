// canvas-renderer.js — draws the fight: a moonlit drowned coast, the lighthouse
// beam sweeping the fog, the keeper facing salt-born enemies whose INTENT bubbles
// hang overhead, the TIDE GAUGE with its three-turn forecast, and the hand of
// cards fanned along the bottom with ENERGY orbs and deck/discard piles.

import { drawCardFace, drawEnemyCreature, drawKeeper, roundRectPath, shade } from './card-and-enemy-art.js';
import { ENEMY_BY_ID, describeIntent, intentDanger } from './enemy-catalog.js';
import { TIDE_NAMES, TIDE_ARROWS, tideForecastNext } from './tide-system.js';
import { currentTideLevel, canPlayCard } from './combat-engine.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relic-catalog.js';
import { drawParticles } from './particle-effects.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CARD_W = 156;
export const CARD_H = 218;

export function enemyPositions(count, bossFight) {
  if (bossFight) return [{ x: 905, y: 326, scale: 0.88 }];
  if (count <= 1) return [{ x: 930, y: 302, scale: 1.28 }];
  if (count === 2) return [{ x: 832, y: 310, scale: 1.12 }, { x: 1088, y: 298, scale: 1.12 }];
  return [
    { x: 730, y: 332, scale: 0.95 }, { x: 932, y: 306, scale: 1.0 }, { x: 1130, y: 332, scale: 0.95 },
  ];
}

export function handCardRect(index, count, hoverIndex) {
  const spacing = count > 6 ? 112 : 147;
  const totalW = spacing * (count - 1) + CARD_W;
  const startX = (VIEW_W - totalW) / 2 + 18;
  const hovered = index === hoverIndex;
  return {
    x: startX + index * spacing,
    y: hovered ? 450 : 492 + Math.abs(index - (count - 1) / 2) * 7,
    w: hovered ? 176 : CARD_W,
    h: hovered ? 260 : CARD_H,
    angle: hovered ? 0 : (index - (count - 1) / 2) * 0.032,
  };
}

export function drawNightCoastBackground(ctx, t, tideLevel = 1) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#070d24');
  sky.addColorStop(0.45, '#12264a');
  sky.addColorStop(0.72, '#17456b');
  sky.addColorStop(1, '#0a2e44');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // stars
  for (let i = 0; i < 130; i++) {
    const sx = (i * 173.3) % VIEW_W;
    const sy = (i * 97.7) % 380;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
    ctx.globalAlpha = twinkle * 0.85;
    ctx.fillStyle = '#eaf2ff';
    ctx.fillRect(sx, sy, i % 7 === 0 ? 2.6 : 1.6, i % 7 === 0 ? 2.6 : 1.6);
  }
  ctx.globalAlpha = 1;
  // moon + halo
  const moonGlow = ctx.createRadialGradient(1148, 96, 8, 1148, 96, 120);
  moonGlow.addColorStop(0, 'rgba(255,246,214,0.5)');
  moonGlow.addColorStop(1, 'rgba(255,246,214,0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath(); ctx.arc(1148, 96, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7ecc8';
  ctx.beginPath(); ctx.arc(1148, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,150,0.55)';
  ctx.beginPath(); ctx.arc(1136, 86, 7, 0, Math.PI * 2); ctx.arc(1158, 106, 5, 0, Math.PI * 2); ctx.fill();
  // distant drowned rooftops + masts
  ctx.fillStyle = 'rgba(10,22,44,0.85)';
  for (let i = 0; i < 9; i++) {
    const bx = 300 + i * 118;
    const bh = 40 + ((i * 53) % 70);
    ctx.fillRect(bx, 448 - bh, 74, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 6, 448 - bh); ctx.lineTo(bx + 37, 448 - bh - 26); ctx.lineTo(bx + 80, 448 - bh);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,22,44,0.9)'; ctx.lineWidth = 4;
  for (const mx of [430, 700, 1010]) {
    ctx.beginPath(); ctx.moveTo(mx, 448); ctx.lineTo(mx + 14, 330); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx + 2, 392); ctx.lineTo(mx + 44, 404); ctx.stroke();
  }
  // lighthouse on the left rocks, beam sweeping
  drawLighthouse(ctx, 108, 452, t);
  // sea
  const seaTop = 448 - tideLevel * 7;
  const sea = ctx.createLinearGradient(0, seaTop, 0, VIEW_H);
  sea.addColorStop(0, '#14506e');
  sea.addColorStop(1, '#07263c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, seaTop, VIEW_W, VIEW_H - seaTop);
  ctx.strokeStyle = 'rgba(160,225,255,0.4)';
  for (let row = 0; row < 7; row++) {
    ctx.lineWidth = row === 0 ? 3 : 2;
    ctx.beginPath();
    for (let px = 0; px <= VIEW_W; px += 16) {
      const py = seaTop + 6 + row * 34 + Math.sin(px / 90 + t * 1.6 + row * 1.8) * 4;
      if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // moonlight path on the water
  const path = ctx.createLinearGradient(1080, seaTop, 1220, VIEW_H);
  path.addColorStop(0, 'rgba(255,240,190,0.20)');
  path.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = path;
  ctx.beginPath();
  ctx.moveTo(1118, seaTop); ctx.lineTo(1180, seaTop); ctx.lineTo(1250, VIEW_H); ctx.lineTo(1030, VIEW_H);
  ctx.closePath(); ctx.fill();
  // rocky duelling platform
  ctx.fillStyle = '#1c2739';
  ctx.beginPath();
  ctx.moveTo(60, 486);
  ctx.quadraticCurveTo(220, 428, 470, 436);
  ctx.quadraticCurveTo(880, 424, 1230, 448);
  ctx.quadraticCurveTo(1252, 486, 1180, 500);
  ctx.quadraticCurveTo(640, 522, 120, 504);
  ctx.quadraticCurveTo(52, 500, 60, 486);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,220,0.35)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 26; i++) {
    const rx = 110 + ((i * 211) % 1060);
    const ry = 452 + ((i * 37) % 44);
    ctx.beginPath(); ctx.ellipse(rx, ry, 16 + (i % 4) * 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // drifting fog bands
  for (let band = 0; band < 3; band++) {
    const fy = 300 + band * 74 + Math.sin(t * 0.3 + band * 2) * 8;
    const fog = ctx.createLinearGradient(0, fy - 26, 0, fy + 26);
    fog.addColorStop(0, 'rgba(190,215,240,0)');
    fog.addColorStop(0.5, 'rgba(190,215,240,0.10)');
    fog.addColorStop(1, 'rgba(190,215,240,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, fy - 26, VIEW_W, 52);
  }
}

function drawLighthouse(ctx, x, baseY, t) {
  // sweeping beam first, behind the tower
  const beamAngle = Math.sin(t * 0.45) * 0.5 - 0.12;
  ctx.save();
  ctx.translate(x, baseY - 252);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 760, 0);
  beam.addColorStop(0, 'rgba(255,230,160,0.42)');
  beam.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(760, -86); ctx.lineTo(760, 96);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // rock
  ctx.fillStyle = '#16222f';
  ctx.beginPath();
  ctx.moveTo(x - 74, baseY + 26); ctx.lineTo(x - 34, baseY - 26); ctx.lineTo(x + 40, baseY - 20); ctx.lineTo(x + 78, baseY + 26);
  ctx.closePath(); ctx.fill();
  // striped tower
  for (let band = 0; band < 6; band++) {
    const y0 = baseY - 20 - band * 38;
    const w0 = 30 - band * 1.7;
    ctx.fillStyle = band % 2 ? '#c0392b' : '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0);
    ctx.lineTo(x + w0 - 1.7, y0 - 38); ctx.lineTo(x - w0 + 1.7, y0 - 38);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(6,12,20,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // lamp room
  const lampY = baseY - 252;
  const glow = ctx.createRadialGradient(x, lampY, 2, x, lampY, 66);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, lampY, 66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22314a';
  ctx.fillRect(x - 20, lampY - 16, 40, 30);
  ctx.fillStyle = '#ffe9a3';
  ctx.fillRect(x - 13, lampY - 11, 26, 20);
  ctx.fillStyle = '#141f33';
  ctx.beginPath();
  ctx.moveTo(x - 26, lampY - 16); ctx.lineTo(x, lampY - 40); ctx.lineTo(x + 26, lampY - 16);
  ctx.closePath(); ctx.fill();
}

export function drawHpBar(ctx, x, y, w, hp, maxHp, label) {
  const h = 21;
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(6,10,20,0.82)'; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, frac > 0.35 ? '#c0392b' : '#e74c3c');
    grad.addColorStop(1, frac > 0.35 ? '#e2703a' : '#ff5964');
    roundRectPath(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 8);
    ctx.fillStyle = grad; ctx.fill();
  }
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  roundRectPath(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14.5px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label || `❤ ${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 0.5);
}

const STATUS_STYLE = {
  burn: ['🔥', '#ff8a3c'], soaked: ['💧', '#5fd4e6'], vulnerable: ['💔', '#ff8fa3'],
  weak: ['🪶', '#b8c4d4'], brine: ['☠', '#9be15d'], strength: ['💪', '#ffd166'],
  dexterity: ['🌀', '#7be0c3'],
};
export function drawStatusChips(ctx, statuses, centerX, y) {
  const entries = Object.entries(statuses || {}).filter(([, v]) => v > 0);
  if (!entries.length) return;
  ctx.font = '800 13px system-ui, sans-serif';
  const widths = entries.map(([k, v]) => ctx.measureText(`${STATUS_STYLE[k]?.[0] || ''} ${k.toUpperCase()} ${v}`).width + 16);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = centerX - total / 2;
  entries.forEach(([key, value], i) => {
    const [icon, color] = STATUS_STYLE[key] || ['✦', '#ffffff'];
    roundRectPath(ctx, x, y, widths[i], 23, 11);
    ctx.fillStyle = 'rgba(8,12,26,0.85)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = color; ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${key.toUpperCase()} ${value}`, x + widths[i] / 2, y + 12);
    x += widths[i] + 6;
  });
}

export function drawTopBar(ctx, run, ui) {
  ctx.fillStyle = 'rgba(5,9,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  ctx.fillRect(0, 56, VIEW_W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 23px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('🏮 WRECKLIGHT', 18, 29);
  // floor pill
  roundRectPath(ctx, 252, 11, 132, 34, 17);
  ctx.fillStyle = '#173a5c'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#5fd4e6'; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`FLOOR ${Math.max(1, run.floor)} / 15`, 318, 29);
  // hp + gold
  drawHpBar(ctx, 400, 16, 196, run.hp, run.maxHp);
  ctx.textAlign = 'left';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`🪙 ${run.gold}`, 612, 29);
  // potions
  for (let i = 0; i < 3; i++) {
    const px = 700 + i * 46;
    roundRectPath(ctx, px, 9, 40, 40, 9);
    ctx.fillStyle = 'rgba(20,32,54,0.9)'; ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = run.potions[i] ? '#7be0c3' : 'rgba(255,255,255,0.22)';
    ctx.stroke();
    ctx.font = '21px serif';
    ctx.textAlign = 'center';
    ctx.fillText(run.potions[i] ? POTION_BY_ID[run.potions[i]].icon : '·', px + 20, 30);
    if (run.potions[i]) ui.buttons.push({ x: px, y: 9, w: 40, h: 40, action: `potion:${i}` });
  }
  // relics row (right)
  run.relics.slice(0, 10).forEach((relicId, i) => {
    const rx = 1262 - i * 42;
    ctx.beginPath(); ctx.arc(rx - 17, 33, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(46,32,10,0.92)'; ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.font = '18px serif';
    ctx.textAlign = 'center';
    ctx.fillText(RELIC_BY_ID[relicId].icon, rx - 17, 34);
    ui.buttons.push({ x: rx - 34, y: 16, w: 34, h: 34, action: `relic:${relicId}` });
  });
  if (!run.relics.length) {
    ctx.font = 'italic 600 13px Georgia, serif';
    ctx.fillStyle = '#7d8ea6';
    ctx.fillText('no relics yet', 1262, 34);
  }
}

export function drawTideGauge(ctx, run, t) {
  const c = run.combat;
  const level = currentTideLevel(run);
  const x = 292, y = 66, w = 442, h = 80;
  roundRectPath(ctx, x, y, w, h, 16);
  const panel = ctx.createLinearGradient(x, y, x, y + h);
  panel.addColorStop(0, 'rgba(8,26,48,0.92)');
  panel.addColorStop(1, 'rgba(6,16,34,0.92)');
  ctx.fillStyle = panel; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#3fa7c4'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillStyle = '#8fd8ef';
  ctx.fillText('🌊 TIDE GAUGE', x + 18, y + 19);
  ctx.font = '900 30px Georgia, serif';
  ctx.fillStyle = level >= 2 ? '#5fd4e6' : '#b39dff';
  ctx.fillText(`${TIDE_NAMES[level]} ${TIDE_ARROWS[level]}`, x + 18, y + 52);
  // four water segments
  for (let i = 0; i < 4; i++) {
    const sx = x + 188 + i * 41;
    const filled = i <= level;
    roundRectPath(ctx, sx, y + 32, 35, 32, 7);
    ctx.fillStyle = filled ? (i >= 2 ? '#1f8fb5' : '#4a3f8f') : 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (filled) {
      ctx.strokeStyle = 'rgba(200,240,255,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let px = 0; px <= 36; px += 4) {
        const py = y + 42 + Math.sin(px / 7 + t * 3 + i) * 2.6;
        if (px === 0) ctx.moveTo(sx + px, py); else ctx.lineTo(sx + px, py);
      }
      ctx.stroke();
    }
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    roundRectPath(ctx, sx, y + 32, 35, 32, 7); ctx.stroke();
  }
  // forecast
  const next = tideForecastNext(c.tideForecast, c.turn, 3);
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('FORECAST →', x + 188, y + 18);
  next.forEach((lvl, i) => {
    ctx.font = '900 13.5px system-ui, sans-serif';
    ctx.fillStyle = lvl >= 2 ? '#5fd4e6' : '#b39dff';
    ctx.fillText(TIDE_NAMES[lvl], x + 268 + i * 58, y + 18);
  });
  ctx.font = '700 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('FLOOD ▲ grows · EBB ▼ grows', x + 188, y + 72);
}

function drawIntentBubble(ctx, enemy, cx, topY, t) {
  const label = describeIntent(enemy);
  const danger = intentDanger(enemy);
  ctx.font = '900 19px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 34;
  const h = 36;
  const x = cx - w / 2;
  const y = topY + Math.sin(t * 2.4 + cx) * 2.5;
  const isAttack = enemy.intent?.kind === 'attack' || enemy.intent?.kind === 'charge';
  // tail
  ctx.fillStyle = isAttack ? '#8f1d1d' : '#24344d';
  ctx.beginPath();
  ctx.moveTo(cx - 9, y + h - 2); ctx.lineTo(cx + 9, y + h - 2); ctx.lineTo(cx, y + h + 13);
  ctx.closePath(); ctx.fill();
  roundRectPath(ctx, x, y, w, h, 17);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (isAttack) { grad.addColorStop(0, '#c0392b'); grad.addColorStop(1, '#7a1f1f'); }
  else { grad.addColorStop(0, '#33507a'); grad.addColorStop(1, '#1d2f4d'); }
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = isAttack ? '#ffb3a0' : '#8fd8ef';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, y + h / 2 + 1);
  if (danger >= 18) {
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('⚠ HEAVY HIT', cx, y - 12);
  }
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200,220,245,0.85)';
  ctx.fillText('INTENT', cx, y + h + 22);
}

function drawPileStack(ctx, x, y, label, count, color, icon) {
  for (let i = 2; i >= 0; i--) {
    roundRectPath(ctx, x + i * 4, y - i * 4, 92, 112, 10);
    ctx.fillStyle = shade(color, -i * 16);
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
  }
  ctx.font = '34px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, x + 46, y + 38);
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 46, y + 74);
  ctx.font = '900 21px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(String(count), x + 46, y + 97);
}

export function drawCombatScene(ctx, run, ui, t) {
  const c = run.combat;
  const tide = currentTideLevel(run);
  const shake = ui.particles.shake;
  ctx.save();
  if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawNightCoastBackground(ctx, t, tide);

  // keeper
  drawKeeper(ctx, 222, 336, 1.18, t, ui.keeperFlash || 0);
  ctx.font = '900 16px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f1e6';
  ctx.fillText('THE KEEPER', 222, 446);
  drawHpBar(ctx, 132, 456, 180, run.hp, run.maxHp);
  if (c.block > 0) {
    ctx.beginPath(); ctx.arc(330, 466, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#1f6f8b'; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#bfefff'; ctx.stroke();
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`🛡${c.block}`, 330, 467);
  }
  drawStatusChips(ctx, c.statuses, 222, 484);
  if (c.powers.length) {
    ctx.font = '800 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#e6b3ff';
    ctx.textAlign = 'left';
    ctx.fillText(`✦ POWERS: ${c.powers.join(' · ').toUpperCase()}`, 24, 130);
    ctx.textAlign = 'center';
  }

  // enemies + intents
  const living = c.enemies;
  const positions = enemyPositions(living.length, c.nodeType === 'boss');
  ui.enemyRects = [];
  living.forEach((enemy, i) => {
    const pos = positions[Math.min(i, positions.length - 1)];
    ui.enemyRects.push({ x: pos.x - 92, y: pos.y - 130, w: 184, h: 240, index: i });
    if (!enemy.alive) {
      ctx.globalAlpha = 0.25;
      drawEnemyCreature(ctx, ENEMY_BY_ID[enemy.defId], pos.x, pos.y + 26, pos.scale * 0.9, t);
      ctx.globalAlpha = 1;
      ctx.font = '900 20px Georgia, serif';
      ctx.fillStyle = '#9fb4cc';
      ctx.textAlign = 'center';
      ctx.fillText('☠ SLAIN', pos.x, pos.y + 108);
      return;
    }
    if (ui.targeting) {
      const pulse = 1 + Math.sin(t * 6) * 0.04;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y - 18, 104 * pulse, 122 * pulse, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    }
    drawEnemyCreature(ctx, ENEMY_BY_ID[enemy.defId], pos.x, pos.y, pos.scale, t, enemy.flash, enemy.lunge);
    const effScale = pos.scale * (ENEMY_BY_ID[enemy.defId].scale || 1);
    drawIntentBubble(ctx, enemy, pos.x, Math.max(82, pos.y - 150 * effScale - 42), t);
    ctx.font = `900 ${enemy.boss ? 21 : 17}px Georgia, serif`;
    ctx.fillStyle = enemy.elite || enemy.boss ? '#ffd166' : '#f4f1e6';
    ctx.textAlign = 'center';
    ctx.fillText(enemy.name.toUpperCase(), pos.x, pos.y + 102);
    drawHpBar(ctx, pos.x - 84, pos.y + 114, 168, enemy.hp, enemy.maxHp);
    if (enemy.block > 0) {
      ctx.beginPath(); ctx.arc(pos.x + 104, pos.y + 124, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#1f6f8b'; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#bfefff'; ctx.stroke();
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`🛡${enemy.block}`, pos.x + 104, pos.y + 125);
    }
    drawStatusChips(ctx, enemy.statuses, pos.x, pos.y + 142);
    ui.buttons.push({ x: pos.x - 92, y: pos.y - 130, w: 184, h: 250, action: `enemy:${i}` });
  });

  drawTopBar(ctx, run, ui);
  drawTideGauge(ctx, run, t);
  // turn banner
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.textAlign = 'left';
  ctx.fillText(`TURN ${c.turn}`, 24, 84);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#8fa6c2';
  ctx.fillText(c.nodeType === 'boss' ? '☠ THE FINAL FLOOR' : c.nodeType === 'elite' ? '👹 ELITE FIGHT' : '⚔ BATTLE', 24, 106);

  // message / targeting hint
  if (ui.message) {
    ctx.font = '800 18px Georgia, serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(ui.message).width + 44;
    roundRectPath(ctx, 516 - w / 2, 156, w, 34, 17);
    ctx.fillStyle = 'rgba(8,14,30,0.88)'; ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText(ui.message, 516, 174);
  }

  // energy orbs
  const ex = 30, ey = 556;
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'left';
  ctx.fillText(`⚡ ENERGY ${c.energy}/${c.maxEnergy}`, ex, ey - 34);
  for (let i = 0; i < Math.max(c.maxEnergy, c.energy); i++) {
    const ox = ex + 27 + i * 56;
    const full = i < c.energy;
    const grad = ctx.createRadialGradient(ox - 7, ey - 8, 3, ox, ey, 27);
    if (full) { grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.55, '#ffb703'); grad.addColorStop(1, '#b45309'); }
    else { grad.addColorStop(0, '#3a4356'); grad.addColorStop(1, '#1a2233'); }
    ctx.beginPath(); ctx.arc(ox, ey, 25, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = 2.6; ctx.strokeStyle = full ? '#ffe9a3' : '#55637a'; ctx.stroke();
    ctx.font = '900 19px Georgia, serif';
    ctx.fillStyle = full ? '#3a1c00' : '#7787a0';
    ctx.textAlign = 'center';
    ctx.fillText('⚡', ox, ey + 1);
  }

  // piles
  drawPileStack(ctx, 30, 596, 'DECK', c.drawPile.length, '#1f4d6e', '🂠');
  drawPileStack(ctx, 1152, 596, 'DISCARD', c.discardPile.length, '#4d2a4a', '🗑️');
  if (c.exhaustPile.length) {
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillStyle = '#c9a0b8';
    ctx.textAlign = 'center';
    ctx.fillText(`🔥 EXHAUST ${c.exhaustPile.length}`, 1198, 584);
  }

  // end turn button
  const btn = { x: 1046, y: 494, w: 208, h: 64, action: 'endTurn' };
  const hoverBtn = ui.mouse.x >= btn.x && ui.mouse.x <= btn.x + btn.w && ui.mouse.y >= btn.y && ui.mouse.y <= btn.y + btn.h;
  roundRectPath(ctx, btn.x, btn.y + (hoverBtn ? -3 : 0), btn.w, btn.h, 18);
  const btnGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  btnGrad.addColorStop(0, hoverBtn ? '#ffd166' : '#f4b942');
  btnGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = btnGrad; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9a3'; ctx.stroke();
  ctx.fillStyle = '#3a1c00';
  ctx.font = '900 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('END TURN ▶', btn.x + btn.w / 2, btn.y + 28 + (hoverBtn ? -3 : 0));
  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillText('enemies act on their intents · [E]', btn.x + btn.w / 2, btn.y + 50 + (hoverBtn ? -3 : 0));
  ui.buttons.push(btn);

  // hand (hovered card last, on top)
  const order = c.hand.map((_, i) => i).sort((a, b) => (a === ui.hoverCard ? 1 : 0) - (b === ui.hoverCard ? 1 : 0));
  for (const i of order) {
    const rect = handCardRect(i, c.hand.length, ui.hoverCard);
    drawCardFace(ctx, c.hand[i], rect.x, rect.y, rect.w, rect.h, {
      tideLevel: tide,
      affordable: canPlayCard(run, i),
      hover: i === ui.hoverCard,
      selected: i === ui.selectedCard,
      angle: rect.angle,
    });
    // keyboard number badge
    ctx.beginPath(); ctx.arc(rect.x + rect.w - 14, rect.y + 14, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,12,26,0.9)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#9fb4cc'; ctx.stroke();
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), rect.x + rect.w - 14, rect.y + 15);
    ui.buttons.push({ ...rect, action: `card:${i}` });
  }

  drawParticles(ctx, ui.particles);
  ctx.restore();
}
