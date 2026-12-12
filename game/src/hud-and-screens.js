// hud-and-screens.js — every screen around the fight: the title, the branching
// map of the drowned tower, card rewards, the wreck shop, rest sites, strange
// events, treasure, and the victory/defeat ledgers of a finished run.

import { drawNightCoastBackground, drawTopBar, drawHpBar, VIEW_W, VIEW_H } from './canvas-renderer.js';
import { drawCardFace, drawKeeper, drawEnemyCreature, roundRectPath, wrapTextLines } from './card-and-enemy-art.js';
import { ROOM_ICONS, ROOM_NAMES, reachableNextNodes, TOTAL_FLOORS } from './run-map-generator.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relic-catalog.js';
import { ENEMY_BY_ID } from './enemy-catalog.js';
import { cardDef } from './card-catalog.js';

export function drawButton(ctx, ui, x, y, w, h, label, action, opts = {}) {
  const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  roundRectPath(ctx, x, y + (hover && !opts.disabled ? -2 : 0), w, h, 14);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#39445a'); grad.addColorStop(1, '#232c3e'); }
  else if (opts.gold) { grad.addColorStop(0, hover ? '#ffd166' : '#f4b942'); grad.addColorStop(1, '#b45309'); }
  else { grad.addColorStop(0, hover ? '#2a5a86' : '#1d4266'); grad.addColorStop(1, '#122a44'); }
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = opts.disabled ? '#55637a' : opts.gold ? '#ffe9a3' : '#5fd4e6';
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#8a94a6' : opts.gold ? '#3a1c00' : '#ffffff';
  ctx.font = `900 ${opts.fontSize || 19}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + (hover && !opts.disabled ? -2 : 0), w - 18);
  if (!opts.disabled) ui.buttons.push({ x, y, w, h, action });
  return hover;
}

function panel(ctx, x, y, w, h) {
  roundRectPath(ctx, x, y, w, h, 20);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(13,28,52,0.95)');
  grad.addColorStop(1, 'rgba(8,16,34,0.95)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(95,212,230,0.55)'; ctx.stroke();
}

export function drawTitleScreen(ctx, run, ui, t, bestScore) {
  drawNightCoastBackground(ctx, t, 2);
  drawKeeper(ctx, 300, 392, 1.5, t);
  drawEnemyCreature(ctx, ENEMY_BY_ID['mother-of-wrecks'], 1020, 372, 1.15, t);
  drawEnemyCreature(ctx, ENEMY_BY_ID['brine-imp'], 1130, 428, 0.95, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 96px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(4,8,20,0.85)';
  ctx.strokeText('WRECKLIGHT', 640, 128);
  const titleGrad = ctx.createLinearGradient(0, 80, 0, 176);
  titleGrad.addColorStop(0, '#fff3b0');
  titleGrad.addColorStop(0.55, '#ffd166');
  titleGrad.addColorStop(1, '#e2703a');
  ctx.fillStyle = titleGrad;
  ctx.fillText('WRECKLIGHT', 640, 128);
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('Deck of the Drowned Coast', 640, 192);
  ctx.font = '600 18.5px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  const lines = [
    'You are the last keeper. Climb 15 floors of the drowned tower,',
    'draft a deck from the wrecks, and read the TIDE GAUGE:',
    'FLOOD cards surge at high water, EBB cards bite at low.',
    'THE HOLLOW ADMIRAL waits at the top. ☠',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 244 + i * 27));
  drawButton(ctx, ui, 490, 378, 300, 68, '▶  START THE CLIMB', 'startRun', { gold: true, fontSize: 24 });
  ctx.font = '700 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('Click cards to play · 1–5 keys · E ends turn · M mutes · enemies telegraph their INTENT', 640, 478);
  if (bestScore > 0) {
    ctx.font = '900 18px Georgia, serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`★ BEST SCORE ${bestScore}`, 640, 516);
  }
  // feature strip
  const features = ['🂠 36 cards', '👹 14 enemies', '🗺 15-floor map', '🧭 12 relics', '🌊 tide forecast'];
  ctx.font = '800 16px system-ui, sans-serif';
  features.forEach((f, i) => {
    const fx = 640 + (i - 2) * 196;
    roundRectPath(ctx, fx - 88, 560, 176, 40, 20);
    ctx.fillStyle = 'rgba(8,16,34,0.85)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(95,212,230,0.5)'; ctx.stroke();
    ctx.fillStyle = '#cfe3f5';
    ctx.fillText(f, fx, 581);
  });
}

function mapNodePosition(node) {
  const y = 674 - (node.floor - 1) * 39;
  const x = 452 + node.column * 148;
  return { x, y };
}

export function drawMapScreen(ctx, run, ui, t) {
  drawNightCoastBackground(ctx, t, 1);
  // tower silhouette behind the nodes
  ctx.fillStyle = 'rgba(10,20,40,0.72)';
  ctx.beginPath();
  ctx.moveTo(392, 700); ctx.lineTo(452, 84); ctx.lineTo(852, 84); ctx.lineTo(912, 700);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(95,212,230,0.28)'; ctx.lineWidth = 2; ctx.stroke();
  for (let floor = 1; floor <= TOTAL_FLOORS; floor++) {
    const y = 674 - (floor - 1) * 39;
    ctx.strokeStyle = 'rgba(140,180,220,0.10)';
    ctx.beginPath(); ctx.moveTo(420, y); ctx.lineTo(884, y); ctx.stroke();
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillStyle = '#7d94b4';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(floor === TOTAL_FLOORS ? '☠ 15' : String(floor), 428, y);
  }
  const choices = reachableNextNodes(run.map, run.currentNodeId);
  const choiceIds = new Set(choices.map((n) => n.id));
  // edges
  for (const floorNodes of run.map.floors) {
    for (const node of floorNodes) {
      const from = mapNodePosition(node);
      for (const nextId of node.next) {
        const to = mapNodePosition(run.map.nodesById[nextId]);
        const onPath = node.visited && run.map.nodesById[nextId].visited;
        const isChoice = node.id === run.currentNodeId && choiceIds.has(nextId);
        ctx.strokeStyle = onPath ? '#ffd166' : isChoice ? 'rgba(255,209,102,0.85)' : 'rgba(150,180,215,0.32)';
        ctx.lineWidth = onPath || isChoice ? 3.4 : 2;
        ctx.setLineDash(onPath || isChoice ? [] : [5, 6]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 8, to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  // nodes
  for (const floorNodes of run.map.floors) {
    for (const node of floorNodes) {
      const { x, y } = mapNodePosition(node);
      const isChoice = choiceIds.has(node.id);
      const isCurrent = node.id === run.currentNodeId;
      const r = node.type === 'boss' ? 27 : node.type === 'elite' ? 21 : 18;
      if (isChoice) {
        const pulse = 1 + Math.sin(t * 4.5) * 0.14;
        ctx.beginPath(); ctx.arc(x, y, r * 1.55 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,209,102,0.22)'; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(x - 5, y - 6, 3, x, y, r + 3);
      if (node.type === 'boss') { grad.addColorStop(0, '#7a1f3d'); grad.addColorStop(1, '#3d0f22'); }
      else if (node.visited) { grad.addColorStop(0, '#8a6d2b'); grad.addColorStop(1, '#54400f'); }
      else if (isChoice) { grad.addColorStop(0, '#f4b942'); grad.addColorStop(1, '#b45309'); }
      else { grad.addColorStop(0, '#24466e'); grad.addColorStop(1, '#122a44'); }
      ctx.fillStyle = grad; ctx.fill();
      ctx.lineWidth = isCurrent ? 3.6 : 2.2;
      ctx.strokeStyle = isCurrent ? '#ffffff' : isChoice ? '#ffe9a3' : 'rgba(180,210,240,0.6)';
      ctx.stroke();
      ctx.font = `${node.type === 'boss' ? 27 : 20}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = node.visited && !isCurrent ? 0.55 : 1;
      ctx.fillText(ROOM_ICONS[node.type], x, y + 1);
      ctx.globalAlpha = 1;
      if (isCurrent) {
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('🏮 YOU', x, y - r - 13);
      }
      if (node.type === 'boss') {
        ctx.font = '900 17px Georgia, serif';
        ctx.fillStyle = '#ff8fa3';
        ctx.fillText('THE HOLLOW ADMIRAL', x, y - 44);
      }
      if (isChoice) ui.buttons.push({ x: x - r - 6, y: y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: `node:${node.id}` });
    }
  }
  drawTopBar(ctx, run, ui);
  // left info panel
  panel(ctx, 24, 84, 330, 300);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 22px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('🗺 THE DROWNED TOWER', 46, 118);
  ctx.font = '700 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText(run.currentNodeId === null
    ? 'Choose a glowing room on floor 1.'
    : `Floor ${run.floor} cleared. Choose your next room —`, 46, 152);
  ctx.fillText('the gold path is the road you walked.', 46, 176);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#8fd8ef';
  ctx.fillText(`🂠 DECK ${run.deck.length} cards    🪙 ${run.gold} gold`, 46, 212);
  drawHpBar(ctx, 46, 232, 250, run.hp, run.maxHp);
  ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  const legend = ['battle', 'elite', 'rest', 'shop', 'event', 'treasure', 'boss'];
  ctx.textAlign = 'left';
  legend.forEach((type, i) => {
    const lx = 46 + (i % 2) * 158;
    const ly = 282 + Math.floor(i / 2) * 30;
    ctx.font = '17px serif';
    ctx.fillText(ROOM_ICONS[type], lx, ly);
    ctx.font = '700 14.5px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3f5';
    ctx.fillText(ROOM_NAMES[type], lx + 36, ly);
  });
  // right relic list
  panel(ctx, 946, 84, 310, 300);
  ctx.textAlign = 'left';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('🧭 YOUR RELICS', 968, 114);
  if (!run.relics.length) {
    ctx.font = 'italic 600 15px Georgia, serif';
    ctx.fillStyle = '#7d8ea6';
    ctx.fillText('None yet — elites and treasure', 968, 148);
    ctx.fillText('hide the good stuff.', 968, 172);
  }
  run.relics.slice(0, 7).forEach((relicId, i) => {
    const relic = RELIC_BY_ID[relicId];
    const ry = 146 + i * 34;
    ctx.font = '20px serif';
    ctx.fillText(relic.icon, 968, ry);
    ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillStyle = '#f4f1e6';
    ctx.fillText(relic.name, 1012, ry);
  });
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('Rest on floor 14. Boss on 15.', 968, 356);
}

