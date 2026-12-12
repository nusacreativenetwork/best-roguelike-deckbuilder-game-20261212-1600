// main.js — WRECKLIGHT: Deck of the Drowned Coast. A roguelike deckbuilder about
// the last lighthouse keeper climbing a drowned tower, drafting cards from the
// wrecks and timing FLOOD/EBB cards against the tide forecast and enemy intents.
// This file wires the engine, renderer, input, audio and screenshot staging.

import { makeSeededRandom, seedFromUrl } from './seeded-random.js';
import { cardDef } from './card-catalog.js';
import {
  createRun, playCard, endPlayerTurn, usePotion, canPlayCard, currentTideLevel,
} from './combat-engine.js';
import {
  enterNode, makeBattleReward, claimRewardCard, buyShopCard, buyShopRelic,
  buyShopPotion, removeCardAtShop, restHeal, restUpgrade, chooseEventOption, finishRun,
} from './shop-and-events.js';
import { reachableNextNodes } from './run-map-generator.js';
import { drawCombatScene, enemyPositions } from './canvas-renderer.js';
import {
  drawTitleScreen, drawMapScreen, drawRewardScreen, drawShopScreen, drawRestScreen,
  drawEventScreen, drawDeckPickOverlay, drawEndScreen, relicTooltipText,
} from './hud-and-screens.js';
import { createParticleSystem, burstParticles, spawnDamageNumber, addScreenShake, updateParticles } from './particle-effects.js';
import { createAudioSynth } from './audio-synth.js';
import { attachInput, topmostButtonAt } from './keyboard-mouse-input.js';
import { stageShot } from './shot-staging.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const frozen = Boolean(shotName);
const baseSeed = seedFromUrl(window.location.search);
let runCount = 0;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudioSynth();

let run = createRun(makeSeededRandom(baseSeed), baseSeed);
let screen = 'title';
const ui = {
  buttons: [], mouse: { x: -100, y: -100 }, hoverCard: -1, selectedCard: -1,
  targeting: false, message: '', messageUntil: 0,
  particles: createParticleSystem(), keeperFlash: 0, deckPick: null, enemyRects: [],
};
let pendingTransitionAt = 0;
let bestScore = loadBestScore();

function loadBestScore() {
  try { return Number(window.localStorage.getItem('wrecklight-best')) || 0; } catch { return 0; }
}
function saveBestScore(score) {
  if (score <= bestScore) return;
  bestScore = score;
  try { window.localStorage.setItem('wrecklight-best', String(score)); } catch { /* private mode */ }
}

function showMessage(text, seconds = 2.6) {
  ui.message = text;
  ui.messageUntil = performance.now() + seconds * 1000;
}

function startNewRun() {
  runCount++;
  const seed = (baseSeed + runCount * 7919) >>> 0;
  run = createRun(makeSeededRandom(seed), seed);
  if (window.__wrecklight) window.__wrecklight.run = run;
  screen = 'map';
  ui.selectedCard = -1;
  ui.targeting = false;
  ui.deckPick = null;
  showMessage('Choose a glowing room to begin the climb 🏮', 3.4);
  audio.unlock();
  audio.startWaveAmbience();
  audio.turnBell();
}

// Turns engine events into damage numbers, bursts, shake and sound.
function drainCombatEvents() {
  const events = run.events.splice(0, run.events.length);
  if (!run.combat) return;
  const positions = enemyPositions(run.combat.enemies.length, run.combat.nodeType === 'boss');
  for (const event of events) {
    const pos = positions[Math.min(event.enemyIndex ?? 0, positions.length - 1)] || { x: 900, y: 300 };
    if (event.kind === 'damage') {
      spawnDamageNumber(ui.particles, pos.x, pos.y - 118, event.amount > 0 ? `-${event.amount}` : 'BLOCKED',
        event.amount >= 14 ? '#ff5964' : '#ffd166', event.amount >= 14);
      burstParticles(ui.particles, pos.x, pos.y - 40, '#ffd166', event.amount >= 14 ? 26 : 14);
      addScreenShake(ui.particles, event.amount >= 14 ? 7 : 3);
      audio.hit(event.amount >= 14);
    } else if (event.kind === 'playerDamage') {
      if (event.amount > 0) {
        spawnDamageNumber(ui.particles, 222, 212, `-${event.amount}`, '#ff8fa3', event.amount >= 14);
        burstParticles(ui.particles, 222, 300, '#ff8fa3', 16);
        ui.keeperFlash = 1;
        addScreenShake(ui.particles, 6);
        audio.hit(event.amount >= 14);
      } else if (event.blocked > 0) {
        spawnDamageNumber(ui.particles, 222, 212, '🛡 BLOCKED', '#8fd8ef');
        audio.blockClang();
      }
    } else if (event.kind === 'block') {
      spawnDamageNumber(ui.particles, 222, 212, `🛡 +${event.amount}`, '#8fd8ef');
      audio.blockClang();
    } else if (event.kind === 'status') {
      spawnDamageNumber(ui.particles, pos.x, pos.y - 150, event.text, '#c9a0ff');
    } else if (event.kind === 'playerStatus') {
      spawnDamageNumber(ui.particles, 222, 182, event.text, '#c9a0ff');
    } else if (event.kind === 'death') {
      burstParticles(ui.particles, pos.x, pos.y - 30, '#9be7ff', 42, 260);
      spawnDamageNumber(ui.particles, pos.x, pos.y - 130, '☠ SLAIN', '#9be7ff', true);
      audio.enemyDeath();
    } else if (event.kind === 'cardPlayed') {
      audio.cardSnap();
    } else if (event.kind === 'power') {
      spawnDamageNumber(ui.particles, 222, 182, `✦ ${event.text}`, '#e6b3ff');
      audio.powerUp();
    } else if (event.kind === 'potion') {
      audio.heal();
    } else if (event.kind === 'newTurn') {
      audio.turnBell();
      audio.cardDraw();
    } else if (event.kind === 'summon') {
      showMessage(`🌀 ${event.text} joins the fight!`);
    }
  }
}

