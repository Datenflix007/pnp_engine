import {
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  RELATION_KIND_LABELS,
  layoutGraph,
  type GraphEntity,
  type Relation,
  type RelationKind,
} from '@pnp-engine/shared';
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

type Point = { x: number; y: number };

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  kind: RelationKind | 'auto';
  label: string;
  secret?: boolean;
}

export interface LiveDecoration {
  /** Kleiner Zusatz unter dem Namen, z. B. Spielername. */
  badge?: string;
  dim?: boolean;
  /** Farbe eines äußeren Rings, z. B. Haltung eines NPCs. */
  ring?: string;
}

export const RELATION_COLORS: Record<RelationKind | 'auto', string> = {
  ally: '#5c7752',
  conflict: '#a8321f',
  member: '#1f3a6e',
  knows: '#7a6a55',
  owns: '#c08a2a',
  auto: '#a8946f',
};

interface RelationGraphProps {
  entities: GraphEntity[];
  edges: GraphEdge[];
  layout: Record<string, Point>;
  onLayoutChange?: (layout: Record<string, Point>) => void;
  selectedKey?: string | undefined;
  onSelect?: (key: string | undefined) => void;
  decorations?: Record<string, LiveDecoration>;
  height?: string;
}

export function edgesFromRelations(relations: Relation[]): GraphEdge[] {
  return relations.map((relation) => ({
    id: relation.id,
    from: relation.from,
    to: relation.to,
    kind: relation.kind,
    label: relation.label || RELATION_KIND_LABELS[relation.kind],
    secret: relation.secret,
  }));
}

