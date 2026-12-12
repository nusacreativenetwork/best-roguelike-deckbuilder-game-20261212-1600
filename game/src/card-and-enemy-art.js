// card-and-enemy-art.js — all art is drawn procedurally on canvas: the keeper with
// her lantern, fourteen salt-born creatures (tentacles, claws, wings, a bell, an
// admiral's bicorne), and the card faces with cost orbs and tide tags.

import { cardDef, cardCost, describeCard, cardTypeLine } from './card-catalog.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function wrapTextLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

const TYPE_FRAME = {
  attack: ['#7a1f1f', '#c0392b', '#ff8a5c'],
  skill: ['#123a5c', '#1f6f8b', '#5fd4e6'],
  power: ['#3d1f63', '#7b3fa0', '#e6b3ff'],
};
const RARITY_COLOR = { starter: '#9aa5b1', common: '#dfe6ee', uncommon: '#5fd4e6', rare: '#ffd166' };

export function drawCardFace(ctx, instance, x, y, w, h, opts = {}) {
  const def = cardDef(instance);
  const tide = opts.tideLevel ?? 1;
  const affordable = opts.affordable !== false;
  const frame = TYPE_FRAME[def.type];
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  // drop shadow + frame
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.hover ? 26 : 12;
  ctx.shadowOffsetY = opts.hover ? 10 : 5;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, frame[1]); grad.addColorStop(1, frame[0]);
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = instance.up ? 3.5 : 2;
  ctx.strokeStyle = instance.up ? '#ffd166' : frame[2];
  ctx.stroke();
  // inner plate
  roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 10);
  ctx.fillStyle = '#101a30'; ctx.fill();
  // art window: hue gradient, moon, waves, big icon
  const artX = x + 12, artY = y + 40, artW = w - 24, artH = h * 0.34;
  const artGrad = ctx.createLinearGradient(artX, artY, artX, artY + artH);
  artGrad.addColorStop(0, `hsl(${def.hue} 65% 32%)`);
  artGrad.addColorStop(1, `hsl(${def.hue + 40} 70% 16%)`);
  roundRectPath(ctx, artX, artY, artW, artH, 8);
  ctx.fillStyle = artGrad; ctx.fill();
  ctx.save();
  roundRectPath(ctx, artX, artY, artW, artH, 8); ctx.clip();
  ctx.fillStyle = 'rgba(255,244,200,0.9)';
  ctx.beginPath(); ctx.arc(artX + artW - 20, artY + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let px = 0; px <= artW; px += 6) {
      const py = artY + artH - 8 - row * 9 + Math.sin(px / 14 + row * 2) * 3;
      if (px === 0) ctx.moveTo(artX + px, py); else ctx.lineTo(artX + px, py);
    }
    ctx.stroke();
  }
  ctx.font = `${Math.round(h * 0.21)}px serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(def.icon, artX + artW / 2, artY + artH / 2 - 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  roundRectPath(ctx, artX, artY, artW, artH, 8); ctx.stroke();
  // name
  ctx.fillStyle = instance.up ? '#ffd166' : '#f4f1e6';
  ctx.font = `800 ${w > 150 ? 16.5 : 14.5}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const name = def.name + (instance.up ? ' +' : '');
  ctx.fillText(name, x + w / 2 + 8, y + 22, w - 52);
  // type + tide pill
  const pillY = artY + artH + 8;
  ctx.font = '800 11.5px system-ui, sans-serif';
  const typeLine = cardTypeLine(instance);
  const pillW = Math.min(w - 20, ctx.measureText(typeLine).width + 18);
  roundRectPath(ctx, x + (w - pillW) / 2, pillY, pillW, 19, 9);
  ctx.fillStyle = def.tide === 'flood' ? '#0e4d6e' : def.tide === 'ebb' ? '#3d2a6e' : '#2c3444';
  ctx.fill();
  ctx.strokeStyle = def.tide === 'flood' ? '#5fd4e6' : def.tide === 'ebb' ? '#b39dff' : '#8a94a6';
  ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(typeLine, x + w / 2, pillY + 10);
  // rules text
  ctx.font = `600 ${w > 150 ? 14 : 12.5}px system-ui, sans-serif`;
  ctx.fillStyle = '#e8ecf4';
  const lines = wrapTextLines(ctx, describeCard(instance, tide), w - 26).slice(0, 5);
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, pillY + 36 + i * 17));
  // rarity gem
  ctx.save();
  ctx.translate(x + w / 2, y + h - 13);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLOR[def.rarity];
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  // cost orb
  const orbR = 19;
  const orbGrad = ctx.createRadialGradient(x + 12, y + 8, 3, x + 18, y + 16, orbR + 4);
  orbGrad.addColorStop(0, '#fff3b0'); orbGrad.addColorStop(0.55, '#ffb703'); orbGrad.addColorStop(1, '#b45309');
  ctx.beginPath(); ctx.arc(x + 17, y + 17, orbR, 0, Math.PI * 2);
  ctx.fillStyle = orbGrad; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#5c2e04'; ctx.stroke();
  ctx.fillStyle = '#3a1c00';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(String(cardCost(instance)), x + 17, y + 18);
  if (!affordable) {
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(5,8,18,0.52)'; ctx.fill();
  }
  if (opts.selected) {
    roundRectPath(ctx, x - 3, y - 3, w + 6, h + 6, 16);
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd166'; ctx.stroke();
  }
  ctx.restore();
}

