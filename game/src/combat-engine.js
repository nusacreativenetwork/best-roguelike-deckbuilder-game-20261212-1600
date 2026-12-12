// combat-engine.js — the heart of Wrecklight: turn-based card combat against
// telegraphed enemy intents, driven by the tide forecast. Pure logic, no DOM:
// the renderer reads state and the event log; Node tests drive it headlessly.

import { makeCardInstance, cardDef, cardCost, cardDamageAt, cardBlockAt, scaledValue, STARTER_DECK_IDS } from './card-catalog.js';
import { makeEnemyInstance, rollEnemyIntent, enemyPoolForFloor, ELITE_CATALOG, BOSS_DEF } from './enemy-catalog.js';
import { makeTideForecast, tideLevelAt } from './tide-system.js';
import { generateRunMap, reachableNextNodes, TOTAL_FLOORS } from './run-map-generator.js';

export function createRun(rng, seed) {
  return {
    seed, rng, screen: 'map', floor: 0, currentNodeId: null,
    map: generateRunMap(rng),
    hp: 80, maxHp: 80, gold: 60,
    deck: STARTER_DECK_IDS.map((id) => makeCardInstance(id)),
    relics: [], potions: ['healing-draught'],
    combat: null, reward: null, shop: null, event: null, message: '',
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, battlesWon: 0, goldEarned: 0 },
    events: [], // renderer feed: {kind, enemyIndex, amount, text}
  };
}

export function hasRelic(run, relicId) { return run.relics.includes(relicId); }
export function currentTideLevel(run) {
  const c = run.combat;
  return c ? tideLevelAt(c.tideForecast, c.turn) : 1;
}

function emit(run, event) { run.events.push(event); }

