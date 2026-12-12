// card-catalog.js — every card the keeper can draft: attacks, skills and powers,
// each tagged FLOOD (stronger at high tide), EBB (stronger at low tide) or ANCHOR
// (steady at any water). Effects are plain data; combat-engine.js resolves them.

import { tideBonusFor, tideTagLabel } from './tide-system.js';

// fields: dmg, hits, block, draw, energy, heal, pierce, exhaust, retain, ethereal,
// apply: {status: stacks} on the target, applyAll, self: {status: stacks},
// soakedBonus: extra damage vs a Soaked enemy, power: persistent flag id.
export const CARD_CATALOG = [
  { id: 'harpoon-jab', name: 'Harpoon Jab', cost: 1, type: 'attack', rarity: 'starter', tide: 'anchor', icon: '🔱', hue: 18, dmg: 7, target: 'enemy' },
  { id: 'breakwater', name: 'Breakwater', cost: 1, type: 'skill', rarity: 'starter', tide: 'anchor', icon: '🧱', hue: 210, block: 6, target: 'self' },
  { id: 'lantern-flare', name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'starter', tide: 'anchor', icon: '🏮', hue: 38, dmg: 5, apply: { burn: 2 }, target: 'enemy' },
  { id: 'riptide-slash', name: 'Riptide Slash', cost: 1, type: 'attack', rarity: 'common', tide: 'flood', tidePer: 2, icon: '🌊', hue: 195, dmg: 5, target: 'enemy' },
  { id: 'ebb-knife', name: 'Ebb Knife', cost: 0, type: 'attack', rarity: 'common', tide: 'ebb', tidePer: 2, icon: '🗡️', hue: 265, dmg: 4, target: 'enemy' },
  { id: 'salt-bolt', name: 'Salt Bolt', cost: 1, type: 'attack', rarity: 'common', tide: 'anchor', icon: '⚡', hue: 48, dmg: 7, soakedBonus: 5, target: 'enemy' },
  { id: 'douse', name: 'Douse', cost: 1, type: 'skill', rarity: 'common', tide: 'flood', tidePer: 1, icon: '🪣', hue: 200, block: 4, apply: { soaked: 3 }, target: 'enemy' },
  { id: 'lamp-oil', name: 'Lamp Oil', cost: 1, type: 'skill', rarity: 'common', tide: 'anchor', icon: '🛢️', hue: 28, apply: { burn: 4 }, target: 'enemy' },
  { id: 'anchor-drop', name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', tide: 'anchor', icon: '⚓', hue: 220, dmg: 13, block: 4, target: 'enemy' },
  { id: 'wave-crash', name: 'Wave Crash', cost: 2, type: 'attack', rarity: 'uncommon', tide: 'flood', tidePer: 2, icon: '🌊', hue: 190, dmg: 8, target: 'all' },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'attack', rarity: 'common', tide: 'ebb', tidePer: 2, icon: '🌀', hue: 250, dmg: 6, apply: { weak: 1 }, target: 'enemy' },
  { id: 'foghorn', name: 'Foghorn Blast', cost: 1, type: 'skill', rarity: 'common', tide: 'anchor', icon: '📯', hue: 160, applyAll: { weak: 2 }, target: 'all' },
  { id: 'net-throw', name: 'Net Throw', cost: 1, type: 'attack', rarity: 'common', tide: 'anchor', icon: '🕸️', hue: 120, dmg: 3, apply: { vulnerable: 2 }, target: 'enemy' },
  { id: 'gaff-hook', name: 'Gaff Hook', cost: 1, type: 'attack', rarity: 'common', tide: 'anchor', icon: '🪝', hue: 15, dmg: 8, draw: 1, target: 'enemy' },
  { id: 'bilge-pump', name: 'Bilge Pump', cost: 1, type: 'skill', rarity: 'common', tide: 'anchor', icon: '🔧', hue: 140, block: 7, heal: 2, target: 'self' },
  { id: 'brine-vial', name: 'Brine Vial', cost: 1, type: 'skill', rarity: 'common', tide: 'anchor', icon: '🧪', hue: 95, apply: { brine: 4 }, target: 'enemy' },
  { id: 'moon-chart', name: 'Moon Chart', cost: 0, type: 'skill', rarity: 'uncommon', tide: 'anchor', icon: '🌙', hue: 230, draw: 2, exhaust: true, target: 'self' },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', tide: 'anchor', icon: '🍞', hue: 80, heal: 7, exhaust: true, target: 'self' },
  { id: 'wreck-chain', name: 'Wreck Chain', cost: 2, type: 'attack', rarity: 'uncommon', tide: 'anchor', icon: '⛓️', hue: 0, dmg: 11, apply: { vulnerable: 2 }, target: 'enemy' },
  { id: 'foam-step', name: 'Foam Step', cost: 0, type: 'skill', rarity: 'common', tide: 'ebb', tidePer: 1, icon: '🫧', hue: 185, block: 3, draw: 1, retain: true, target: 'self' },
  { id: 'tide-bell', name: 'Tide Bell', cost: 1, type: 'skill', rarity: 'uncommon', tide: 'anchor', icon: '🔔', hue: 45, energy: 1, draw: 1, target: 'self' },
  { id: 'salt-ward', name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'common', tide: 'anchor', icon: '🛡️', hue: 205, block: 9, retain: true, target: 'self' },
  { id: 'shatter-shell', name: 'Shatter Shell', cost: 1, type: 'attack', rarity: 'uncommon', tide: 'anchor', icon: '🐚', hue: 320, dmg: 6, pierce: true, target: 'enemy' },
  { id: 'ember-net', name: 'Ember Net', cost: 1, type: 'attack', rarity: 'uncommon', tide: 'anchor', icon: '🔥', hue: 22, dmg: 4, applyAll: { burn: 2 }, target: 'all' },
  { id: 'whirlpool', name: 'Whirlpool', cost: 2, type: 'skill', rarity: 'uncommon', tide: 'flood', tidePer: 1, icon: '🌪️', hue: 200, applyAll: { soaked: 3, weak: 1 }, target: 'all' },
  { id: 'low-water-lunge', name: 'Low-Water Lunge', cost: 1, type: 'attack', rarity: 'uncommon', tide: 'ebb', tidePer: 3, icon: '🦀', hue: 275, dmg: 6, target: 'enemy' },
  { id: 'high-water-hammer', name: 'High-Water Hammer', cost: 2, type: 'attack', rarity: 'rare', tide: 'flood', tidePer: 3, icon: '🔨', hue: 195, dmg: 10, target: 'enemy' },
  { id: 'deep-current', name: 'Deep Current', cost: 'X', type: 'attack', rarity: 'rare', tide: 'flood', tidePer: 1, icon: '🐙', hue: 240, dmgPerEnergy: 4, target: 'enemy' },
  { id: 'lighthouse-beam', name: 'Lighthouse Beam', cost: 3, type: 'attack', rarity: 'rare', tide: 'anchor', icon: '🔦', hue: 50, dmg: 19, apply: { burn: 3 }, target: 'enemy' },
  { id: 'storm-surge', name: 'Storm Surge', cost: 3, type: 'attack', rarity: 'rare', tide: 'flood', tidePer: 2, icon: '⛈️', hue: 215, dmg: 13, applyAll: { soaked: 2 }, target: 'all' },
  { id: 'drowned-prayer', name: 'Drowned Prayer', cost: 2, type: 'skill', rarity: 'rare', tide: 'anchor', icon: '🕯️', hue: 55, block: 14, heal: 4, exhaust: true, target: 'self' },
  { id: 'tidecaller', name: 'Tidecaller', cost: 1, type: 'power', rarity: 'uncommon', tide: 'flood', icon: '🐚', hue: 185, power: 'tidecaller', target: 'self' },
  { id: 'gale-mantle', name: 'Gale Mantle', cost: 1, type: 'power', rarity: 'uncommon', tide: 'anchor', icon: '🧥', hue: 150, power: 'dexterity', self: { dexterity: 2 }, target: 'self' },
  { id: 'barnacle-armor', name: 'Barnacle Armor', cost: 2, type: 'power', rarity: 'uncommon', tide: 'anchor', icon: '🦪', hue: 100, power: 'plated', target: 'self' },
  { id: 'coral-spikes', name: 'Coral Spikes', cost: 1, type: 'power', rarity: 'common', tide: 'anchor', icon: '🪸', hue: 340, power: 'thorns', target: 'self' },
  { id: 'keeper-oath', name: "Keeper's Oath", cost: 1, type: 'power', rarity: 'rare', tide: 'anchor', icon: '✨', hue: 45, power: 'oath', self: { strength: 1, dexterity: 1 }, target: 'self' },
  { id: 'storm-lantern', name: 'Storm Lantern', cost: 2, type: 'power', rarity: 'rare', tide: 'anchor', icon: '⚡', hue: 42, power: 'strength', self: { strength: 2 }, target: 'self' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_CATALOG.map((c) => [c.id, c]));
export const STARTER_DECK_IDS = [
  'harpoon-jab', 'harpoon-jab', 'harpoon-jab', 'harpoon-jab',
  'breakwater', 'breakwater', 'breakwater', 'breakwater',
  'lantern-flare', 'riptide-slash',
];
export const DRAFTABLE_CARDS = CARD_CATALOG.filter((c) => c.rarity !== 'starter');

let uidCounter = 1;
export function makeCardInstance(cardId, upgraded = false) {
  return { uid: uidCounter++, id: cardId, up: upgraded };
}
export function cardDef(instance) { return CARD_BY_ID[instance.id]; }
export function cardCost(instance) {
  const def = cardDef(instance);
  if (def.cost === 'X') return 'X';
  return Math.max(0, def.cost - (instance.up && def.cost >= 2 ? 0 : 0));
}

// Upgraded numbers: damage/block grow ~40% (+2 min), statuses +1, heals +3.
export function scaledValue(base, upgraded) {
  if (!base) return 0;
  return upgraded ? base + Math.max(2, Math.round(base * 0.4)) : base;
}

export function cardDamageAt(instance, tideLevel, strength = 0) {
  const def = cardDef(instance);
  if (!def.dmg) return 0;
  return scaledValue(def.dmg, instance.up) + tideBonusFor(def, tideLevel) + strength;
}
export function cardBlockAt(instance, tideLevel, dexterity = 0) {
  const def = cardDef(instance);
  if (!def.block) return 0;
  return scaledValue(def.block, instance.up) + (def.tide === 'flood' || def.tide === 'ebb' ? tideBonusFor(def, tideLevel) : 0) + dexterity;
}

const STATUS_LABEL = { burn: 'Burn', soaked: 'Soaked', vulnerable: 'Vulnerable', weak: 'Weak', brine: 'Brine', strength: 'Strength', dexterity: 'Dexterity' };

export function describeCard(instance, tideLevel = 1) {
  const def = cardDef(instance);
  const lines = [];
  if (def.dmgPerEnergy) lines.push(`Deal ${scaledValue(def.dmgPerEnergy, instance.up)} damage per Energy spent.`);
  if (def.dmg) {
    const base = scaledValue(def.dmg, instance.up);
    const bonus = tideBonusFor(def, tideLevel);
    const who = def.target === 'all' ? ' to ALL enemies' : '';
    lines.push(`Deal ${base + bonus}${bonus ? ` (${base}+${bonus} tide)` : ''} damage${who}.${def.pierce ? ' Ignores Block.' : ''}`);
  }
  if (def.soakedBonus) lines.push(`+${scaledValue(def.soakedBonus, instance.up)} vs Soaked.`);
  if (def.block) lines.push(`Gain ${cardBlockAt(instance, tideLevel)} Block.`);
  for (const [k, v] of Object.entries(def.apply || {})) lines.push(`Apply ${v + (instance.up ? 1 : 0)} ${STATUS_LABEL[k]}.`);
  for (const [k, v] of Object.entries(def.applyAll || {})) lines.push(`ALL enemies: ${v + (instance.up ? 1 : 0)} ${STATUS_LABEL[k]}.`);
  for (const [k, v] of Object.entries(def.self || {})) lines.push(`Gain ${v + (instance.up ? 1 : 0)} ${STATUS_LABEL[k]}.`);
  if (def.power === 'tidecaller') lines.push('Each turn, gain Block equal to the tide level.');
  if (def.power === 'plated') lines.push('Gain 3 Block at each turn start.');
  if (def.power === 'thorns') lines.push('Attackers take 3 damage.');
  if (def.draw) lines.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.energy) lines.push(`Gain ${def.energy} Energy.`);
  if (def.heal) lines.push(`Heal ${def.heal + (instance.up ? 3 : 0)} HP.`);
  if (def.retain) lines.push('Retain.');
  if (def.exhaust) lines.push('Exhaust.');
  return lines.join(' ');
}

export function cardTypeLine(instance) {
  const def = cardDef(instance);
  const tag = tideTagLabel(def);
  return def.type.toUpperCase() + (tag ? ` · ${tag}` : '');
}

export function rollCardRewards(rng, count = 3) {
  const pool = [];
  for (let i = 0; i < count; i++) {
    const rarity = rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
    const options = DRAFTABLE_CARDS.filter((c) => c.rarity === rarity && !pool.includes(c.id));
    pool.push(rng.pick(options.length ? options : DRAFTABLE_CARDS).id);
  }
  return pool;
}