export function RelationGraph(props: RelationGraphProps) {
  const { entities, edges, selectedKey, decorations = {} } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ key: string; point: Point; moved: boolean }>();

  // Fehlende Positionen ergänzen, ohne gespeicherte zu verschieben.
  const positions = useMemo(() => {
    const keys = entities.map((entity) => entity.key);
    const missing = keys.filter((key) => !props.layout[key]);
    if (missing.length === 0) return props.layout;
    const fixed = new Set(keys.filter((key) => props.layout[key]));
    return layoutGraph(keys, edges, props.layout, { fixed, iterations: 200 });
  }, [entities, edges, props.layout]);

  const position = (key: string): Point | undefined =>
    drag?.key === key ? drag.point : positions[key];

  const neighbors = useMemo(() => {
    if (!selectedKey) return undefined;
    const set = new Set<string>([selectedKey]);
    for (const edge of edges) {
      if (edge.from === selectedKey) set.add(edge.to);
      if (edge.to === selectedKey) set.add(edge.from);
    }
    return set;
  }, [selectedKey, edges]);

  const toSvg = (event: { clientX: number; clientY: number }): Point => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: 0, y: 0 };
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    return {
      x: Math.min(GRAPH_WIDTH - 30, Math.max(30, local.x)),
      y: Math.min(GRAPH_HEIGHT - 30, Math.max(30, local.y)),
    };
  };

  const onPointerDown = (event: ReactPointerEvent, key: string) => {
    event.stopPropagation();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    setDrag({ key, point: positions[key] ?? toSvg(event), moved: false });
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, point: toSvg(event), moved: true });
  };
  const onPointerUp = (key: string) => {
    if (drag?.moved) {
      props.onLayoutChange?.({
        ...positions,
        [key]: { x: Math.round(drag.point.x), y: Math.round(drag.point.y) },
      });
    } else {
      props.onSelect?.(selectedKey === key ? undefined : key);
    }
    setDrag(undefined);
  };

  const byKey = new Map(entities.map((entity) => [entity.key, entity]));
  // Mehrere Kanten zwischen denselben Knoten leicht auffächern.
  const pairCount = new Map<string, number>();

  return (
    <div className="graph-view" style={{ height: props.height ?? 'auto' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        onPointerMove={onPointerMove}
        onClick={() => props.onSelect?.(undefined)}
        role="img"
        aria-label="Beziehungsnetz"
      >
        <defs>
          {(Object.keys(RELATION_COLORS) as (RelationKind | 'auto')[]).map((kind) => (
            <marker
              key={kind}
              id={`arrow-${kind}`}
              viewBox="0 0 10 10"
              refX="10"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 Z" fill={RELATION_COLORS[kind]} />
            </marker>
          ))}
        </defs>

        {edges.map((edge) => {
          const a = position(edge.from);
          const b = position(edge.to);
          if (!a || !b || !byKey.has(edge.from) || !byKey.has(edge.to)) return null;
          const pair = [edge.from, edge.to].sort().join('|');
          const index = pairCount.get(pair) ?? 0;
          pairCount.set(pair, index + 1);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const length = Math.max(1, Math.hypot(dx, dy));
          const bend = index === 0 ? 0 : (index % 2 ? 1 : -1) * Math.ceil(index / 2) * 34;
          const mx = (a.x + b.x) / 2 + (-dy / length) * bend;
          const my = (a.y + b.y) / 2 + (dx / length) * bend;
          // Endpunkt am Knotenrand, damit Pfeile sichtbar bleiben.
          const end = { x: b.x - (dx / length) * 34, y: b.y - (dy / length) * 34 };
          const active = !neighbors || (neighbors.has(edge.from) && neighbors.has(edge.to));
          const directed = edge.kind === 'member' || edge.kind === 'owns';
          return (
            <g key={edge.id} className={`graph-edge${active ? '' : ' is-faded'}`}>
              <path
                d={`M${a.x} ${a.y} Q${mx} ${my} ${directed ? `${end.x} ${end.y}` : `${b.x} ${b.y}`}`}
                stroke={RELATION_COLORS[edge.kind]}
                strokeWidth={edge.kind === 'auto' ? 1.5 : 2.6}
                strokeDasharray={edge.secret ? '7 6' : edge.kind === 'auto' ? '2 5' : undefined}
                fill="none"
                markerEnd={directed ? `url(#arrow-${edge.kind})` : undefined}
              />
              {edge.label ? (
                <text
                  x={(a.x + b.x) / 2 + (-dy / length) * bend * 0.5}
                  y={(a.y + b.y) / 2 + (dx / length) * bend * 0.5 - 4}
                  className="graph-edge-label"
                  fill={RELATION_COLORS[edge.kind]}
                >
                  {edge.secret ? '🔒 ' : ''}
                  {edge.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {entities.map((entity) => {
          const point = position(entity.key);
          if (!point) return null;
          const decoration = decorations[entity.key];
          const faded = (neighbors && !neighbors.has(entity.key)) || decoration?.dim;
          const selected = selectedKey === entity.key;
          return (
            <g
              key={entity.key}
              className={`graph-node kind-${entity.kind}${faded ? ' is-faded' : ''}${selected ? ' is-selected' : ''}`}
              transform={`translate(${point.x} ${point.y})`}
              onPointerDown={(event) => onPointerDown(event, entity.key)}
              onPointerUp={() => onPointerUp(entity.key)}
              onClick={(event) => event.stopPropagation()}
            >
              <title>
                {entity.label}
                {entity.sub ? ` – ${entity.sub}` : ''}
              </title>
              {decoration?.ring ? (
                <circle r={31} fill="none" stroke={decoration.ring} strokeWidth={4} />
              ) : null}
              {entity.kind === 'group' ? (
                <path
                  d="M-30 -22 H30 V12 L0 30 L-30 12 Z"
                  className="graph-shape"
                  stroke={entity.color}
                />
              ) : entity.kind === 'location' ? (
                <rect
                  x={-24}
                  y={-24}
                  width={48}
                  height={48}
                  rx={4}
                  className="graph-shape"
                  stroke={entity.color}
                />
              ) : entity.kind === 'item' ? (
                <rect
                  x={-18}
                  y={-18}
                  width={36}
                  height={36}
                  transform="rotate(45)"
                  className="graph-shape"
                  stroke={entity.color}
                />
              ) : (
                <circle r={26} className="graph-shape" stroke={entity.color} />
              )}
              <text className="graph-icon" y={entity.kind === 'group' ? 0 : 1}>
                {entity.icon}
              </text>
              <text className="graph-label" y={entity.kind === 'group' ? 48 : 44}>
                {entity.label.length > 26 ? `${entity.label.slice(0, 25)}…` : entity.label}
              </text>
              {decoration?.badge ? (
                <text className="graph-badge" y={entity.kind === 'group' ? 64 : 60}>
                  {decoration.badge}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function RelationLegend() {
  return (
    <div className="graph-legend">
      {(Object.keys(RELATION_KIND_LABELS) as RelationKind[]).map((kind) => (
        <span key={kind}>
          <i style={{ background: RELATION_COLORS[kind] }} />
          {RELATION_KIND_LABELS[kind]}
        </span>
      ))}
      <span>
        <i className="dashed" />
        geheim
      </span>
      <span className="legend-shapes">● Figur/NPC · ■ Ort · ◆ Gegenstand · ⬟ Gruppe</span>
    </div>
  );
}
