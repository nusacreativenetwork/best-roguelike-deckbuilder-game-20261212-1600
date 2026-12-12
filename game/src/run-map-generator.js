// run-map-generator.js — the climb: 15 floors of branching rooms up the drowned
// tower. Battles, elites, rests, shops, events and treasure, a rest on floor 14,
// and THE HOLLOW ADMIRAL waiting on floor 15. Every path reaches the boss.

export const TOTAL_FLOORS = 15;
export const ROOM_ICONS = { battle: '⚔️', elite: '👹', rest: '🔥', shop: '🛒', event: '❓', treasure: '💎', boss: '👑' };
export const ROOM_NAMES = { battle: 'Battle', elite: 'Elite', rest: 'Rest Site', shop: 'Wreck Shop', event: 'Strange Event', treasure: 'Treasure', boss: 'THE BOSS' };

function rollRoomType(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === 8) return rng.weighted([['treasure', 3], ['battle', 2], ['event', 1]]);
  return rng.weighted([
    ['battle', 46], ['event', 16], ['rest', 12], ['shop', 10],
    ['elite', floor >= 4 ? 13 : 0], ['treasure', 3],
  ]);
}

export function generateRunMap(rng) {
  const floors = [];
  let nodeId = 0;
  for (let floor = 1; floor <= TOTAL_FLOORS; floor++) {
    let count;
    if (floor === TOTAL_FLOORS) count = 1;
    else if (floor === TOTAL_FLOORS - 1) count = 1;
    else if (floor === 1) count = 3;
    else count = rng.int(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const type = floor === TOTAL_FLOORS ? 'boss'
        : floor === TOTAL_FLOORS - 1 ? 'rest'
        : rollRoomType(rng, floor);
      nodes.push({
        id: nodeId++, floor, column: count === 1 ? 1.5 : (i * 3) / (count - 1),
        type, next: [], visited: false,
      });
    }
    floors.push(nodes);
  }
  // Wire edges upward: each node reaches 1-2 nodes on the next floor near its column,
  // then guarantee every upper node has at least one incoming edge.
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    const lower = floors[f];
    const upper = floors[f + 1];
    for (const node of lower) {
      const sorted = upper.slice().sort((a, b) =>
        Math.abs(a.column - node.column) - Math.abs(b.column - node.column));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
      node.next = [...new Set(node.next)];
    }
    for (const up of upper) {
      if (!lower.some((n) => n.next.includes(up.id))) {
        const nearest = lower.slice().sort((a, b) =>
          Math.abs(a.column - up.column) - Math.abs(b.column - up.column))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { floors, nodesById: Object.fromEntries(floors.flat().map((n) => [n.id, n])) };
}

export function reachableNextNodes(map, currentNodeId) {
  if (currentNodeId === null || currentNodeId === undefined) return map.floors[0];
  const current = map.nodesById[currentNodeId];
  return current.next.map((id) => map.nodesById[id]);
}

// Breadth-first proof that the boss is reachable from every floor-1 node.
export function mapAlwaysReachesBoss(map) {
  const bossId = map.floors[TOTAL_FLOORS - 1][0].id;
  for (const start of map.floors[0]) {
    const seen = new Set([start.id]);
    const queue = [start];
    while (queue.length) {
      const node = queue.shift();
      for (const nextId of node.next) {
        if (!seen.has(nextId)) { seen.add(nextId); queue.push(map.nodesById[nextId]); }
      }
    }
    if (!seen.has(bossId)) return false;
  }
  return true;
}