function afterCombatAction() {
  drainCombatEvents();
  const c = run.combat;
  ui.selectedCard = -1;
  ui.targeting = false;
  if (c && c.over && !pendingTransitionAt) {
    pendingTransitionAt = performance.now() + 1050;
  }
}

function resolvePendingTransition() {
  if (!pendingTransitionAt || performance.now() < pendingTransitionAt) return;
  pendingTransitionAt = 0;
  const c = run.combat;
  if (!c || !c.over) return;
  if (!c.won) {
    finishRun(run, false);
    screen = 'defeat';
    saveBestScore(run.finalScore);
    audio.defeat();
  } else if (c.nodeType === 'boss') {
    finishRun(run, true);
    screen = 'victory';
    saveBestScore(run.finalScore);
    audio.victory();
  } else {
    makeBattleReward(run);
    screen = 'reward';
    audio.coin();
  }
}

function tryPlayCard(handIndex, targetIndex = -1) {
  const c = run.combat;
  if (!c || c.over) return;
  const card = c.hand[handIndex];
  if (!card) return;
  if (!canPlayCard(run, handIndex)) {
    showMessage('⚡ Not enough Energy!');
    audio.error();
    return;
  }
  const def = cardDef(card);
  const livingCount = c.enemies.filter((e) => e.alive).length;
  if (def.target === 'enemy' && livingCount > 1 && targetIndex < 0 && ui.selectedCard !== handIndex) {
    ui.selectedCard = handIndex;
    ui.targeting = true;
    showMessage(`🎯 ${def.name} — click an enemy target`, 4);
    audio.cardDraw();
    return;
  }
  if (playCard(run, handIndex, targetIndex)) afterCombatAction();
}

function handleAction(action) {
  audio.unlock();
  const [verb, arg] = action.split(':');
  if (verb === 'startRun' || verb === 'newRun') { startNewRun(); return; }
  if (verb === 'node') {
    const node = run.map.nodesById[Number(arg)];
    if (node) {
      enterNode(run, node);
      screen = run.screen;
      ui.events = [];
      drainCombatEvents();
      if (screen === 'combat') {
        showMessage(node.type === 'boss' ? '☠ THE HOLLOW ADMIRAL' : node.type === 'elite' ? '👹 An elite blocks the stairs!' : '⚔ Read the intents. Mind the tide.', 2.8);
      }
      audio.cardDraw();
    }
    return;
  }
  if (verb === 'card') { tryPlayCard(Number(arg)); return; }
  if (verb === 'enemy') {
    if (ui.targeting && ui.selectedCard >= 0) tryPlayCard(ui.selectedCard, Number(arg));
    return;
  }
  if (verb === 'endTurn') {
    if (screen === 'combat' && run.combat && !run.combat.over) {
      endPlayerTurn(run);
      afterCombatAction();
    }
    return;
  }
  if (verb === 'potion') {
    if (screen === 'combat' && usePotion(run, Number(arg))) afterCombatAction();
    else if (screen !== 'combat') showMessage('🧴 Potions are for battle.');
    return;
  }
  if (verb === 'relic') { showMessage(relicTooltipText(arg), 3.2); return; }
  if (verb === 'reward') { claimRewardCard(run, Number(arg)); screen = 'map'; audio.cardSnap(); return; }
  if (verb === 'skipReward') { claimRewardCard(run, -1); screen = 'map'; return; }
  if (verb === 'treasureContinue') { run.reward = null; screen = 'map'; return; }
  if (verb === 'shopCard') { if (buyShopCard(run, Number(arg))) audio.coin(); else audio.error(); return; }
  if (verb === 'shopRelic') { if (buyShopRelic(run)) { audio.powerUp(); showMessage('🧭 Relic claimed!'); } return; }
  if (verb === 'shopPotion') { if (buyShopPotion(run)) audio.coin(); return; }
  if (verb === 'shopRemove') { ui.deckPick = 'remove'; return; }
  if (verb === 'leaveShop') { run.shop = null; screen = 'map'; return; }
  if (verb === 'restHeal') { const healed = restHeal(run); screen = 'map'; showMessage(`🛌 Rested. +${healed} HP`); audio.heal(); return; }
  if (verb === 'restUpgrade') { ui.deckPick = 'upgrade'; return; }
  if (verb === 'deckPick') {
    const index = Number(arg);
    if (ui.deckPick === 'upgrade') {
      if (restUpgrade(run, index)) { screen = 'map'; showMessage('🔨 Card upgraded!'); audio.powerUp(); }
    } else if (ui.deckPick === 'remove') {
      if (removeCardAtShop(run, index)) { showMessage('✂ Card removed from your deck.'); audio.coin(); }
    }
    ui.deckPick = null;
    return;
  }
  if (verb === 'deckPickCancel') { ui.deckPick = null; return; }
  if (verb === 'event') { chooseEventOption(run, Number(arg)); audio.coin(); return; }
  if (verb === 'eventContinue') { run.event = null; screen = 'map'; return; }
}

