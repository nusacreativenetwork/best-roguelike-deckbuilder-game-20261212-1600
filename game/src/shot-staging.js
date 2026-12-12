// shot-staging.js — deterministic screenshot states (?shot=cover|map|reward|boss).
// Each one builds a real mid-run state through the same engine the player uses:
// a drafted deck, relics on the belt, a walked map path, a live fight with
// intents up and the tide forecast showing — then freezes it for the camera.

import { makeCardInstance } from './card-catalog.js';
import { makeEnemyInstance } from './enemy-catalog.js';
import { startCombat } from './combat-engine.js';
import { grantRelic } from './shop-and-events.js';

function walkMapToFloor(run, targetFloor) {
  let node = run.map.floors[0][0];
  node.visited = true;
  while (node.floor < targetFloor) {
    node = run.map.nodesById[node.next[0]];
    node.visited = true;
  }
  run.currentNodeId = node.id;
  run.floor = node.floor;
  return node;
}

function setPiles(run, handIds, drawCount, discardCount, exhaustCount) {
  const c = run.combat;
  c.hand = handIds.map(([id, up]) => makeCardInstance(id, !!up));
  const filler = ['harpoon-jab', 'breakwater', 'lantern-flare', 'riptide-slash', 'douse',
    'net-throw', 'gaff-hook', 'salt-ward', 'ebb-knife', 'foghorn', 'brine-vial', 'foam-step'];
  c.drawPile = Array.from({ length: drawCount }, (_, i) => makeCardInstance(filler[i % filler.length]));
  c.discardPile = Array.from({ length: discardCount }, (_, i) => makeCardInstance(filler[(i + 3) % filler.length]));
  c.exhaustPile = Array.from({ length: exhaustCount }, () => makeCardInstance('moon-chart'));
}

// Cover: mid-fight on floor 6 — two enemies telegraphing different intents, a
// five-card hand mixing FLOOD and EBB, tide HIGH and rising to FLOOD next turn.
export function stageCoverShot(run) {
  walkMapToFloor(run, 6);
  run.deck.push(
    makeCardInstance('wave-crash'), makeCardInstance('salt-bolt'),
    makeCardInstance('ebb-knife'), makeCardInstance('anchor-drop', true),
    makeCardInstance('tidecaller'), makeCardInstance('douse'),
  );
  grantRelic(run, 'brass-compass');
  grantRelic(run, 'coral-charm');
  grantRelic(run, 'ember-wick');
  run.potions = ['storm-tonic', 'ember-flask'];
  run.gold = 137;
  run.hp = 54;
  startCombat(run, 'battle');
  const c = run.combat;
  const eel = makeEnemyInstance(run.rng, 'lantern-eel', 6);
  eel.hp = 21; eel.maxHp = 34;
  eel.statuses = { soaked: 3, burn: 2 };
  eel.intent = { kind: 'attack', dmg: 6, hits: 2 };
  const crab = makeEnemyInstance(run.rng, 'rust-crab', 6);
  crab.hp = 38; crab.maxHp = 52; crab.block = 6;
  crab.statuses = { vulnerable: 2 };
  crab.intent = { kind: 'defend', block: 12 };
  c.enemies = [eel, crab];
  c.turn = 3;
  c.energy = 3; c.maxEnergy = 3;
  c.block = 9;
  c.statuses = { strength: 1 };
  c.powers = ['tidecaller'];
  c.tideForecast = [1, 2, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 2];
  setPiles(run, [
    ['riptide-slash'], ['ebb-knife'], ['breakwater', true], ['salt-bolt'], ['wave-crash'],
  ], 9, 4, 1);
  run.screen = 'combat';
  return run;
}

// Map: five floors walked (gold path), next rooms glowing, boss labelled on top.
export function stageMapShot(run) {
  walkMapToFloor(run, 5);
  run.deck.push(makeCardInstance('wave-crash'), makeCardInstance('salt-ward'), makeCardInstance('undertow'));
  grantRelic(run, 'brass-compass');
  grantRelic(run, 'drowned-coin');
  run.gold = 112;
  run.hp = 58;
  run.screen = 'map';
  return run;
}

// Reward: the 1-of-3 draft after a win, with gold, a fresh relic and a potion.
export function stageRewardShot(run) {
  walkMapToFloor(run, 7);
  run.deck.push(
    makeCardInstance('wave-crash'), makeCardInstance('salt-bolt'),
    makeCardInstance('ebb-knife'), makeCardInstance('tidecaller'),
  );
  grantRelic(run, 'ember-wick');
  grantRelic(run, 'coral-charm');
  run.potions = ['healing-draught', 'storm-tonic'];
  run.gold = 164;
  run.hp = 49;
  run.reward = {
    kind: 'battle', gold: 28, relicId: 'ember-wick', potionId: 'storm-tonic', elite: false,
    choices: [
      makeCardInstance('high-water-hammer'),
      makeCardInstance('whirlpool'),
      makeCardInstance('keeper-oath'),
    ],
  };
  run.screen = 'reward';
  return run;
}

// Boss: floor 15, the Hollow Admiral charging a double hit at FLOOD tide,
// the keeper holding an upgraded rare hand.
export function stageBossShot(run) {
  walkMapToFloor(run, 15);
  run.deck.push(
    makeCardInstance('lighthouse-beam', true), makeCardInstance('high-water-hammer'),
    makeCardInstance('storm-surge'), makeCardInstance('deep-current'),
    makeCardInstance('tidecaller'), makeCardInstance('anchor-drop', true),
    makeCardInstance('salt-ward', true), makeCardInstance('wave-crash'),
  );
  grantRelic(run, 'salt-heart');
  grantRelic(run, 'storm-glass');
  grantRelic(run, 'tide-pearl');
  grantRelic(run, 'iron-anchor');
  grantRelic(run, 'chart-of-teeth');
  run.potions = ['healing-draught', 'storm-tonic', 'ember-flask'];
  run.gold = 203;
  run.hp = 61;
  startCombat(run, 'boss');
  const c = run.combat;
  const admiral = c.enemies[0];
  admiral.hp = 132; admiral.maxHp = 188;
  admiral.statuses = { burn: 3, vulnerable: 1, strength: 2 };
  admiral.intent = { kind: 'attack', dmg: 14, hits: 2 };
  c.turn = 4;
  c.energy = 4; c.maxEnergy = 4;
  c.block = 12;
  c.statuses = { strength: 2, dexterity: 1 };
  c.powers = ['tidecaller', 'thorns'];
  c.tideForecast = [1, 2, 3, 3, 2, 1, 0, 1, 2, 3, 3, 2, 1, 0, 1, 2];
  setPiles(run, [
    ['lighthouse-beam', true], ['high-water-hammer'], ['salt-ward', true],
    ['deep-current'], ['storm-surge'],
  ], 11, 6, 2);
  run.screen = 'combat';
  return run;
}

export function stageShot(run, shotName) {
  if (shotName === 'cover') return stageCoverShot(run);
  if (shotName === 'map') return stageMapShot(run);
  if (shotName === 'reward') return stageRewardShot(run);
  if (shotName === 'boss') return stageBossShot(run);
  return run;
}
