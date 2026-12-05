import { GRAPH_KIND_LABELS, RELATION_KIND_LABELS, graphEntities } from '@pnp-engine/shared';
import { useMemo, useState } from 'react';
import {
  RelationGraph,
  RelationLegend,
  edgesFromRelations,
  type GraphEdge,
  type LiveDecoration,
} from '../../components/RelationGraph';
import { Toggle } from '../../components/ui';
import { useGraphFilter } from '../editors/RelationEditor';
import type { LiveProps } from '../LiveView';

const ATTITUDES = [
  'feindselig',
  'ablehnend',
  'misstrauisch',
  'neutral',
  'wohlwollend',
  'freundlich',
  'loyal',
];
const ATTITUDE_COLORS = [
  '#7a1f12',
  '#a8321f',
  '#c08a2a',
  '#a8946f',
  '#7f9a5e',
  '#5c7752',
  '#1f3a6e',
];

/** Beziehungsnetz während der Runde, angereichert mit dem Live-Zustand. */
export function NetworkPanel({ session }: Pick<LiveProps, 'session'>) {
  const world = session.world;
  const entities = useMemo(() => graphEntities(world), [world]);
  const byKey = useMemo(() => new Map(entities.map((entity) => [entity.key, entity])), [entities]);
  const [selected, setSelected] = useState<string>();
  const [showWhereabouts, setShowWhereabouts] = useState(true);
  const [layout, setLayout] = useState(world.graphLayout);

  // Live-Kanten: Wer hält sich wo auf?
  const autoEdges = useMemo<GraphEdge[]>(() => {
    if (!showWhereabouts) return [];
    const edges: GraphEdge[] = [];
    for (const character of Object.values(session.characters)) {
      if (character.templateId && character.locationId) {
        edges.push({
          id: `auto-c-${character.id}`,
          from: `tpl:${character.templateId}`,
          to: `loc:${character.locationId}`,
          kind: 'auto',
          label: 'ist hier',
        });
      }
    }
    for (const npc of Object.values(session.npcs)) {
      if (npc.locationId && npc.mapId === session.activeMapId) {
        const defKey = `npc:${npc.id.split('~')[0]}`;
        edges.push({
          id: `auto-n-${npc.id}`,
          from: defKey,
          to: `loc:${npc.locationId}`,
          kind: 'auto',
          label: 'ist hier',
        });
      }
    }
    return edges;
  }, [session.characters, session.npcs, session.activeMapId, showWhereabouts]);

  const { visible: filtered, controls } = useGraphFilter(entities, world.relations, true);
  // Orte, an denen sich gerade jemand aufhält, immer zeigen, wenn Aufenthaltsorte aktiv sind.
  const placeKeys = new Set(autoEdges.map((edge) => edge.to));
  const visible = [
    ...filtered,
    ...entities.filter((entity) => placeKeys.has(entity.key) && !filtered.includes(entity)),
  ];
  const visibleKeys = new Set(visible.map((entity) => entity.key));
  const edges = [...edgesFromRelations(world.relations), ...autoEdges].filter(
    (edge) => visibleKeys.has(edge.from) && visibleKeys.has(edge.to),
  );

  const decorations = useMemo(() => {
    const result: Record<string, LiveDecoration> = {};
    for (const template of world.characterTemplates) {
      const key = `tpl:${template.id}`;
      const players = Object.values(session.characters)
        .filter((character) => character.templateId === template.id && character.playerId)
        .map((character) => session.players[character.playerId ?? '']?.name)
        .filter(Boolean);
      result[key] = players.length
        ? { badge: players.join(', ') }
        : { badge: 'nicht gespielt', dim: true };
    }
    for (const npc of Object.values(session.npcs)) {
      const key = `npc:${npc.id.split('~')[0]}`;
      result[key] = {
        badge: `${ATTITUDES[npc.attitude + 3]}${npc.visible ? '' : ' · verborgen'}`,
        ring: ATTITUDE_COLORS[npc.attitude + 3] ?? '#a8946f',
        ...(npc.visible ? {} : { dim: true }),
      };
    }
    return result;
  }, [world.characterTemplates, session.characters, session.players, session.npcs]);

  const entity = selected ? byKey.get(selected) : undefined;
  const relations = selected
    ? world.relations.filter((relation) => relation.from === selected || relation.to === selected)
    : [];

  return (
    <section className="card network-panel">
      <div className="row wrap map-toolbar">
        {controls}
        <Toggle checked={showWhereabouts} onChange={setShowWhereabouts} label="Aufenthaltsorte" />
      </div>
      <RelationGraph
        entities={visible}
        edges={edges}
        layout={layout}
        onLayoutChange={(next) => setLayout((current) => ({ ...current, ...next }))}
        selectedKey={selected}
        onSelect={setSelected}
        decorations={decorations}
      />
      <RelationLegend />
      {entity ? (
        <div className="location-panel">
          <h3>
            {entity.icon} {entity.label}
          </h3>
          <p className="muted small">
            {GRAPH_KIND_LABELS[entity.kind]}
            {decorations[entity.key]?.badge ? ` – ${decorations[entity.key]?.badge}` : ''}
          </p>
          {relations.length === 0 ? (
            <p className="muted small">Keine Beziehungen hinterlegt.</p>
          ) : null}
          <ul className="relation-list">
            {relations.map((relation) => {
              const other = byKey.get(relation.from === selected ? relation.to : relation.from);
              return (
                <li key={relation.id}>
                  <strong>
                    {relation.from === selected ? '→' : '←'} {other?.icon} {other?.label}
                  </strong>{' '}
                  <em>
                    {relation.label || RELATION_KIND_LABELS[relation.kind]}
                    {relation.secret ? ' (geheim)' : ''}
                  </em>
                  {relation.notes ? <p className="gm-note">{relation.notes}</p> : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="muted small">
          Knoten anklicken für Details. Beziehungen bearbeitest du in der Vorbereitung (Reiter
          „Beziehungen“); Verschieben hier gilt nur für diese Ansicht.
        </p>
      )}
    </section>
  );
}