attachInput(canvas, {
  onMove(point) { ui.mouse = point; },
  onClick(point) {
    ui.mouse = point;
    const button = topmostButtonAt(ui.buttons, point);
    if (button) handleAction(button.action);
    else if (ui.targeting) { ui.targeting = false; ui.selectedCard = -1; }
  },
  onCardKey(index) { if (screen === 'combat') tryPlayCard(index); },
  onEndTurn() { if (screen === 'combat') handleAction('endTurn'); },
  onMute() { showMessage(audio.toggleMute() ? '🔇 Sound off' : '🔊 Sound on', 1.6); },
  onCancel() { ui.targeting = false; ui.selectedCard = -1; ui.deckPick = null; },
  onConfirm() {
    if (screen === 'title' || screen === 'victory' || screen === 'defeat') startNewRun();
  },
});

// A simple bot that plays whole runs: proves the loop end-to-end headlessly.
function runAutotest(seed) {
  const testRun = createRun(makeSeededRandom(seed), seed);
  let steps = 0;
  let guard = 0;
  while (guard++ < 4000) {
    steps++;
    if (testRun.screen === 'map') {
      const choices = reachableNextNodes(testRun.map, testRun.currentNodeId);
      if (!choices.length) break;
      const lowHp = testRun.hp < testRun.maxHp * 0.45;
      const sorted = choices.slice().sort((a, b) => {
        const rank = (n) => (lowHp && n.type === 'rest' ? 0 : n.type === 'battle' ? 1
          : n.type === 'event' ? 2 : n.type === 'treasure' ? 3 : n.type === 'shop' ? 4
          : n.type === 'rest' ? 5 : n.type === 'elite' ? 6 : 7);
        return rank(a) - rank(b);
      });
      enterNode(testRun, sorted[0]);
    } else if (testRun.screen === 'combat') {
      const c = testRun.combat;
      let played = true;
      let innerGuard = 0;
      while (played && !c.over && innerGuard++ < 30) {
        played = false;
        const order = c.hand.map((card, i) => i)
          .filter((i) => canPlayCard(testRun, i))
          .sort((a, b) => (cardDef(c.hand[b]).cost === 'X' ? 9 : cardDef(c.hand[b]).cost)
            - (cardDef(c.hand[a]).cost === 'X' ? 9 : cardDef(c.hand[a]).cost));
        if (order.length) {
          const target = c.enemies.filter((e) => e.alive)
            .sort((a, b) => a.hp - b.hp)[0];
          played = playCard(testRun, order[0], c.enemies.indexOf(target));
        }
      }
      testRun.events.length = 0;
      if (c.over) {
        if (!c.won) { finishRun(testRun, false); break; }
        if (c.nodeType === 'boss') { finishRun(testRun, true); break; }
        makeBattleReward(testRun);
      } else {
        endPlayerTurn(testRun);
        testRun.events.length = 0;
        if (c.over && !c.won) { finishRun(testRun, false); break; }
        if (c.over && c.won) {
          if (c.nodeType === 'boss') { finishRun(testRun, true); break; }
          makeBattleReward(testRun);
        }
      }
    } else if (testRun.screen === 'reward') {
      claimRewardCard(testRun, 0);
    } else if (testRun.screen === 'treasure') {
      testRun.reward = null;
      testRun.screen = 'map';
    } else if (testRun.screen === 'shop') {
      testRun.screen = 'map';
    } else if (testRun.screen === 'rest') {
      if (testRun.hp < testRun.maxHp * 0.75) restHeal(testRun);
      else {
        const idx = testRun.deck.findIndex((card) => !card.up);
        if (idx >= 0) restUpgrade(testRun, idx); else restHeal(testRun);
      }
    } else if (testRun.screen === 'event') {
      chooseEventOption(testRun, 0);
      testRun.event = null;
      testRun.screen = 'map';
    } else break;
  }
  return {
    seed, screen: testRun.screen, floor: testRun.floor, hp: testRun.hp,
    deckSize: testRun.deck.length, relics: testRun.relics.length,
    battlesWon: testRun.stats.battlesWon, turns: testRun.stats.turns,
    cardsPlayed: testRun.stats.cardsPlayed, damageDealt: testRun.stats.damageDealt,
    score: testRun.finalScore || 0, steps,
  };
}