export function startCombat(run, nodeType) {
  const rng = run.rng;
  const floor = run.floor;
  let enemyIds;
  if (nodeType === 'boss') enemyIds = [BOSS_DEF.id];
  else if (nodeType === 'elite') enemyIds = [rng.pick(ELITE_CATALOG).id];
  else {
    const pool = enemyPoolForFloor(floor);
    const count = floor <= 1 ? 1 : rng.weighted([[1, 4], [2, 5], [3, floor >= 7 ? 1 : 0]]);
    enemyIds = Array.from({ length: count }, () => rng.pick(pool));
  }
  const enemies = enemyIds.map((id) => makeEnemyInstance(rng, id, floor));
  run.combat = {
    nodeType, enemies, turn: 1, energy: 3, maxEnergy: 3, block: 0,
    drawPile: rng.shuffle(run.deck.slice()), hand: [], discardPile: [], exhaustPile: [],
    powers: [], statuses: {}, tideForecast: makeTideForecast(rng),
    firstAttackDone: false, over: false, won: false,
  };
  if (hasRelic(run, 'coral-charm')) run.combat.block += 8;
  for (const enemy of enemies) rollEnemyIntent(rng, enemy, floor);
  beginPlayerTurn(run, true);
  run.screen = 'combat';
  return run.combat;
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
      emit(run, { kind: 'shuffle' });
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discardPile.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(run, firstTurn = false) {
  const c = run.combat;
  const tide = currentTideLevel(run);
  c.energy = c.maxEnergy
    + (hasRelic(run, 'storm-glass') && tide === 3 ? 1 : 0)
    + (hasRelic(run, 'tide-pearl') && c.turn % 3 === 0 ? 1 : 0);
  if (c.powers.includes('tidecaller')) c.block += tide;
  if (c.powers.includes('plated')) c.block += 3 + (c.platedUp ? 2 : 0);
  const drawCount = 5 + (firstTurn && hasRelic(run, 'brass-compass') ? 1 : 0);
  drawCards(run, drawCount);
}

function applyStatusToEnemy(run, enemy, status, amount) {
  let amt = amount;
  if (status === 'burn' && hasRelic(run, 'ember-wick')) amt += 1;
  enemy.statuses[status] = (enemy.statuses[status] || 0) + amt;
  emit(run, { kind: 'status', enemyIndex: run.combat.enemies.indexOf(enemy), text: `${status.toUpperCase()} +${amt}` });
}

export function damageEnemy(run, enemy, rawAmount, opts = {}) {
  if (!enemy.alive) return 0;
  let amount = rawAmount;
  if ((enemy.statuses.vulnerable || 0) > 0) amount = Math.floor(amount * 1.5);
  if ((enemy.elite || enemy.boss) && hasRelic(run, 'chart-of-teeth')) amount = Math.floor(amount * 1.25);
  let hpLoss = amount;
  if (!opts.pierce && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    hpLoss = amount - absorbed;
  }
  enemy.hp = Math.max(0, enemy.hp - hpLoss);
  enemy.flash = 1;
  run.stats.damageDealt += hpLoss;
  emit(run, { kind: 'damage', enemyIndex: run.combat.enemies.indexOf(enemy), amount: hpLoss, blocked: amount - hpLoss });
  if (enemy.hp <= 0) {
    enemy.alive = false;
    emit(run, { kind: 'death', enemyIndex: run.combat.enemies.indexOf(enemy), text: enemy.name });
  }
  return hpLoss;
}

export function damagePlayer(run, rawAmount, sourceEnemy = null) {
  const c = run.combat;
  let amount = rawAmount;
  if (sourceEnemy && (sourceEnemy.statuses.weak || 0) > 0) amount = Math.floor(amount * 0.75);
  if ((c.statuses.vulnerable || 0) > 0) amount = Math.floor(amount * 1.5);
  const absorbed = Math.min(c.block, amount);
  c.block -= absorbed;
  const hpLoss = amount - absorbed;
  run.hp = Math.max(0, run.hp - hpLoss);
  emit(run, { kind: 'playerDamage', amount: hpLoss, blocked: absorbed });
  if (sourceEnemy && c.powers.includes('thorns') && sourceEnemy.alive) {
    damageEnemy(run, sourceEnemy, 3 + (c.thornsUp ? 2 : 0));
  }
  return hpLoss;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return;
  if (run.hp <= 0) { c.over = true; c.won = false; run.screen = 'defeat'; return; }
  if (c.enemies.every((e) => !e.alive)) {
    c.over = true; c.won = true;
    run.stats.battlesWon++;
    if (hasRelic(run, 'lantern-oil')) run.hp = Math.min(run.maxHp, run.hp + 3);
  }
}

export function canPlayCard(run, handIndex) {
  const c = run.combat;
  if (!c || c.over) return false;
  const card = c.hand[handIndex];
  if (!card) return false;
  const cost = cardCost(card);
  return cost === 'X' ? c.energy > 0 : c.energy >= cost;
}

// Plays a card. targetIndex picks the enemy for single-target cards (defaults to
// the first living enemy). Returns true when the card was played.
export function playCard(run, handIndex, targetIndex = -1) {
  const c = run.combat;
  if (!canPlayCard(run, handIndex)) return false;
  const card = c.hand[handIndex];
  const def = cardDef(card);
  const tide = currentTideLevel(run);
  const living = c.enemies.filter((e) => e.alive);
  let target = c.enemies[targetIndex];
  if (!target || !target.alive) target = living[0];
  const cost = cardCost(card);
  const energySpent = cost === 'X' ? c.energy : cost;
  c.energy -= energySpent;
  c.hand.splice(handIndex, 1);
  run.stats.cardsPlayed++;
  emit(run, { kind: 'cardPlayed', text: def.name });

  const strength = c.statuses.strength || 0;
  const dexterity = c.statuses.dexterity || 0;
  const targets = def.target === 'all' ? living : target ? [target] : [];

  if (def.dmg || def.dmgPerEnergy) {
    let base = def.dmgPerEnergy
      ? scaledValue(def.dmgPerEnergy, card.up) * energySpent + (def.tide === 'flood' ? tide : 0)
      : cardDamageAt(card, tide, strength);
    if (!c.firstAttackDone && hasRelic(run, 'gull-feather')) base += 5;
    c.firstAttackDone = true;
    for (const enemy of targets) {
      let dmg = base;
      if (def.soakedBonus && (enemy.statuses.soaked || 0) > 0) dmg += scaledValue(def.soakedBonus, card.up);
      damageEnemy(run, enemy, dmg, { pierce: def.pierce });
    }
  }
  for (const enemy of targets) {
    for (const [status, amt] of Object.entries(def.apply || {})) {
      if (enemy.alive) applyStatusToEnemy(run, enemy, status, amt + (card.up ? 1 : 0));
    }
  }
  for (const enemy of living) {
    for (const [status, amt] of Object.entries(def.applyAll || {})) {
      if (enemy.alive) applyStatusToEnemy(run, enemy, status, amt + (card.up ? 1 : 0));
    }
  }
  if (def.block) {
    c.block += cardBlockAt(card, tide, dexterity);
    emit(run, { kind: 'block', amount: cardBlockAt(card, tide, dexterity) });
  }
  for (const [status, amt] of Object.entries(def.self || {})) {
    c.statuses[status] = (c.statuses[status] || 0) + amt + (card.up ? 1 : 0);
  }
  if (def.power) {
    c.powers.push(def.power);
    if (def.power === 'plated' && card.up) c.platedUp = true;
    if (def.power === 'thorns' && card.up) c.thornsUp = true;
    emit(run, { kind: 'power', text: def.name });
  }
  if (def.energy) c.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal + (card.up ? 3 : 0));
  if (def.draw) drawCards(run, def.draw);

  if (def.type === 'power') { /* powers stay in play, leave the piles */ }
  else if (def.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);

  checkCombatEnd(run);
  return true;
}