export function drawRewardScreen(ctx, run, ui, t, tideLevel = 2) {
  drawNightCoastBackground(ctx, t, tideLevel);
  drawTopBar(ctx, run, ui);
  const reward = run.reward;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 58px Georgia, serif';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(4,8,20,0.85)';
  const title = reward.kind === 'treasure' ? '💎 TREASURE!' : reward.elite ? '👹 ELITE SLAIN!' : '⚔ VICTORY!';
  ctx.strokeText(title, 640, 112);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(title, 640, 112);
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  let line = `🪙 +${reward.gold} gold`;
  if (reward.relicId) line += `    ${RELIC_BY_ID[reward.relicId].icon} Relic: ${RELIC_BY_ID[reward.relicId].name} — ${RELIC_BY_ID[reward.relicId].text}`;
  if (reward.potionId) line += `    ${POTION_BY_ID[reward.potionId].icon} ${POTION_BY_ID[reward.potionId].name}`;
  ctx.fillText(line, 640, 158, 1180);
  if (reward.choices.length) {
    ctx.font = '900 25px Georgia, serif';
    ctx.fillStyle = '#8fd8ef';
    ctx.fillText('CHOOSE 1 CARD FOR YOUR DECK', 640, 204);
    reward.choices.forEach((card, i) => {
      const w = 196, h = 274;
      const x = 640 + (i - 1) * 252 - w / 2;
      const y = 238;
      const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
      drawCardFace(ctx, card, x, y + (hover ? -14 : 0), w, h, { tideLevel, hover });
      ui.buttons.push({ x, y, w, h, action: `reward:${i}` });
    });
    drawButton(ctx, ui, 545, 548, 190, 54, 'SKIP CARD', 'skipReward');
  } else {
    drawButton(ctx, ui, 520, 300, 240, 62, 'CONTINUE ▶', 'treasureContinue', { gold: true, fontSize: 22 });
  }
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText(`Deck: ${run.deck.length} cards · Floor ${run.floor} / 15 · Next: choose a room on the map`, 640, 648);
}

