// enemy-catalog.js — the salt-born things nesting in the drowned tower. Each enemy
// telegraphs an INTENT (attack / defend / buff / curse / charge / summon) one turn
// ahead, so the player plans around it. Art params drive the procedural painter.

export const ENEMY_CATALOG = [
  { id: 'brine-imp', name: 'Brine Imp', hp: [24, 30], kind: 'imp', body: '#3fae8a', belly: '#b7f0d4', eye: '#ffe45e', scale: 0.82,
    moves: [{ kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 4, hits: 2, w: 2 }, { kind: 'debuff', status: 'weak', amt: 1, w: 1 }] },
  { id: 'coral-hound', name: 'Coral Hound', hp: [30, 38], kind: 'hound', body: '#e2703a', belly: '#ffd9b0', eye: '#fff3b0', scale: 0.9,
    moves: [{ kind: 'attack', dmg: 8, w: 3 }, { kind: 'buff', status: 'strength', amt: 2, w: 1 }, { kind: 'attack', dmg: 5, hits: 2, w: 2 }] },
  { id: 'drowned-acolyte', name: 'Drowned Acolyte', hp: [28, 36], kind: 'acolyte', body: '#4a6fa5', belly: '#cfe3ff', eye: '#9be7ff', scale: 0.95,
    moves: [{ kind: 'debuff', status: 'brine', amt: 3, w: 2 }, { kind: 'attack', dmg: 7, w: 2 }, { kind: 'defend', block: 9, w: 1 }] },
  { id: 'lantern-eel', name: 'Lantern Eel', hp: [26, 34], kind: 'eel', body: '#2e8f86', belly: '#ffe9a3', eye: '#ffdf6b', scale: 0.92,
    moves: [{ kind: 'attack', dmg: 5, hits: 3, w: 2 }, { kind: 'debuff', status: 'vulnerable', amt: 2, w: 1 }, { kind: 'attack', dmg: 9, w: 2 }] },
  { id: 'rust-crab', name: 'Rust Crab', hp: [40, 50], kind: 'crab', body: '#b5542d', belly: '#f2c49b', eye: '#ffe45e', scale: 1.0,
    moves: [{ kind: 'defend', block: 12, w: 2 }, { kind: 'attack', dmg: 10, w: 3 }, { kind: 'attack', dmg: 7, hits: 2, w: 1 }] },
  { id: 'choir-jelly', name: 'Choir Jelly', hp: [30, 38], kind: 'jelly', body: '#9b6dd6', belly: '#e6d4ff', eye: '#b8f7ff', scale: 0.95,
    moves: [{ kind: 'debuff', status: 'weak', amt: 2, w: 2 }, { kind: 'attack', dmg: 8, w: 2 }, { kind: 'buff', status: 'strength', amt: 2, w: 1 }] },
  { id: 'fog-widow', name: 'Fog Widow', hp: [36, 46], kind: 'widow', body: '#5b5f8a', belly: '#d8dcff', eye: '#ff8fa3', scale: 1.0,
    moves: [{ kind: 'attack', dmg: 11, w: 2 }, { kind: 'debuff', status: 'brine', amt: 4, w: 2 }, { kind: 'defend', block: 10, w: 1 }] },
  { id: 'barnacle-brute', name: 'Barnacle Brute', hp: [55, 68], kind: 'brute', body: '#6d8f5a', belly: '#e4f0c8', eye: '#ffb347', scale: 1.12,
    moves: [{ kind: 'charge', dmg: 20, w: 1 }, { kind: 'attack', dmg: 12, w: 3 }, { kind: 'defend', block: 14, w: 1 }] },
  { id: 'wreck-revenant', name: 'Wreck Revenant', hp: [48, 60], kind: 'revenant', body: '#3d5a73', belly: '#bfe0ea', eye: '#7df9ff', scale: 1.05,
    moves: [{ kind: 'attack', dmg: 9, hits: 2, w: 2 }, { kind: 'buff', status: 'strength', amt: 3, w: 1 }, { kind: 'debuff', status: 'vulnerable', amt: 2, w: 1 }] },
  { id: 'tide-serpent', name: 'Tide Serpent', hp: [52, 64], kind: 'serpent', body: '#1f7a8c', belly: '#c8f4e8', eye: '#ffe45e', scale: 1.1,
    moves: [{ kind: 'attack', dmg: 14, w: 2 }, { kind: 'attack', dmg: 6, hits: 3, w: 2 }, { kind: 'defend', block: 12, w: 1 }] },
  { id: 'gull-revenant', name: 'Gull Revenant', hp: [34, 42], kind: 'gull', body: '#d9dee6', belly: '#ffffff', eye: '#ff5964', scale: 0.9,
    moves: [{ kind: 'attack', dmg: 7, hits: 2, w: 2 }, { kind: 'debuff', status: 'weak', amt: 1, w: 1 }, { kind: 'attack', dmg: 12, w: 2 }] },
];