export function usePotion(run, slotIndex) {
  const potionId = run.potions[slotIndex];
  if (!potionId || !run.combat || run.combat.over) return false;
  const c = run.combat;
  run.potions.splice(slotIndex, 1);
  if (potionId === 'healing-draught') run.hp = Math.min(run.maxHp, run.hp + 18);
  else if (potionId === 'storm-tonic') { c.energy += 2; drawCards(run, 2); }
  else if (potionId === 'iron-tonic') c.block += 16;
  else if (potionId === 'ember-flask') {
    for (const enemy of c.enemies.filter((e) => e.alive)) {
      damageEnemy(run, enemy, 12);
      if (enemy.alive) applyStatusToEnemy(run, enemy, 'burn', 2);
    }
  }
  emit(run, { kind: 'potion', text: potionId });
  checkCombatEnd(run);
  return true;
}

function tickEnemyDamageOverTime(run, enemy) {
  const s = enemy.statuses;
  if ((s.burn || 0) > 0) {
    // Steam scald: a Soaked enemy's Burn flares hotter, then dries out.
    const steam = (s.soaked || 0) > 0 ? s.soaked : 0;
    damageEnemy(run, enemy, s.burn + steam, { pierce: true });
    s.burn = Math.max(0, s.burn - 1);
    if (steam) s.soaked = Math.max(0, s.soaked - 1);
  }
  if (enemy.alive && (s.brine || 0) > 0) {
    damageEnemy(run, enemy, s.brine, { pierce: true });
    s.brine = Math.max(0, s.brine - 1);
  }
}

function decayStatuses(statuses) {
  for (const key of ['weak', 'vulnerable', 'soaked']) {
    if (statuses[key] > 0) statuses[key]--;
  }
}

function executeEnemyIntent(run, enemy) {
  const c = run.combat;
  const it = enemy.intent;
  if (!it || !enemy.alive) return;
  enemy.lunge = 1;
  if (it.kind === 'attack') {
    const perHit = it.dmg + (enemy.statuses.strength || 0);
    for (let i = 0; i < (it.hits || 1); i++) {
      if (run.hp <= 0) break;
      damagePlayer(run, perHit, enemy);
    }
  } else if (it.kind === 'defend') {
    enemy.block += it.block;
    emit(run, { kind: 'enemyBlock', enemyIndex: c.enemies.indexOf(enemy), amount: it.block });
  } else if (it.kind === 'buff') {
    enemy.statuses.strength = (enemy.statuses.strength || 0) + it.amt;
    emit(run, { kind: 'status', enemyIndex: c.enemies.indexOf(enemy), text: `STR +${it.amt}` });
  } else if (it.kind === 'debuff') {
    c.statuses[it.status] = (c.statuses[it.status] || 0) + it.amt;
    emit(run, { kind: 'playerStatus', text: `${it.status.toUpperCase()} +${it.amt}` });
  } else if (it.kind === 'charge') {
    enemy.charged = it.dmg;
    emit(run, { kind: 'status', enemyIndex: c.enemies.indexOf(enemy), text: 'CHARGED!' });
  } else if (it.kind === 'summon') {
    if (c.enemies.length < 3) {
      const minion = makeEnemyInstance(run.rng, it.summonId, run.floor);
      rollEnemyIntent(run.rng, minion, run.floor);
      c.enemies.push(minion);
      emit(run, { kind: 'summon', text: minion.name });
    }
  }
}

// Ends the player turn: discard (Retain stays), enemies act on their intents,
// damage-over-time ticks, the tide turns, and a fresh hand is drawn.
export function endPlayerTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  run.stats.turns++;
  const kept = [];
  for (const card of c.hand) {
    if (cardDef(card).retain) kept.push(card);
    else c.discardPile.push(card);
  }
  c.hand = kept;

  for (const enemy of c.enemies) {
    if (!enemy.alive) continue;
    enemy.block = 0; // last turn's guard expires as its own turn begins
    tickEnemyDamageOverTime(run, enemy);
    checkCombatEnd(run);
    if (c.over) return;
    executeEnemyIntent(run, enemy);
    checkCombatEnd(run);
    if (c.over) return;
    decayStatuses(enemy.statuses);
  }
  // The keeper's own brine stings at turn's end.
  if ((c.statuses.brine || 0) > 0) {
    run.hp = Math.max(0, run.hp - c.statuses.brine);
    emit(run, { kind: 'playerDamage', amount: c.statuses.brine, blocked: 0 });
    c.statuses.brine = Math.max(0, c.statuses.brine - 1);
    checkCombatEnd(run);
    if (c.over) return;
  }
  decayStatuses(c.statuses);
  c.block = hasRelic(run, 'iron-anchor') ? Math.floor(c.block / 2) : 0;
  c.turn++;
  for (const enemy of c.enemies) if (enemy.alive) rollEnemyIntent(run.rng, enemy, run.floor);
  beginPlayerTurn(run);
  emit(run, { kind: 'newTurn', amount: c.turn });
}

export function scoreForRun(run, victory) {
  return Math.round(
    run.floor * 120 + run.stats.battlesWon * 90 + run.stats.damageDealt
    + run.gold * 2 + (victory ? 1500 + run.hp * 10 : 0),
  );
}

export { reachableNextNodes, TOTAL_FLOORS };
