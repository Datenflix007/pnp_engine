import {
  GRAPH_KIND_LABELS,
  RELATION_KINDS,
  RELATION_KIND_LABELS,
  createGraphNode,
  createRelation,
  graphEntities,
  layoutGraph,
  type GraphEntity,
  type GraphEntityKind,
  type GraphNode,
  type Relation,
  type RelationKind,
} from '@pnp-engine/shared';
import { useMemo, useState } from 'react';
import { EmojiInput } from '../../components/fields';
import { RelationGraph, RelationLegend, edgesFromRelations } from '../../components/RelationGraph';
import { Field, Select, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';

const DEFAULT_KINDS: GraphEntityKind[] = ['character', 'npc', 'group'];

export function useGraphFilter(
  entities: GraphEntity[],
  relations: Relation[],
  initialOnlyLinked = false,
) {
  const [kinds, setKinds] = useState<Set<GraphEntityKind>>(() => new Set(DEFAULT_KINDS));
  const [onlyLinked, setOnlyLinked] = useState(initialOnlyLinked);
  const linked = useMemo(() => {
    const set = new Set<string>();
    for (const relation of relations) {
      set.add(relation.from);
      set.add(relation.to);
    }
    return set;
  }, [relations]);
  const visible = entities.filter(
    (entity) => kinds.has(entity.kind) && (!onlyLinked || linked.has(entity.key)),
  );
  const toggleKind = (kind: GraphEntityKind) => {
    setKinds((current) => {
      const next = new Set(current);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };
  const controls = (
    <div className="row wrap graph-filters">
      {(Object.keys(GRAPH_KIND_LABELS) as GraphEntityKind[]).map((kind) => (
        <button
          type="button"
          key={kind}
          className={kinds.has(kind) ? 'chip active' : 'chip'}
          onClick={() => toggleKind(kind)}
        >
          {GRAPH_KIND_LABELS[kind]} ({entities.filter((entity) => entity.kind === kind).length})
        </button>
      ))}
      <Toggle checked={onlyLinked} onChange={setOnlyLinked} label="Nur verknüpfte" />
    </div>
  );
  return { visible, controls };
}

export function RelationEditor({ world, update }: EditorProps) {
  const entities = useMemo(() => graphEntities(world), [world]);
  const byKey = useMemo(() => new Map(entities.map((entity) => [entity.key, entity])), [entities]);
  const [selected, setSelected] = useState<string>();
  const { visible, controls } = useGraphFilter(entities, world.relations);
  const visibleKeys = new Set(visible.map((entity) => entity.key));
  const edges = edgesFromRelations(world.relations).filter(
    (edge) => visibleKeys.has(edge.from) && visibleKeys.has(edge.to),
  );
  const selectedEntity = selected ? byKey.get(selected) : undefined;

  const [target, setTarget] = useState('');
  const [kind, setKind] = useState<RelationKind>('knows');
  const [label, setLabel] = useState('');

  const ownRelations = selected
    ? world.relations.filter((relation) => relation.from === selected || relation.to === selected)
    : [];
  const setRelation = (id: string, recipe: (draft: Relation) => void) =>
    update((draft) => {
      const relation = draft.relations.find((candidate) => candidate.id === id);
      if (relation) recipe(relation);
    });

  return (
    <div className="relation-editor">
      <section className="relation-canvas">
        <div className="row wrap map-toolbar">
          {controls}
          <div className="row">
            <button
              type="button"
              className="secondary"
              onClick={() =>
                update((draft) => {
                  const keys = visible.map((entity) => entity.key);
                  draft.graphLayout = {
                    ...draft.graphLayout,
                    ...layoutGraph(keys, draft.relations, {}, { iterations: 400 }),
                  };
                })
              }
            >
              Automatisch anordnen
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                const node = createGraphNode();
                update((draft) => void draft.graphNodes.push(node));
                setSelected(`node:${node.id}`);
              }}
            >
              + Gruppe
            </button>
          </div>
        </div>
        <RelationGraph
          entities={visible}
          edges={edges}
          layout={world.graphLayout}
          onLayoutChange={(layout) =>
            update((draft) => void (draft.graphLayout = { ...draft.graphLayout, ...layout }))
          }
          selectedKey={selected}
          onSelect={setSelected}
        />
        <RelationLegend />
        <p className="muted small">
          Knoten ziehen zum Anordnen, anklicken für Beziehungen. Das Netz sieht nur die
          Spielleitung.
        </p>
      </section>

      <aside className="map-side">
        {selectedEntity ? (
          <div className="card">
            {selectedEntity.kind === 'group' ? (
              <GroupFields
                nodeId={selectedEntity.key.slice(5)}
                {...{ world, update }}
                onDeleted={() => setSelected(undefined)}
              />
            ) : (
              <div className="with-initial">
                <span className="big-emoji">{selectedEntity.icon}</span>
                <div>
                  <h2>{selectedEntity.label}</h2>
                  <p className="muted small">
                    {GRAPH_KIND_LABELS[selectedEntity.kind]}
                    {selectedEntity.sub ? ` – ${selectedEntity.sub}` : ''}
                  </p>
                </div>
              </div>
            )}

            <h3>Beziehungen ({ownRelations.length})</h3>
            {ownRelations.length === 0 ? <p className="muted small">Noch keine.</p> : null}
            {ownRelations.map((relation) => {
              const otherKey = relation.from === selected ? relation.to : relation.from;
              const other = byKey.get(otherKey);
              const outgoing = relation.from === selected;
              return (
                <div key={relation.id} className="relation-row">
                  <div className="row">
                    <strong className="grow">
                      {outgoing ? '→' : '←'} {other?.icon} {other?.label ?? '⚠ entfernt'}
                    </strong>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Beziehung entfernen"
                      onClick={() =>
                        update(
                          (draft) =>
                            void (draft.relations = draft.relations.filter(
                              (candidate) => candidate.id !== relation.id,
                            )),
                        )
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <div className="row">
                    <Select
                      value={relation.kind}
                      options={RELATION_KINDS.map((value) => ({
                        value,
                        label: RELATION_KIND_LABELS[value],
                      }))}
                      onChange={(value) =>
                        setRelation(relation.id, (draft) => void (draft.kind = value))
                      }
                    />
                    <TextInput
                      value={relation.label}
                      placeholder="Bezeichnung"
                      onChange={(value) =>
                        setRelation(relation.id, (draft) => void (draft.label = value))
                      }
                    />
                  </div>
                  <TextArea
                    rows={2}
                    value={relation.notes}
                    placeholder="Notiz"
                    onChange={(value) =>
                      setRelation(relation.id, (draft) => void (draft.notes = value))
                    }
                  />
                  <Toggle
                    checked={relation.secret}
                    label="Geheim"
                    onChange={(value) =>
                      setRelation(relation.id, (draft) => void (draft.secret = value))
                    }
                  />
                </div>
              );
            })}

            <h3>Neue Beziehung</h3>
            <Field label="Zu">
              <select value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">– wählen –</option>
                {(Object.keys(GRAPH_KIND_LABELS) as GraphEntityKind[]).map((group) => (
                  <optgroup key={group} label={GRAPH_KIND_LABELS[group]}>
                    {entities
                      .filter((entity) => entity.kind === group && entity.key !== selected)
                      .map((entity) => (
                        <option key={entity.key} value={entity.key}>
                          {entity.icon} {entity.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <div className="row">
              <Select
                value={kind}
                options={RELATION_KINDS.map((value) => ({
                  value,
                  label: RELATION_KIND_LABELS[value],
                }))}
                onChange={setKind}
              />
              <TextInput value={label} placeholder="Bezeichnung (optional)" onChange={setLabel} />
            </div>
            <button
              type="button"
              disabled={!target || !selected}
              onClick={() => {
                if (!selected || !target) return;
                update(
                  (draft) =>
                    void draft.relations.push(
                      createRelation({ from: selected, to: target, kind, label }),
                    ),
                );
                setTarget('');
                setLabel('');
              }}
            >
              Beziehung anlegen
            </button>
          </div>
        ) : (
          <div className="card">
            <h2>Beziehungsnetz</h2>
            <p>
              Wähle einen Knoten, um seine Beziehungen zu sehen und neue anzulegen. Gruppen
              (Fraktionen, Orden, „die Stadt“) legst du über „+ Gruppe“ an.
            </p>
            <p className="muted small">
              {world.relations.length} Beziehungen · {world.graphNodes.length} Gruppen
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

function GroupFields({
  nodeId,
  world,
  update,
  onDeleted,
}: EditorProps & { nodeId: string; onDeleted: () => void }) {
  const node = world.graphNodes.find((candidate) => candidate.id === nodeId);
  if (!node) return null;
  const set = (recipe: (draft: GraphNode) => void) =>
    update((draft) => {
      const target = draft.graphNodes.find((candidate) => candidate.id === nodeId);
      if (target) recipe(target);
    });
  return (
    <>
      <div className="detail-title">
        <EmojiInput
          value={node.icon}
          onChange={(icon) => set((draft) => void (draft.icon = icon))}
        />
        <TextInput
          value={node.label}
          onChange={(label) => set((draft) => void (draft.label = label))}
        />
        <input
          type="color"
          value={node.color}
          aria-label="Farbe"
          onChange={(event) => set((draft) => void (draft.color = event.target.value))}
        />
      </div>
      <Field label="Beschreibung" wide>
        <TextArea
          value={node.description}
          onChange={(description) => set((draft) => void (draft.description = description))}
        />
      </Field>
      <button
        type="button"
        className="ghost danger small"
        onClick={() => {
          if (!window.confirm(`Gruppe „${node.label}“ und ihre Beziehungen löschen?`)) return;
          update((draft) => {
            draft.graphNodes = draft.graphNodes.filter((candidate) => candidate.id !== nodeId);
            draft.relations = draft.relations.filter(
              (relation) => relation.from !== `node:${nodeId}` && relation.to !== `node:${nodeId}`,
            );
          });
          onDeleted();
        }}
      >
        Gruppe löschen
      </button>
    </>
  );
}
