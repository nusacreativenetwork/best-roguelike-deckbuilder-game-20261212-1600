// relic-catalog.js — passive treasures from the wrecks, and the potions on the
// keeper's belt. Every relic has a real hook in combat-engine.js / shop logic.

export const RELIC_CATALOG = [
  { id: 'brass-compass', name: 'Brass Compass', icon: '🧭', text: 'Draw 1 extra card on turn 1.' },
  { id: 'salt-heart', name: 'Salt Heart', icon: '🫀', text: '+12 Max HP. Heal 12 now.' },
  { id: 'storm-glass', name: 'Storm Glass', icon: '🔮', text: '+1 Energy on FLOOD turns.' },
  { id: 'keepers-key', name: "Keeper's Key", icon: '🗝️', text: 'Shop prices −25%.' },
  { id: 'ember-wick', name: 'Ember Wick', icon: '🕯️', text: 'Burn you apply is +1.' },
  { id: 'coral-charm', name: 'Coral Charm', icon: '🪸', text: 'Start each combat with 8 Block.' },
  { id: 'gull-feather', name: 'Gull Feather', icon: '🪶', text: 'First attack each combat +5 damage.' },
  { id: 'drowned-coin', name: 'Drowned Coin', icon: '🪙', text: '+40% gold from battles.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: '🦪', text: '+1 Energy every 3rd turn.' },
  { id: 'iron-anchor', name: 'Iron Anchor', icon: '⚓', text: 'Keep half your Block between turns.' },
  { id: 'chart-of-teeth', name: 'Chart of Teeth', icon: '🦷', text: 'Deal +25% damage to Elites and the Boss.' },
  { id: 'lantern-oil', name: 'Lantern Oil', icon: '🏮', text: 'Heal 3 HP after each battle.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELIC_CATALOG.map((r) => [r.id, r]));

export const POTION_CATALOG = [
  { id: 'healing-draught', name: 'Healing Draught', icon: '🧴', text: 'Heal 18 HP.' },
  { id: 'storm-tonic', name: 'Storm Tonic', icon: '⚡', text: 'Gain 2 Energy, draw 2.' },
  { id: 'ember-flask', name: 'Ember Flask', icon: '🔥', text: '12 damage + 2 Burn to ALL enemies.' },
  { id: 'iron-tonic', name: 'Iron Tonic', icon: '🛡️', text: 'Gain 16 Block.' },
];
export const POTION_BY_ID = Object.fromEntries(POTION_CATALOG.map((p) => [p.id, p]));

export function rollRelic(rng, ownedIds) {
  const options = RELIC_CATALOG.filter((r) => !ownedIds.includes(r.id));
  return options.length ? rng.pick(options).id : null;
}
export function rollPotion(rng) { return rng.pick(POTION_CATALOG).id; }