if (params.get('autotest') === '1') {
  const result = runAutotest(baseSeed);
  const status = document.getElementById('status');
  status.textContent = JSON.stringify(result);
  document.title = `AUTOTEST ${JSON.stringify(result)}`;
  window.__wrecklight = { run, ui, autotest: result };
} else if (shotName) {
  stageShot(run, shotName);
  screen = run.screen;
  if (shotName === 'cover') {
    ui.hoverCard = 0;
    showMessage('🌊 Tide HIGH — FLOOD next turn!', 9999);
    spawnDamageNumber(ui.particles, 752, 212, '-12', '#ffd166', true);
    spawnDamageNumber(ui.particles, 222, 214, '🛡 +9', '#8fd8ef');
    burstParticles(ui.particles, 832, 268, '#ffd166', 20);
    burstParticles(ui.particles, 1088, 300, '#5fd4e6', 12);
    for (const f of ui.particles.floaters) { f.life = 1.05; f.maxLife = 1.15; }
  }
  if (shotName === 'boss') {
    ui.hoverCard = 0;
    showMessage('☠ THE HOLLOW ADMIRAL — FLOOD tide!', 9999);
    spawnDamageNumber(ui.particles, 782, 176, '-19', '#ff5964', true);
    burstParticles(ui.particles, 905, 290, '#ff8a5c', 24);
    for (const f of ui.particles.floaters) { f.life = 1.05; f.maxLife = 1.15; }
  }
  window.__wrecklight = { run, ui };
} else {
  window.__wrecklight = { run, ui };
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = frozen ? 2.35 : now / 1000;
  if (!frozen) {
    updateParticles(ui.particles, dt);
    ui.keeperFlash = Math.max(0, ui.keeperFlash - dt * 2.4);
    if (run.combat) {
      for (const enemy of run.combat.enemies) {
        enemy.flash = Math.max(0, enemy.flash - dt * 3);
        enemy.lunge = Math.max(0, enemy.lunge - dt * 2.2);
      }
    }
    if (ui.message && now > ui.messageUntil) ui.message = '';
    resolvePendingTransition();
    // hover from last frame's card buttons
    const hovered = topmostButtonAt(ui.buttons.filter((b) => b.action.startsWith('card:')), ui.mouse);
    ui.hoverCard = hovered ? Number(hovered.action.split(':')[1]) : -1;
    canvas.style.cursor = topmostButtonAt(ui.buttons, ui.mouse) ? 'pointer' : 'default';
  }
  ui.buttons = [];
  if (screen === 'title') drawTitleScreen(ctx, run, ui, t, bestScore);
  else if (screen === 'map') drawMapScreen(ctx, run, ui, t);
  else if (screen === 'combat') drawCombatScene(ctx, run, ui, t);
  else if (screen === 'reward' || screen === 'treasure') drawRewardScreen(ctx, run, ui, t, currentTideLevel(run));
  else if (screen === 'shop') drawShopScreen(ctx, run, ui, t);
  else if (screen === 'rest') drawRestScreen(ctx, run, ui, t);
  else if (screen === 'event') drawEventScreen(ctx, run, ui, t);
  else if (screen === 'victory') drawEndScreen(ctx, run, ui, t, true, bestScore);
  else if (screen === 'defeat') drawEndScreen(ctx, run, ui, t, false, bestScore);
  if (ui.deckPick) drawDeckPickOverlay(ctx, run, ui, t, ui.deckPick);
  if (ui.message && screen !== 'combat') {
    ctx.font = '800 18px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(ui.message).width + 44;
    ctx.fillStyle = 'rgba(8,14,30,0.9)';
    ctx.beginPath();
    ctx.roundRect(640 - w / 2, 664, w, 36, 18);
    ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText(ui.message, 640, 683);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