export const ELITE_CATALOG = [
  { id: 'bell-keeper', name: 'The Bell Keeper', hp: [105, 120], kind: 'bell', body: '#8a6d3b', belly: '#ffe9b0', eye: '#ffdf6b', scale: 1.3, elite: true,
    moves: [{ kind: 'attack', dmg: 13, hits: 2, w: 2 }, { kind: 'debuff', status: 'weak', amt: 2, w: 1 }, { kind: 'charge', dmg: 30, w: 1 }, { kind: 'defend', block: 18, w: 1 }] },
  { id: 'mother-of-wrecks', name: 'Mother of Wrecks', hp: [115, 132], kind: 'mother', body: '#7a3b5e', belly: '#ffd4e8', eye: '#ffe45e', scale: 1.35, elite: true,
    moves: [{ kind: 'summon', summonId: 'brine-imp', w: 1 }, { kind: 'attack', dmg: 16, w: 3 }, { kind: 'debuff', status: 'brine', amt: 5, w: 1 }, { kind: 'buff', status: 'strength', amt: 3, w: 1 }] },
];

export const BOSS_DEF = {
  id: 'hollow-admiral', name: 'THE HOLLOW ADMIRAL', hp: [188, 188], kind: 'admiral',
  body: '#3a5a8c', belly: '#9fd8e8', eye: '#ff5964', scale: 1.65, boss: true,
  moves: [
    { kind: 'attack', dmg: 14, hits: 2, w: 2 },
    { kind: 'charge', dmg: 30, w: 1 },
    { kind: 'summon', summonId: 'gull-revenant', w: 1 },
    { kind: 'debuff', status: 'vulnerable', amt: 2, w: 1 },
    { kind: 'buff', status: 'strength', amt: 3, w: 1 },
    { kind: 'attack', dmg: 19, w: 2 },
  ],
};

export const ENEMY_BY_ID = Object.fromEntries(
  [...ENEMY_CATALOG, ...ELITE_CATALOG, BOSS_DEF].map((e) => [e.id, e]),
);

// Which enemies can appear on a floor: gentle shallows first, horrors near the top.
export function enemyPoolForFloor(floor) {
  if (floor <= 2) return ['brine-imp', 'coral-hound', 'drowned-acolyte'];
  if (floor <= 5) return ['brine-imp', 'coral-hound', 'lantern-eel', 'rust-crab', 'choir-jelly', 'gull-revenant'];
  if (floor <= 9) return ['lantern-eel', 'rust-crab', 'choir-jelly', 'fog-widow', 'barnacle-brute', 'wreck-revenant'];
  return ['fog-widow', 'barnacle-brute', 'wreck-revenant', 'tide-serpent', 'gull-revenant', 'choir-jelly'];
}

export function makeEnemyInstance(rng, enemyId, floor) {
  const def = ENEMY_BY_ID[enemyId];
  const scaling = (def.elite ? 0.85 : 0.82) * (1 + Math.max(0, floor - 1) * 0.02);
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : scaling));
  return {
    defId: enemyId, name: def.name, hp: maxHp, maxHp, block: 0,
    statuses: {}, intent: null, charged: null, alive: true,
    elite: !!def.elite, boss: !!def.boss, flash: 0, lunge: 0,
  };
}

export function rollEnemyIntent(rng, enemy, floor) {
  if (enemy.charged) {
    const dmg = enemy.charged;
    enemy.charged = null;
    enemy.intent = { kind: 'attack', dmg, hits: 1, chargedBlast: true };
    return enemy.intent;
  }
  const def = ENEMY_BY_ID[enemy.defId];
  const move = rng.weighted(def.moves.map((m) => [m, m.w || 1]));
  const dmgScale = 0.9 * (1 + Math.max(0, floor - 1) * 0.012);
  enemy.intent = { ...move };
  if (move.dmg) enemy.intent.dmg = Math.round(move.dmg * (def.boss ? 1 : dmgScale));
  if (move.block) enemy.intent.block = Math.round(move.block * dmgScale);
  return enemy.intent;
}

const INTENT_ICONS = { attack: '⚔', defend: '🛡', buff: '✦', debuff: '☠', charge: '💢', summon: '🌀' };
export function describeIntent(enemy) {
  const it = enemy.intent;
  if (!it) return '…';
  const str = enemy.statuses.strength || 0;
  switch (it.kind) {
    case 'attack': return `${INTENT_ICONS.attack} ATTACK ${it.dmg + str}${it.hits > 1 ? `×${it.hits}` : ''}`;
    case 'defend': return `${INTENT_ICONS.defend} DEFEND +${it.block}`;
    case 'buff': return `${INTENT_ICONS.buff} BUFF +${it.amt} STR`;
    case 'debuff': return `${INTENT_ICONS.debuff} ${it.status.toUpperCase()} ${it.amt}`;
    case 'charge': return `${INTENT_ICONS.charge} CHARGING ${it.dmg}!`;
    case 'summon': return `${INTENT_ICONS.summon} SUMMON`;
    default: return it.kind.toUpperCase();
  }
}
export function intentDanger(enemy) {
  const it = enemy.intent;
  if (!it) return 0;
  if (it.kind === 'attack') return (it.dmg + (enemy.statuses.strength || 0)) * (it.hits || 1);
  if (it.kind === 'charge') return it.dmg;
  return 0;
}
