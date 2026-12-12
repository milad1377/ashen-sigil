// The burnt tower as a branching map of rooms. A run climbs 8 floors of
// choices — fights, elites, rests, a shop, strange events — and every path
// ends at the same door: the Ashen Sovereign on the top floor.

export const NODE_TYPES = {
  fight: { icon: '⚔️', label: 'Fight' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🛏️', label: 'Rest' },
  shop: { icon: '🪙', label: 'Shop' },
  event: { icon: '❓', label: 'Event' },
  boss: { icon: '👑', label: 'THE SOVEREIGN' },
};

const FLOORS = 8; // choice floors below the boss

/**
 * Build the map for a run. Nodes: {id, floor, col, type, next:[ids], x, y}
 * x/y are stage coordinates (1280x744 screen area) for rendering.
 * Floor 0 is where the binder enters; the boss sits alone on top.
 */
export function buildRunMap(rng) {
  const nodes = [];
  const byFloor = [];
  let id = 0;
  for (let floor = 0; floor < FLOORS; floor++) {
    const cols = floor === 0 ? 3 : rng.nextInt(3, 4);
    const row = [];
    for (let col = 0; col < cols; col++) {
      const node = { id: id++, floor, col, type: rollNodeType(rng, floor), next: [] };
      row.push(node);
      nodes.push(node);
    }
    byFloor.push(row);
  }
  const boss = { id: id++, floor: FLOORS, col: 0, type: 'boss', next: [] };
  nodes.push(boss);
  byFloor.push([boss]);

  // Connect each node upward to 1-2 nodes on the next floor, then repair any
  // orphan so every room is reachable and every path can reach the boss.
  for (let floor = 0; floor < FLOORS; floor++) {
    const row = byFloor[floor];
    const above = byFloor[floor + 1];
    for (const node of row) {
      const near = above
        .map((n) => ({ n, d: Math.abs(n.col / Math.max(1, above.length - 1) - node.col / Math.max(1, row.length - 1)) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(near[0].n.id);
      if (above.length > 1 && rng.chance(0.45)) {
        const extra = near[1].n.id;
        if (!node.next.includes(extra)) node.next.push(extra);
      }
    }
    for (const up of above) {
      if (!row.some((n) => n.next.includes(up.id))) {
        const nearest = row.reduce((best, n) =>
          Math.abs(n.col - up.col) < Math.abs(best.col - up.col) ? n : best, row[0]);
        nearest.next.push(up.id);
      }
    }
  }

  // Lay out: boss at top centre, entrance floor at the bottom.
  const topY = 128, bottomY = 648;
  for (const node of nodes) {
    const row = byFloor[node.floor];
    const t = node.floor / FLOORS;
    node.y = bottomY + (topY - bottomY) * t;
    node.x = row.length === 1 ? 640 : 370 + (540 * node.col) / (row.length - 1);
    if (node.type === 'boss') node.x = 640;
  }
  return { nodes, byFloor, bossId: boss.id, floors: FLOORS };
}

function rollNodeType(rng, floor) {
  if (floor === 0) return 'fight'; // the tower always greets you with teeth
  if (floor === FLOORS - 1) return rng.pick(['rest', 'shop', 'elite']); // last breath before the boss
  return rng.pickWeighted([
    ['fight', 46], ['event', 16], ['elite', 13], ['rest', 12], ['shop', 13],
  ]);
}

/** Ids the player may move to: floor 0 at run start, else current node's exits. */
export function availableNodeIds(map, currentId) {
  if (currentId === null || currentId === undefined) return map.byFloor[0].map((n) => n.id);
  const current = map.nodes.find((n) => n.id === currentId);
  return current ? [...current.next] : [];
}
