import { createId, createNpc, type NpcDef } from '@pnp-engine/shared';
import { useState } from 'react';
import { EmojiInput, ImageField } from '../../components/fields';
import { Field, Select, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export function NpcEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const npc = useSelection(world.npcs, selectedId);
  const index = npc ? world.npcs.findIndex((candidate) => candidate.id === npc.id) : -1;
  const set = (recipe: (draft: NpcDef) => void) =>
    update((draft) => {
      const target = draft.npcs[index];
      if (target) recipe(target);
    });
  const map = world.maps.find((candidate) => candidate.id === npc?.mapId);

  return (
    <ListDetail
      entries={world.npcs.map((candidate) => {
        const location = world.maps
          .find((candidateMap) => candidateMap.id === candidate.mapId)
          ?.locations.find((candidateLocation) => candidateLocation.id === candidate.locationId);
        return {
          id: candidate.id,
          icon: candidate.portrait,
          title: candidate.name,
          subtitle: `${location ? `📍 ${location.name}` : 'nicht platziert'}${candidate.autoReply ? ' · 🤖' : ''}`,
          color: candidate.color,
        };
      })}
      selectedId={npc?.id}
      onSelect={setSelectedId}
      addLabel="NPC"
      emptyText="Noch keine NPCs."
      onAdd={() => {
        const created = createNpc();
        update((draft) => void draft.npcs.push(created));
        setSelectedId(created.id);
      }}
    >
      {npc ? (
        <div className="card">
          <div className="detail-title">
            <EmojiInput
              value={npc.portrait}
              onChange={(portrait) => set((draft) => void (draft.portrait = portrait))}
            />
            <TextInput
              value={npc.name}
              onChange={(name) => set((draft) => void (draft.name = name))}
            />
            <input
              type="color"
              value={npc.color}
              aria-label="Farbe"
              onChange={(event) => set((draft) => void (draft.color = event.target.value))}
            />
          </div>
          <div className="form-grid">
            <Field label="Beschreibung (sehen die Spieler)" wide>
              <TextArea
                value={npc.description}
                onChange={(description) => set((draft) => void (draft.description = description))}
              />
            </Field>
          </div>

          <h3>Platzierung</h3>
          <div className="form-grid">
            <Field label="Karte">
              <Select
                value={npc.mapId ?? ''}
                options={[
                  { value: '', label: '– keine –' },
                  ...world.maps.map((candidate) => ({
                    value: candidate.id,
                    label: candidate.name,
                  })),
                ]}
                onChange={(mapId) =>
                  set((draft) => {
                    if (mapId) draft.mapId = mapId;
                    else delete draft.mapId;
                    delete draft.locationId;
                  })
                }
              />
            </Field>
            <Field label="Ort">
              <Select
                value={npc.locationId ?? ''}
                options={[
                  { value: '', label: '– keiner –' },
                  ...(map?.locations ?? []).map((location) => ({
                    value: location.id,
                    label: `${location.icon} ${location.name}`,
                  })),
                ]}
                onChange={(locationId) =>
                  set((draft) => {
                    if (locationId) draft.locationId = locationId;
                    else delete draft.locationId;
                  })
                }
              />
            </Field>
          </div>
          <div className="toggle-grid">
            <Toggle
              checked={npc.hiddenAtStart}
              label="Zu Beginn verborgen"
              onChange={(value) => set((draft) => void (draft.hiddenAtStart = value))}
            />
            <Toggle
              checked={npc.autoReply}
              label="🤖 Spieler-Nachrichten automatisch per KI beantworten"
              onChange={(value) => set((draft) => void (draft.autoReply = value))}
            />
          </div>

          <h3>Für die KI und die Spielleitung (geheim)</h3>
          <p className="muted small">
            Diese Felder bilden die Rolle, die das Sprachmodell spielt. Je konkreter, desto besser:
            Sprechweise, Eigenarten, was der NPC weiß und was er auf keinen Fall verrät.
          </p>
          <div className="form-grid">
            <Field label="Persönlichkeit & Sprechweise" wide>
              <TextArea
                value={npc.personality}
                onChange={(personality) => set((draft) => void (draft.personality = personality))}
              />
            </Field>
            <Field label="Ziele & Motive" wide>
              <TextArea
                value={npc.goals}
                onChange={(goals) => set((draft) => void (draft.goals = goals))}
              />
            </Field>
            <Field label="Wissen & Geheimnisse" wide>
              <TextArea
                value={npc.secrets}
                onChange={(secrets) => set((draft) => void (draft.secrets = secrets))}
              />
            </Field>
            <Field label="Notizen nur für dich (gehen nicht an die KI)" wide>
              <TextArea
                value={npc.gmNotes}
                onChange={(gmNotes) => set((draft) => void (draft.gmNotes = gmNotes))}
              />
            </Field>
          </div>
          <ImageField
            label="Porträtbild (optional)"
            value={npc.imageUrl}
            maxSize={400}
            onChange={(imageUrl) =>
              set((draft) => {
                if (imageUrl) draft.imageUrl = imageUrl;
                else delete draft.imageUrl;
              })
            }
          />
          <DetailActions
            onDuplicate={() => {
              const copy = {
                ...structuredClone(npc),
                id: createId('npc'),
                name: `${npc.name} (Kopie)`,
              };
              update((draft) => void draft.npcs.splice(index + 1, 0, copy));
              setSelectedId(copy.id);
            }}
            onDelete={() => update((draft) => void draft.npcs.splice(index, 1))}
          />
        </div>
      ) : (
        <p className="muted">Lege links einen NPC an.</p>
      )}
    </ListDetail>
  );
}
