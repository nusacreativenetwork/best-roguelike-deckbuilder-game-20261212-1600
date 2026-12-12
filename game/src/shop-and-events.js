// shop-and-events.js — everything between the fights: card rewards, the wreck
// shop, rest sites, strange events and treasure. Each returns the run to the map.

import { makeCardInstance, rollCardRewards, cardDef } from './card-catalog.js';
import { rollRelic, rollPotion, RELIC_BY_ID } from './relic-catalog.js';
import { startCombat, hasRelic, scoreForRun } from './combat-engine.js';
import { TOTAL_FLOORS } from './run-map-generator.js';

export function enterNode(run, node) {
  node.visited = true;
  run.currentNodeId = node.id;
  run.floor = node.floor;
  run.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shop = makeShopStock(run);
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = rollEvent(run);
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    const relicId = rollRelic(run.rng, run.relics);
    const gold = run.rng.int(35, 60);
    run.gold += gold;
    run.stats.goldEarned += gold;
    if (relicId) grantRelic(run, relicId);
    run.reward = { kind: 'treasure', gold, relicId, choices: [] };
    run.screen = 'treasure';
  }
  return run.screen;
}

export function grantRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return false;
  run.relics.push(relicId);
  if (relicId === 'salt-heart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return true;
}

// Called when a combat is won: gold, a 1-of-3 card draft, maybe a relic / potion.
export function makeBattleReward(run) {
  const c = run.combat;
  const base = c.nodeType === 'boss' ? 0 : c.nodeType === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 34);
  const gold = Math.round(base * (hasRelic(run, 'drowned-coin') ? 1.4 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relicId = (c.nodeType === 'elite' || run.rng.chance(0.12))
    ? rollRelic(run.rng, run.relics) : null;
  if (relicId) grantRelic(run, relicId);
  let potionId = null;
  if (run.potions.length < 3 && run.rng.chance(0.5)) {
    potionId = rollPotion(run.rng);
    run.potions.push(potionId);
  }
  run.reward = {
    kind: 'battle', gold, relicId, potionId,
    choices: rollCardRewards(run.rng, 3).map((id) => makeCardInstance(id)),
    elite: c.nodeType === 'elite',
  };
  run.screen = 'reward';
  return run.reward;
}

export function claimRewardCard(run, choiceIndex) {
  const reward = run.reward;
  if (reward && reward.choices[choiceIndex]) run.deck.push(reward.choices[choiceIndex]);
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}

export function makeShopStock(run) {
  const rng = run.rng;
  const discount = hasRelic(run, 'keepers-key') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = rollCardRewards(rng, 4).map((id) => ({
    card: makeCardInstance(id),
    price: price(cardDef(makeCardInstance(id)).rarity === 'rare' ? 150
      : cardDef(makeCardInstance(id)).rarity === 'uncommon' ? 85 : 50),
    sold: false,
  }));
  const relicId = rollRelic(rng, run.relics);
  return {
    cards,
    relic: relicId ? { id: relicId, price: price(160), sold: false } : null,
    potion: { id: rollPotion(rng), price: price(45), sold: false },
    removePrice: price(75),
    removed: false,
  };
}

export function buyShopCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.card);
  return true;
}
export function buyShopRelic(run) {
  const item = run.shop?.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  grantRelic(run, item.id);
  return true;
}
export function buyShopPotion(run) {
  const item = run.shop?.potion;
  if (!item || item.sold || run.gold < item.price || run.potions.length >= 3) return false;
  run.gold -= item.price;
  item.sold = true;
  run.potions.push(item.id);
  return true;
}
export function removeCardAtShop(run, deckIndex) {
  const shop = run.shop;
  if (!shop || shop.removed || run.gold < shop.removePrice || !run.deck[deckIndex]) return false;
  run.gold -= shop.removePrice;
  shop.removed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.4);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.screen = 'map';
  return amount;
}
export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || card.up) return false;
  card.up = true;
  run.screen = 'map';
  return true;
}

