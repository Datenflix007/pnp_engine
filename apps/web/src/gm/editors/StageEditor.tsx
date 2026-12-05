import { createStage, type Stage } from '@pnp-engine/shared';
import { useState } from 'react';
import { Field, Select, TextArea, TextInput } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function StageEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const stage = useSelection(world.stages, selectedId);
  const index = stage ? world.stages.findIndex((candidate) => candidate.id === stage.id) : -1;
  const label = world.theme.stageLabel;
  const set = (recipe: (draft: Stage) => void) =>
    update((draft) => {
      const target = draft.stages[index];
      if (target) recipe(target);
    });
  const move = (delta: number) =>
    update((draft) => {
      const target = index + delta;
      if (target < 0 || target >= draft.stages.length) return;
      const [entry] = draft.stages.splice(index, 1);
      if (entry) draft.stages.splice(target, 0, entry);
    });

  return (
    <ListDetail
      entries={world.stages.map((candidate, position) => ({
        id: candidate.id,
        icon: ROMAN[position] ?? String(position + 1),
        title: candidate.title,
        subtitle: `${candidate.questIds.length} Quests${candidate.mapId ? ` · ${world.maps.find((map) => map.id === candidate.mapId)?.name ?? ''}` : ''}`,
      }))}
      selectedId={stage?.id}
      onSelect={setSelectedId}
      addLabel={label}
      emptyText={`Gliedere dein Abenteuer in ${label}. Beim Start eines ${label}s wechselt die Karte, Quests werden freigeschaltet und die Leinwand zeigt eine Titelkarte.`}
      onAdd={() => {
        const created = createStage({ title: `${label} ${world.stages.length + 1}` });
        update((draft) => void draft.stages.push(created));
        setSelectedId(created.id);
      }}
    >
      {stage ? (
        <div className="card">
          <div className="detail-title">
            <span className="stage-number">{ROMAN[index] ?? index + 1}</span>
            <TextInput
              value={stage.title}
              onChange={(title) => set((draft) => void (draft.title = title))}
            />
          </div>
          <div className="row">
            <button
              type="button"
              className="ghost small"
              disabled={index === 0}
              onClick={() => move(-1)}
            >
              ↑ früher
            </button>
            <button
              type="button"
              className="ghost small"
              disabled={index === world.stages.length - 1}
              onClick={() => move(1)}
            >
              ↓ später
            </button>
          </div>
          <Field label="Einleitung (Leinwand und Spieler)" wide>
            <TextArea
              rows={5}
              value={stage.intro}
              onChange={(intro) => set((draft) => void (draft.intro = intro))}
            />
          </Field>
          <div className="form-grid">
            <Field label="Karte beim Start">
              <Select
                value={stage.mapId ?? ''}
                options={[
                  { value: '', label: '– unverändert –' },
                  ...world.maps.map((map) => ({ value: map.id, label: map.name })),
                ]}
                onChange={(mapId) =>
                  set((draft) => {
                    if (mapId) draft.mapId = mapId;
                    else delete draft.mapId;
                  })
                }
              />
            </Field>
            <Field label="Auf der Leinwand zeigen">
              <Select
                value={stage.handoutId ?? ''}
                options={[
                  { value: '', label: `Titelkarte des ${label}s` },
                  ...world.handouts.map((handout) => ({
                    value: handout.id,
                    label: `Handout: ${handout.title}`,
                  })),
                ]}
                onChange={(handoutId) =>
                  set((draft) => {
                    if (handoutId) draft.handoutId = handoutId;
                    else delete draft.handoutId;
                  })
                }
              />
            </Field>
          </div>
          <Field label="Quests, die beim Start freigeschaltet werden">
            <div className="checkbox-list">
              {world.quests.length === 0 ? (
                <span className="muted small">Noch keine Quests angelegt.</span>
              ) : null}
              {world.quests.map((quest) => (
                <label key={quest.id} className="checkbox">
                  <input
                    type="checkbox"
                    checked={stage.questIds.includes(quest.id)}
                    onChange={(event) =>
                      set((draft) => {
                        draft.questIds = event.target.checked
                          ? [...draft.questIds, quest.id]
                          : draft.questIds.filter((id) => id !== quest.id);
                      })
                    }
                  />
                  {quest.main ? '⚜' : '✦'} {quest.title}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Ablauf und Notizen für die Spielleitung" wide>
            <TextArea
              rows={6}
              value={stage.gmNotes}
              onChange={(gmNotes) => set((draft) => void (draft.gmNotes = gmNotes))}
            />
          </Field>
          <DetailActions onDelete={() => update((draft) => void draft.stages.splice(index, 1))} />
        </div>
      ) : (
        <p className="muted">Lege links das erste {label} an.</p>
      )}
    </ListDetail>
  );
}