export function drawShopScreen(ctx, run, ui, t) {
  drawNightCoastBackground(ctx, t, 1);
  drawTopBar(ctx, run, ui);
  const shop = run.shop;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('🛒 THE WRECK SHOP', 640, 104);
  ctx.font = 'italic 700 18px Georgia, serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('"Everything washed up honest, keeper. Mostly."', 640, 140);
  shop.cards.forEach((item, i) => {
    const w = 172, h = 240;
    const x = 120 + i * 206;
    const y = 172;
    drawCardFace(ctx, item.card, x, y, w, h, { tideLevel: 2, affordable: !item.sold && run.gold >= item.price });
    if (item.sold) {
      ctx.font = '900 26px Georgia, serif';
      ctx.fillStyle = '#ff8fa3';
      ctx.fillText('SOLD', x + w / 2, y + h / 2);
    } else {
      drawButton(ctx, ui, x + 16, y + h + 12, w - 32, 46, `🪙 ${item.price}`, `shopCard:${i}`,
        { gold: run.gold >= item.price, disabled: run.gold < item.price, fontSize: 20 });
    }
  });
  // right column: relic, potion, card removal
  const rx = 968;
  panel(ctx, rx, 172, 288, 330);
  ctx.textAlign = 'left';
  let ry = 206;
  if (shop.relic) {
    const relic = RELIC_BY_ID[shop.relic.id];
    ctx.font = '30px serif';
    ctx.fillText(relic.icon, rx + 22, ry);
    ctx.font = '900 19px Georgia, serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(relic.name, rx + 66, ry);
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3f5';
    wrapTextLines(ctx, relic.text, 240).forEach((line, i) => ctx.fillText(line, rx + 22, ry + 32 + i * 19));
    if (!shop.relic.sold) {
      drawButton(ctx, ui, rx + 22, ry + 76, 150, 44, `🪙 ${shop.relic.price}`, 'shopRelic',
        { gold: run.gold >= shop.relic.price, disabled: run.gold < shop.relic.price, fontSize: 19 });
    } else {
      ctx.font = '900 18px Georgia, serif'; ctx.fillStyle = '#ff8fa3';
      ctx.fillText('SOLD', rx + 22, ry + 96);
    }
    ry += 148;
  }
  const potion = POTION_BY_ID[shop.potion.id];
  ctx.font = '28px serif';
  ctx.fillText(potion.icon, rx + 22, ry);
  ctx.font = '900 18px Georgia, serif';
  ctx.fillStyle = '#7be0c3';
  ctx.fillText(potion.name, rx + 64, ry);
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(potion.text, rx + 22, ry + 30);
  if (!shop.potion.sold) {
    drawButton(ctx, ui, rx + 22, ry + 48, 150, 44, `🪙 ${shop.potion.price}`, 'shopPotion',
      { gold: run.gold >= shop.potion.price && run.potions.length < 3,
        disabled: run.gold < shop.potion.price || run.potions.length >= 3, fontSize: 19 });
  }
  drawButton(ctx, ui, 120, 560, 340, 56,
    shop.removed ? '✂ Card removed' : `✂ Remove a card — 🪙 ${shop.removePrice}`,
    'shopRemove', { disabled: shop.removed || run.gold < shop.removePrice, fontSize: 19 });
  drawButton(ctx, ui, 820, 560, 340, 56, 'LEAVE SHOP ▶', 'leaveShop', { gold: true, fontSize: 21 });
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  ctx.fillText(`Your gold: 🪙 ${run.gold}`, 640, 588);
}

