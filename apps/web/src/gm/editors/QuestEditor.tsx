import { createId, createObjective, createQuest, type Quest } from '@pnp-engine/shared';
import { useState } from 'react';
import { ItemStackEditor } from '../../components/fields';
import { Field, NumberInput, Select, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export function QuestEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const quest = useSelection(world.quests, selectedId);
  const index = quest ? world.quests.findIndex((candidate) => candidate.id === quest.id) : -1;
  const set = (recipe: (draft: Quest) => void) =>
    update((draft) => {
      const target = draft.quests[index];
      if (target) recipe(target);
    });
  const stageOf = (id: string) => world.stages.find((stage) => stage.questIds.includes(id));

  return (
    <ListDetail
      entries={world.quests.map((candidate) => ({
        id: candidate.id,
        icon: candidate.main ? '⚜' : '✦',
        title: candidate.title,
        subtitle: `${candidate.main ? 'Hauptquest' : 'Nebenquest'}${stageOf(candidate.id) ? ` · ${stageOf(candidate.id)?.title}` : ''}`,
        color: candidate.main ? '#a8321f' : '#1f3a6e',
      }))}
      selectedId={quest?.id}
      onSelect={setSelectedId}
      addLabel="Quest"
      emptyText="Noch keine Quests. Quests erscheinen im Questbuch der Spieler, sobald du sie freischaltest."
      onAdd={() => {
        const created = createQuest();
        update((draft) => void draft.quests.push(created));
        setSelectedId(created.id);
      }}
    >
      {quest ? (
        <div className="card">
          <div className="detail-title">
            <TextInput
              value={quest.title}
              onChange={(title) => set((draft) => void (draft.title = title))}
            />
          </div>
          <div className="toggle-grid">
            <Toggle
              checked={quest.main}
              label="Hauptquest"
              onChange={(main) => set((draft) => void (draft.main = main))}
            />
          </div>
          <div className="form-grid">
            <Field label="Auftraggeber (NPC)">
              <Select
                value={quest.giverNpcId ?? ''}
                options={[
                  { value: '', label: '– keiner –' },
                  ...world.npcs.map((npc) => ({
                    value: npc.id,
                    label: `${npc.portrait} ${npc.name}`,
                  })),
                ]}
                onChange={(giverNpcId) =>
                  set((draft) => {
                    if (giverNpcId) draft.giverNpcId = giverNpcId;
                    else delete draft.giverNpcId;
                  })
                }
              />
            </Field>
            <Field label="Beschreibung (im Questbuch der Spieler)" wide>
              <TextArea
                rows={3}
                value={quest.description}
                onChange={(description) => set((draft) => void (draft.description = description))}
              />
            </Field>
          </div>

          <h3>Ziele</h3>
          {quest.objectives.map((objective, objectiveIndex) => (
            <div key={objective.id} className="objective-row">
              <TextInput
                value={objective.text}
                onChange={(text) =>
                  set((draft) => void (draft.objectives[objectiveIndex]!.text = text))
                }
              />
              <label className="checkbox small">
                <input
                  type="checkbox"
                  checked={objective.hidden}
                  onChange={(event) =>
                    set(
                      (draft) =>
                        void (draft.objectives[objectiveIndex]!.hidden = event.target.checked),
                    )
                  }
                />
                verborgen
              </label>
              <label className="checkbox small">
                <input
                  type="checkbox"
                  checked={objective.optional}
                  onChange={(event) =>
                    set(
                      (draft) =>
                        void (draft.objectives[objectiveIndex]!.optional = event.target.checked),
                    )
                  }
                />
                optional
              </label>
              <button
                type="button"
                className="icon-button"
                aria-label="Ziel entfernen"
                onClick={() => set((draft) => void draft.objectives.splice(objectiveIndex, 1))}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            className="ghost"
            onClick={() => set((draft) => void draft.objectives.push(createObjective()))}
          >
            + Ziel
          </button>
          <p className="muted small">
            Verborgene Ziele siehst nur du, bis du sie live aufdeckst oder abhakst.
          </p>

          <h3>Belohnung</h3>
          <div className="form-grid">
            <Field label={`${world.currencyName} pro Figur`}>
              <NumberInput
                value={quest.rewardGold}
                min={0}
                onChange={(rewardGold) => set((draft) => void (draft.rewardGold = rewardGold))}
              />
            </Field>
            <Field label="Belohnung in Worten (sehen die Spieler)" wide>
              <TextInput
                value={quest.rewardText}
                onChange={(rewardText) => set((draft) => void (draft.rewardText = rewardText))}
              />
            </Field>
          </div>
          <ItemStackEditor
            stacks={quest.rewardItems}
            items={world.items}
            emptyText="Keine Gegenstände als Belohnung."
            onChange={(rewardItems) => set((draft) => void (draft.rewardItems = rewardItems))}
          />
          <Field label="Notizen für die Spielleitung" wide>
            <TextArea
              value={quest.gmNotes}
              onChange={(gmNotes) => set((draft) => void (draft.gmNotes = gmNotes))}
            />
          </Field>
          <DetailActions
            onDuplicate={() => {
              const copy = {
                ...structuredClone(quest),
                id: createId('quest'),
                title: `${quest.title} (Kopie)`,
              };
              update((draft) => void draft.quests.splice(index + 1, 0, copy));
              setSelectedId(copy.id);
            }}
            onDelete={() =>
              update((draft) => {
                draft.quests.splice(index, 1);
                for (const stage of draft.stages)
                  stage.questIds = stage.questIds.filter((id) => id !== quest.id);
              })
            }
          />
        </div>
      ) : (
        <p className="muted">Lege links eine Quest an.</p>
      )}
    </ListDetail>
  );
}
