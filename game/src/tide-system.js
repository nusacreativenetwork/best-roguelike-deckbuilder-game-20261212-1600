// tide-system.js — the TIDE GAUGE, Wrecklight's signature mechanic. The sea rises and
// falls on a forecast you can read three turns ahead: FLOOD cards hit harder at high
// water, EBB cards hit harder at low water, ANCHOR cards never change. Planning a
// turn means reading the enemy intent AND the tide forecast together.

export const TIDE_NAMES = ['EBB', 'LOW', 'HIGH', 'FLOOD'];
export const TIDE_ARROWS = ['▼▼', '▼', '▲', '▲▲'];

export function makeTideForecast(rng, turns = 16) {
  const levels = [];
  let level = rng.int(1, 2);
  let direction = rng.chance(0.5) ? 1 : -1;
  for (let i = 0; i < turns; i++) {
    levels.push(level);
    if (level >= 3) direction = -1;
    if (level <= 0) direction = 1;
    if (rng.chance(0.18)) direction = -direction;
    level = Math.max(0, Math.min(3, level + direction));
  }
  return levels;
}

export function tideLevelAt(forecast, turn) {
  return forecast[Math.min(turn - 1, forecast.length - 1)] ?? 1;
}

export function tideForecastNext(forecast, turn, count = 3) {
  const out = [];
  for (let i = 1; i <= count; i++) out.push(tideLevelAt(forecast, turn + i));
  return out;
}

// Bonus damage/block a card gains from the current water level.
export function tideBonusFor(cardDef, level) {
  if (!cardDef.tidePer) return 0;
  if (cardDef.tide === 'flood') return cardDef.tidePer * level;
  if (cardDef.tide === 'ebb') return cardDef.tidePer * (3 - level);
  return 0;
}

export function tideTagLabel(cardDef) {
  if (cardDef.tide === 'flood') return 'FLOOD ▲';
  if (cardDef.tide === 'ebb') return 'EBB ▼';
  if (cardDef.tide === 'anchor') return 'ANCHOR ⚓';
  return '';
}
