// seeded-random.js — one deterministic RNG for the whole run, so a seed in the URL
// (?seed=1234) always deals the same map, the same draws and the same enemy intents.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const nextFloat = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    float: nextFloat,
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    chance(p) { return nextFloat() < p; },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    weighted(entries) { // entries: [[value, weight], ...]
      let total = 0;
      for (const [, w] of entries) total += w;
      let roll = nextFloat() * total;
      for (const [value, w] of entries) { roll -= w; if (roll <= 0) return value; }
      return entries[entries.length - 1][0];
    },
  };
}

export function seedFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  if (raw !== null && raw !== '') {
    let hash = 2166136261;
    for (const ch of raw) { hash ^= ch.codePointAt(0); hash = Math.imul(hash, 16777619); }
    return hash >>> 0;
  }
  return (Date.now() % 2147483647) >>> 0;
}