export const EVENT_DEFS = [
  {
    id: 'singing-wreck', title: 'The Singing Wreck',
    text: 'A beached brig hums a hymn in the fog. Something glitters in its hold — and something breathes.',
    choices: [
      { label: 'Climb inside (−8 HP, gain a Relic)', apply(run) {
        run.hp = Math.max(1, run.hp - 8);
        const relicId = rollRelic(run.rng, run.relics);
        if (relicId) grantRelic(run, relicId);
        return relicId ? `You found the ${RELIC_BY_ID[relicId].name}.` : 'The hold was empty.';
      } },
      { label: 'Salvage the rigging (+45 gold)', apply(run) {
        run.gold += 45; run.stats.goldEarned += 45;
        return 'Good rope sells well, even drowned.';
      } },
      { label: 'Walk away', apply() { return 'The hymn fades behind you.'; } },
    ],
  },
  {
    id: 'tide-shrine', title: 'Shrine of the Turning Tide',
    text: 'A stone basin fills and empties with the sea. An offering bowl waits, carved with waves.',
    choices: [
      { label: 'Offer 40 gold (upgrade 2 random cards)', apply(run) {
        if (run.gold < 40) return 'You cannot afford the offering.';
        run.gold -= 40;
        const upgradable = run.rng.shuffle(run.deck.filter((c) => !c.up));
        upgradable.slice(0, 2).forEach((c) => { c.up = true; });
        return 'The tide blesses your deck.';
      } },
      { label: 'Drink from the basin (heal 14)', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 14);
        return 'Salt, iron, and sudden strength.';
      } },
      { label: 'Leave it be', apply() { return 'Some shrines prefer silence.'; } },
    ],
  },
  {
    id: 'drowned-gambler', title: 'The Drowned Gambler',
    text: '"One cast of the bone dice, keeper. The sea always pays its debts."',
    choices: [
      { label: 'Wager 30 gold (50%: win 90)', apply(run) {
        if (run.gold < 30) return 'You cannot cover the wager.';
        run.gold -= 30;
        if (run.rng.chance(0.5)) { run.gold += 90; run.stats.goldEarned += 90; return 'The dice love you tonight. +90 gold!'; }
        return 'The dice sink without a ripple.';
      } },
      { label: 'Take his spare potion instead', apply(run) {
        if (run.potions.length >= 3) return 'Your belt is full.';
        run.potions.push(rollPotion(run.rng));
        return 'He shrugs and hands it over.';
      } },
      { label: 'Refuse the game', apply() { return '"Coward," he laughs, and dissolves.'; } },
    ],
  },
  {
    id: 'lantern-moth', title: 'A Moth the Size of a Sail',
    text: 'It circles your lantern, dusting gold from its wings. It seems to be waiting for a gift.',
    choices: [
      { label: 'Give it a card (remove a random card, heal 20)', apply(run) {
        if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
        run.hp = Math.min(run.maxHp, run.hp + 20);
        return 'It eats the card and glows warmly.';
      } },
      { label: 'Follow it (+1 random upgraded card)', apply(run) {
        const [id] = rollCardRewards(run.rng, 1);
        run.deck.push(makeCardInstance(id, true));
        return 'It leads you to a cache in the rocks.';
      } },
    ],
  },
];

export function rollEvent(run) {
  const def = run.rng.pick(EVENT_DEFS);
  return { def, resolvedText: null };
}
export function chooseEventOption(run, index) {
  const event = run.event;
  if (!event || event.resolvedText !== null) return null;
  const choice = event.def.choices[index];
  if (!choice) return null;
  event.resolvedText = choice.apply(run);
  return event.resolvedText;
}

export function finishRun(run, victory) {
  run.screen = victory ? 'victory' : 'defeat';
  run.finalScore = scoreForRun(run, victory);
  return run.finalScore;
}
export { TOTAL_FLOORS };