export function drawRestScreen(ctx, run, ui, t) {
  drawNightCoastBackground(ctx, t, 0);
  drawTopBar(ctx, run, ui);
  drawKeeper(ctx, 640, 330, 1.35, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '64px serif';
  ctx.fillText('🔥', 500, 420 + Math.sin(t * 5) * 3);
  ctx.font = '900 48px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('REST SITE', 640, 118);
  ctx.font = 'italic 700 19px Georgia, serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('A dry ledge, a small fire, the sea breathing below.', 640, 160);
  drawHpBar(ctx, 490, 196, 300, run.hp, run.maxHp);
  const healAmount = Math.round(run.maxHp * 0.4);
  drawButton(ctx, ui, 330, 520, 290, 66, `🛌 REST — heal ${healAmount} HP`, 'restHeal', { gold: true, fontSize: 20 });
  drawButton(ctx, ui, 660, 520, 290, 66, '🔨 SMITH — upgrade a card', 'restUpgrade', { fontSize: 20 });
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('Choose one. The tower does not wait.', 640, 622);
}

export function drawEventScreen(ctx, run, ui, t) {
  drawNightCoastBackground(ctx, t, 1);
  drawTopBar(ctx, run, ui);
  const event = run.event;
  panel(ctx, 290, 110, 700, 470);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`❓ ${event.def.title}`, 640, 168);
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = '#e8ecf4';
  wrapTextLines(ctx, event.def.text, 600).forEach((line, i) => ctx.fillText(line, 640, 222 + i * 27));
  if (event.resolvedText === null) {
    event.def.choices.forEach((choice, i) => {
      drawButton(ctx, ui, 390, 320 + i * 76, 500, 60, choice.label, `event:${i}`, { fontSize: 18.5 });
    });
  } else {
    ctx.font = 'italic 700 21px Georgia, serif';
    ctx.fillStyle = '#7be0c3';
    wrapTextLines(ctx, event.resolvedText, 600).forEach((line, i) => ctx.fillText(line, 640, 340 + i * 29));
    drawButton(ctx, ui, 520, 448, 240, 60, 'CONTINUE ▶', 'eventContinue', { gold: true, fontSize: 21 });
  }
}