function blobBody(ctx, w, h, color) {
  const grad = ctx.createLinearGradient(0, -h, 0, h * 0.2);
  grad.addColorStop(0, color);
  grad.addColorStop(1, shade(color, -45));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-w, h * 0.15);
  ctx.bezierCurveTo(-w * 1.05, -h * 0.55, -w * 0.45, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.45, -h, w * 1.05, -h * 0.55, w, h * 0.15);
  ctx.bezierCurveTo(w * 0.6, h * 0.34, -w * 0.6, h * 0.34, -w, h * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(5,10,20,0.65)';
  ctx.stroke();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount), g = clamp(((n >> 8) & 255) + amount), b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

function glowingEyes(ctx, def, spread, eyeY, size) {
  for (const side of [-1, 1]) {
    const ex = side * spread;
    const glow = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, size * 2.6);
    glow.addColorStop(0, def.eye); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ex, eyeY, size * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(ex, eyeY, size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10131f';
    ctx.beginPath(); ctx.arc(ex, eyeY, size * 0.45, 0, Math.PI * 2); ctx.fill();
  }
}

function toothyMouth(ctx, w, y, teeth = 5) {
  ctx.fillStyle = '#141021';
  ctx.beginPath();
  ctx.ellipse(0, y, w, w * 0.42, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  for (let i = 0; i < teeth; i++) {
    const tx = -w + (2 * w * (i + 0.5)) / teeth;
    ctx.beginPath();
    ctx.moveTo(tx - w / teeth / 2, y + 1);
    ctx.lineTo(tx + w / teeth / 2, y + 1);
    ctx.lineTo(tx, y + w * 0.34);
    ctx.closePath(); ctx.fill();
  }
}

function tentacles(ctx, def, w, baseY, t, count = 5, length = 46) {
  ctx.strokeStyle = shade(def.body, -25);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const startX = -w * 0.8 + (1.6 * w * i) / (count - 1);
    ctx.lineWidth = 9 - Math.abs(i - (count - 1) / 2);
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    const sway = Math.sin(t * 2.2 + i * 1.4) * 13;
    ctx.quadraticCurveTo(startX + sway, baseY + length * 0.55, startX - sway * 0.7, baseY + length);
    ctx.stroke();
  }
}

