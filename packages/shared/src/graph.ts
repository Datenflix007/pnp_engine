import type { Relation, World } from './world.js';

/** Ein Element der Welt als Knoten im Beziehungsnetz. */
export type GraphEntityKind = 'character' | 'npc' | 'location' | 'item' | 'group';

export interface GraphEntity {
  key: string;
  kind: GraphEntityKind;
  label: string;
  icon: string;
  color: string;
  /** Zusatz, z. B. Konzept, Karte oder Kategorie. */
  sub: string;
  imageUrl?: string;
}

export const GRAPH_KIND_LABELS: Record<GraphEntityKind, string> = {
  character: 'Spielfiguren',
  npc: 'NPCs',
  location: 'Orte',
  item: 'Gegenstände',
  group: 'Gruppen',
};

export const GRAPH_WIDTH = 1000;
export const GRAPH_HEIGHT = 700;

export function graphEntities(world: World): GraphEntity[] {
  const result: GraphEntity[] = [];
  for (const template of world.characterTemplates) {
    result.push({
      key: `tpl:${template.id}`,
      kind: 'character',
      label: template.name,
      icon: template.portrait,
      color: template.color,
      sub: template.concept,
      ...(template.imageUrl ? { imageUrl: template.imageUrl } : {}),
    });
  }
  for (const npc of world.npcs) {
    result.push({
      key: `npc:${npc.id}`,
      kind: 'npc',
      label: npc.name,
      icon: npc.portrait,
      color: npc.color,
      sub: npc.description.split('.')[0] ?? '',
      ...(npc.imageUrl ? { imageUrl: npc.imageUrl } : {}),
    });
  }
  for (const map of world.maps) {
    for (const location of map.locations) {
      result.push({
        key: `loc:${location.id}`,
        kind: 'location',
        label: location.name,
        icon: location.icon,
        color: location.color,
        sub: map.name,
      });
    }
  }
  for (const item of world.items) {
    result.push({
      key: `item:${item.id}`,
      kind: 'item',
      label: item.name,
      icon: item.icon,
      color: '#8a6118',
      sub: '',
    });
  }
  for (const node of world.graphNodes) {
    result.push({
      key: `node:${node.id}`,
      kind: 'group',
      label: node.label,
      icon: node.icon,
      color: node.color,
      sub: node.description,
    });
  }
  return result;
}

interface Point {
  x: number;
  y: number;
}

/**
 * Einfaches Kraft-Layout (Abstoßung aller Knoten, Federn entlang der Kanten,
 * Zug zur Mitte). Bereits gesetzte Positionen bleiben Startwerte; fixierte
 * Knoten bewegen sich nicht. Deterministisch, damit Tests stabil sind.
 */
export function layoutGraph(
  keys: string[],
  relations: Pick<Relation, 'from' | 'to'>[],
  start: Record<string, Point> = {},
  options: { iterations?: number; fixed?: Set<string> } = {},
): Record<string, Point> {
  const positions = new Map<string, Point>();
  keys.forEach((key, index) => {
    const existing = start[key];
    if (existing) {
      positions.set(key, { ...existing });
    } else {
      // Startpunkte auf einer Spirale um die Mitte.
      const angle = index * 2.399963; // goldener Winkel
      const radius = 40 + 18 * Math.sqrt(index + 1) * 6;
      positions.set(key, {
        x: GRAPH_WIDTH / 2 + Math.cos(angle) * radius,
        y: GRAPH_HEIGHT / 2 + Math.sin(angle) * radius * 0.7,
      });
    }
  });
  const edges = relations.filter(
    (relation) => positions.has(relation.from) && positions.has(relation.to),
  );
  const iterations = options.iterations ?? 300;
  // Abgestimmt per Messung: kein Knoten am Rand, ausreichend Abstand für Beschriftungen.
  const ideal = 0.65 * Math.sqrt((GRAPH_WIDTH * GRAPH_HEIGHT) / Math.max(1, keys.length));
  const gravity = (2 * ideal) / 100;

  for (let step = 0; step < iterations; step += 1) {
    const temperature = 30 * (1 - step / iterations) + 1;
    const forces = new Map<string, Point>(keys.map((key) => [key, { x: 0, y: 0 }]));
    for (let i = 0; i < keys.length; i += 1) {
      for (let j = i + 1; j < keys.length; j += 1) {
        const a = positions.get(keys[i] as string) as Point;
        const b = positions.get(keys[j] as string) as Point;
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let distance = Math.hypot(dx, dy);
        if (distance < 0.01) {
          dx = (i - j) * 0.1;
          dy = 0.1;
          distance = 0.15;
        }
        const repulse = (ideal * ideal) / distance;
        const fa = forces.get(keys[i] as string) as Point;
        const fb = forces.get(keys[j] as string) as Point;
        fa.x += (dx / distance) * repulse;
        fa.y += (dy / distance) * repulse;
        fb.x -= (dx / distance) * repulse;
        fb.y -= (dy / distance) * repulse;
      }
    }
    for (const edge of edges) {
      const a = positions.get(edge.from) as Point;
      const b = positions.get(edge.to) as Point;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distance = Math.max(0.01, Math.hypot(dx, dy));
      const attract = (distance * distance) / ideal;
      const fa = forces.get(edge.from) as Point;
      const fb = forces.get(edge.to) as Point;
      fa.x -= (dx / distance) * attract;
      fa.y -= (dy / distance) * attract;
      fb.x += (dx / distance) * attract;
      fb.y += (dy / distance) * attract;
    }
    for (const key of keys) {
      if (options.fixed?.has(key)) continue;
      const point = positions.get(key) as Point;
      const force = forces.get(key) as Point;
      force.x += (GRAPH_WIDTH / 2 - point.x) * gravity;
      force.y += (GRAPH_HEIGHT / 2 - point.y) * gravity * 1.4;
      const length = Math.max(0.01, Math.hypot(force.x, force.y));
      const move = Math.min(length, temperature);
      point.x = Math.min(GRAPH_WIDTH - 60, Math.max(60, point.x + (force.x / length) * move));
      point.y = Math.min(GRAPH_HEIGHT - 50, Math.max(50, point.y + (force.y / length) * move));
    }
  }
  const result: Record<string, Point> = {};
  for (const [key, point] of positions)
    result[key] = { x: Math.round(point.x), y: Math.round(point.y) };
  return result;
}