export function drawDeckPickOverlay(ctx, run, ui, t, mode) {
  ctx.fillStyle = 'rgba(4,8,18,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 36px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(mode === 'upgrade' ? '🔨 Choose a card to UPGRADE' : '✂ Choose a card to REMOVE', 640, 52);
  const perRow = 7;
  const w = 150, h = 210;
  run.deck.forEach((card, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const rowCount = Math.min(perRow, run.deck.length - row * perRow);
    const x = 640 - (rowCount * (w + 14)) / 2 + col * (w + 14);
    const y = 92 + row * (h + 16);
    if (y + h > VIEW_H - 70) return;
    const disabled = mode === 'upgrade' && card.up;
    drawCardFace(ctx, card, x, y, w, h, { tideLevel: 2, affordable: !disabled });
    if (!disabled) ui.buttons.push({ x, y, w, h, action: `deckPick:${i}` });
  });
  drawButton(ctx, ui, 565, VIEW_H - 62, 150, 46, 'CANCEL', 'deckPickCancel', { fontSize: 17 });
}

export function drawEndScreen(ctx, run, ui, t, victory, bestScore) {
  drawNightCoastBackground(ctx, t, victory ? 3 : 0);
  if (victory) drawKeeper(ctx, 640, 300, 1.6, t);
  else drawEnemyCreature(ctx, ENEMY_BY_ID['hollow-admiral'], 640, 296, 1.3, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 64px Georgia, serif';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(4,8,20,0.85)';
  const title = victory ? '🏮 THE LIGHT BURNS AGAIN!' : '☠ THE SEA CLAIMS ANOTHER';
  ctx.strokeText(title, 640, 104);
  ctx.fillStyle = victory ? '#ffd166' : '#ff8fa3';
  ctx.fillText(title, 640, 104);
  ctx.font = 'italic 700 21px Georgia, serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(victory
    ? 'The Hollow Admiral dissolves into foam. Ships will find the coast again.'
    : `The keeper fell on floor ${run.floor} of 15. The lantern sinks, still lit.`, 640, 152);
  panel(ctx, 440, 196, 400, 252);
  const rows = [
    ['Floor reached', `${run.floor} / 15`],
    ['Battles won', run.stats.battlesWon],
    ['Turns fought', run.stats.turns],
    ['Cards played', run.stats.cardsPlayed],
    ['Damage dealt', run.stats.damageDealt],
    ['Gold earned', `🪙 ${run.stats.goldEarned}`],
    ['Deck size', `${run.deck.length} cards`],
    ['Relics held', run.relics.length],
  ];
  ctx.font = '700 18px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 228 + i * 27;
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fb4cc';
    ctx.fillText(label, 478, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    ctx.fillText(String(value), 802, y);
  });
  ctx.textAlign = 'center';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`SCORE ${run.finalScore || 0}`, 640, 492);
  if (bestScore > 0) {
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillStyle = '#9fb4cc';
    ctx.fillText(`★ Best score: ${bestScore}`, 640, 528);
  }
  drawButton(ctx, ui, 490, 566, 300, 64, '↻  NEW RUN', 'newRun', { gold: true, fontSize: 23 });
}

export function relicTooltipText(relicId) {
  const relic = RELIC_BY_ID[relicId];
  return relic ? `${relic.icon} ${relic.name}: ${relic.text}` : '';
}
export function deckSummary(run) {
  return run.deck.map((c) => cardDef(c).name + (c.up ? '+' : '')).join(', ');
}