// Draws one creature centred at (x, y) standing on ground line y + 70*scale.
export function drawEnemyCreature(ctx, def, x, y, scale, t, flash = 0, lunge = 0) {
  const s = scale * (def.scale || 1);
  const bob = Math.sin(t * 2 + x * 0.01) * 4;
  ctx.save();
  ctx.translate(x - lunge * 34, y + bob);
  ctx.scale(s, s);
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 74 - bob / s, 58, 11, 0, 0, Math.PI * 2); ctx.fill();
  const kind = def.kind;
  if (kind === 'gull' || kind === 'revenant' || kind === 'admiral') {
    // ragged wings
    for (const side of [-1, 1]) {
      const flap = Math.sin(t * 3.2 + side) * 0.16;
      ctx.save();
      ctx.translate(side * 34, -38); ctx.rotate(side * (0.5 + flap)); ctx.scale(side, 1);
      ctx.fillStyle = shade(def.body, -30);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(58, -34, 86, -6);
      ctx.quadraticCurveTo(58, 2, 62, 16);
      ctx.quadraticCurveTo(38, 10, 34, 26);
      ctx.quadraticCurveTo(14, 16, 0, 22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(5,10,20,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
    }
  }
  if (kind === 'crab' || kind === 'brute') {
    for (const side of [-1, 1]) {
      const snap = Math.sin(t * 2.6 + side * 2) * 0.12;
      ctx.save();
      ctx.translate(side * 56, -6); ctx.rotate(side * snap);
      ctx.strokeStyle = shade(def.body, -20); ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * 26, -14, side * 34, -34); ctx.stroke();
      ctx.fillStyle = def.body;
      ctx.beginPath(); ctx.arc(side * 38, -40, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(5,10,20,0.55)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = shade(def.body, -35);
      ctx.beginPath();
      ctx.moveTo(side * 38, -58); ctx.lineTo(side * 58, -70); ctx.lineTo(side * 50, -46);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      // legs
      ctx.strokeStyle = shade(def.body, -30); ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let leg = 0; leg < 3; leg++) {
        ctx.beginPath();
        ctx.moveTo(side * 40, 26 + leg * 12);
        ctx.lineTo(side * (72 + leg * 6), 44 + leg * 14);
        ctx.lineTo(side * (84 + leg * 6), 70);
        ctx.stroke();
      }
    }
  }
  if (kind === 'jelly' || kind === 'mother' || kind === 'widow') {
    tentacles(ctx, def, 52, 22, t, 6, kind === 'mother' ? 58 : 48);
  }
  if (kind === 'eel' || kind === 'serpent') {
    // coiled S body
    ctx.strokeStyle = shade(def.body, -15); ctx.lineCap = 'round';
    for (let seg = 0; seg < 5; seg++) {
      ctx.lineWidth = 34 - seg * 4;
      ctx.beginPath();
      const yy = 52 - seg * 26;
      ctx.moveTo(Math.sin(t * 1.8 + seg) * 12 - 26, yy);
      ctx.quadraticCurveTo(Math.sin(t * 1.8 + seg + 1) * 20, yy - 14, Math.sin(t * 1.8 + seg + 2) * 12 + 24, yy - 24);
      ctx.stroke();
    }
    // glowing lure
    const lureX = 30 + Math.sin(t * 2.4) * 6, lureY = -108;
    ctx.strokeStyle = shade(def.body, -30); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, -78); ctx.quadraticCurveTo(26, -100, lureX, lureY); ctx.stroke();
    const glow = ctx.createRadialGradient(lureX, lureY, 1, lureX, lureY, 26);
    glow.addColorStop(0, '#ffe9a3'); glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lureX, lureY, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath(); ctx.arc(lureX, lureY, 7, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'bell') {
    // the great drowned bell
    const grad = ctx.createLinearGradient(-60, -90, 60, 40);
    grad.addColorStop(0, '#c9a24d'); grad.addColorStop(0.5, def.body); grad.addColorStop(1, '#5e4a22');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-16, -92);
    ctx.quadraticCurveTo(0, -104, 16, -92);
    ctx.bezierCurveTo(30, -60, 34, -10, 56, 30);
    ctx.lineTo(-56, 30);
    ctx.bezierCurveTo(-34, -10, -30, -60, -16, -92);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,14,4,0.7)'; ctx.stroke();
    ctx.fillStyle = '#3d2f14';
    ctx.fillRect(-60, 30, 120, 10);
    const swing = Math.sin(t * 1.7) * 14;
    ctx.strokeStyle = '#3d2f14'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(swing, 64); ctx.stroke();
    ctx.fillStyle = '#2c2110';
    ctx.beginPath(); ctx.arc(swing, 68, 11, 0, Math.PI * 2); ctx.fill();
    // barnacle arms
    tentacles(ctx, { body: '#6d8f5a' }, 56, 26, t, 4, 40);
    glowingEyes(ctx, def, 20, -38, 7);
    toothyMouth(ctx, 22, -12, 5);
  } else if (kind !== 'eel' && kind !== 'serpent') {
    blobBody(ctx, kind === 'hound' ? 62 : 54, kind === 'hound' ? 62 : 78, def.body);
    // belly
    ctx.fillStyle = def.belly;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.ellipse(0, 16, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // eel/serpent head
    blobBody(ctx, 40, 46, def.body);
  }
  if (kind === 'imp' || kind === 'hound' || kind === 'brute') {
    // horns / ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = shade(def.body, -40);
      ctx.beginPath();
      ctx.moveTo(side * 26, kind === 'hound' ? -52 : -66);
      ctx.quadraticCurveTo(side * 52, -96, side * 40, -104);
      ctx.quadraticCurveTo(side * 44, -78, side * 44, -56);
      ctx.closePath(); ctx.fill();
    }
  }
  if (kind === 'hound') {
    // snout
    ctx.fillStyle = shade(def.body, -18);
    ctx.beginPath(); ctx.ellipse(0, -18, 26, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241016';
    ctx.beginPath(); ctx.ellipse(0, -26, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'acolyte' || kind === 'widow' || kind === 'admiral' || kind === 'revenant') {
    // hood / cloak shadow over the face
    ctx.fillStyle = shade(def.body, -38);
    ctx.beginPath();
    ctx.moveTo(-40, -30);
    ctx.quadraticCurveTo(-44, -92, 0, -96);
    ctx.quadraticCurveTo(44, -92, 40, -30);
    ctx.quadraticCurveTo(22, -52, 0, -52);
    ctx.quadraticCurveTo(-22, -52, -40, -30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(4,6,16,0.88)';
    ctx.beginPath(); ctx.ellipse(0, -44, 27, 24, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'admiral') {
    // bicorne hat with gold trim + epaulettes + medals
    ctx.fillStyle = '#141c2e';
    ctx.beginPath();
    ctx.moveTo(-34, -78);
    ctx.lineTo(-26, -106);
    ctx.quadraticCurveTo(0, -116, 26, -106);
    ctx.lineTo(34, -78);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.fillStyle = '#1b2740';
    ctx.beginPath(); ctx.ellipse(0, -76, 56, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -94, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(0, -94, 3.2, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#c9a24d';
      ctx.beginPath(); ctx.ellipse(side * 50, -34, 17, 9, side * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      for (let fr = 0; fr < 4; fr++) {
        ctx.beginPath();
        ctx.moveTo(side * (40 + fr * 6), -28);
        ctx.lineTo(side * (40 + fr * 6), -14);
        ctx.stroke();
      }
    }
    for (let medal = 0; medal < 3; medal++) {
      ctx.fillStyle = ['#ffd166', '#c0c8d4', '#e2703a'][medal];
      ctx.beginPath(); ctx.arc(-16 + medal * 16, 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    tentacles(ctx, def, 48, 30, t, 5, 44);
  }
  if (kind === 'mother') {
    // crown of wreck-wood + many eyes
    ctx.fillStyle = '#4a2f22';
    for (let spike = -2; spike <= 2; spike++) {
      ctx.beginPath();
      ctx.moveTo(spike * 18 - 7, -72);
      ctx.lineTo(spike * 18, -102 - (2 - Math.abs(spike)) * 8);
      ctx.lineTo(spike * 18 + 7, -72);
      ctx.closePath(); ctx.fill();
    }
    glowingEyes(ctx, def, 34, -58, 4.5);
  }
  if (kind === 'jelly') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-18, -52, 16, 10, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (kind !== 'bell') {
    const eyeY = kind === 'hound' ? -44 : kind === 'acolyte' || kind === 'widow' || kind === 'admiral' || kind === 'revenant' ? -46 : -40;
    glowingEyes(ctx, def, kind === 'crab' ? 17 : 20, eyeY, kind === 'admiral' ? 6.5 : 7.5);
    if (kind !== 'hound' && kind !== 'acolyte' && kind !== 'widow') toothyMouth(ctx, 24, -12, 6);
    else if (kind === 'hound') toothyMouth(ctx, 17, -8, 5);
  }
  if (kind === 'crab') {
    // eye stalks
    ctx.strokeStyle = shade(def.body, -30); ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 14, -66); ctx.lineTo(side * 17, -84); ctx.stroke();
    }
  }
  if (flash > 0) {
    ctx.globalAlpha = Math.min(0.75, flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -26, 58, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// The last keeper of the Wrecklight: hooded coat, harpoon, and a storm lantern.
export function drawKeeper(ctx, x, y, scale, t, hurtFlash = 0) {
  const bob = Math.sin(t * 1.8) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 76 - bob / scale, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  // coat
  const coat = ctx.createLinearGradient(0, -80, 0, 72);
  coat.addColorStop(0, '#2e5e63'); coat.addColorStop(1, '#17363e');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-26, -52);
  ctx.quadraticCurveTo(-40, 20, -36, 72);
  ctx.lineTo(36, 72);
  ctx.quadraticCurveTo(40, 20, 26, -52);
  ctx.quadraticCurveTo(0, -66, -26, -52);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(4,10,14,0.7)'; ctx.stroke();
  // scarf
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.ellipse(0, -46, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
  const scarfWave = Math.sin(t * 3) * 6;
  ctx.beginPath();
  ctx.moveTo(-20, -42);
  ctx.quadraticCurveTo(-48, -30 + scarfWave, -56, -4 + scarfWave);
  ctx.quadraticCurveTo(-38, -8, -24, -22);
  ctx.closePath(); ctx.fill();
  // head + hood
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -66, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23484e';
  ctx.beginPath();
  ctx.moveTo(-24, -58);
  ctx.quadraticCurveTo(-26, -94, 0, -96);
  ctx.quadraticCurveTo(26, -94, 24, -58);
  ctx.quadraticCurveTo(14, -76, 0, -76);
  ctx.quadraticCurveTo(-14, -76, -24, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b1c12';
  ctx.beginPath(); ctx.arc(-7, -66, 2.6, 0, Math.PI * 2); ctx.arc(7, -66, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2b1c12'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -56); ctx.quadraticCurveTo(0, -53, 6, -56); ctx.stroke();
  // belt + satchel
  ctx.fillStyle = '#5e4028'; ctx.fillRect(-33, 18, 66, 10);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-6, 19, 12, 8);
  ctx.fillStyle = '#7a5230';
  roundRectPath(ctx, -44, 26, 22, 26, 5); ctx.fill();
  // harpoon arm (right)
  ctx.strokeStyle = '#24505a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -38); ctx.quadraticCurveTo(48, -22, 56, 2); ctx.stroke();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(40, 34); ctx.lineTo(84, -62); ctx.stroke();
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(84, -62); ctx.lineTo(74, -44); ctx.lineTo(88, -40); ctx.lineTo(96, -52);
  ctx.closePath(); ctx.fill();
  // lantern arm (left) with glow
  ctx.strokeStyle = '#24505a'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(-24, -38); ctx.quadraticCurveTo(-50, -26, -58, -6); ctx.stroke();
  const swing = Math.sin(t * 2.1) * 4;
  const lx = -60 + swing, ly = 12;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 74);
  glow.addColorStop(0, 'rgba(255,214,110,0.75)');
  glow.addColorStop(0.4, 'rgba(255,180,80,0.28)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, -6); ctx.lineTo(lx, ly - 18); ctx.stroke();
  ctx.fillStyle = '#2c2110';
  roundRectPath(ctx, lx - 12, ly - 18, 24, 34, 5); ctx.fill();
  const flame = ctx.createRadialGradient(lx, ly, 1, lx, ly, 13);
  flame.addColorStop(0, '#fff6d8'); flame.addColorStop(0.6, '#ffcf5e'); flame.addColorStop(1, '#ff8a3c');
  ctx.fillStyle = flame;
  roundRectPath(ctx, lx - 8, ly - 13, 16, 24, 4); ctx.fill();
  if (hurtFlash > 0) {
    ctx.globalAlpha = Math.min(0.6, hurtFlash);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath(); ctx.ellipse(0, -8, 42, 84, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
