import { createCharacterTemplate, createId, type CharacterTemplate } from '@pnp-engine/shared';
import { useState } from 'react';
import { EmojiInput, ImageField, ItemStackEditor } from '../../components/fields';
import { Field, NumberInput, TextArea, TextInput } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export function CharacterTemplateEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const template = useSelection(world.characterTemplates, selectedId);
  const index = template
    ? world.characterTemplates.findIndex((candidate) => candidate.id === template.id)
    : -1;
  const set = (recipe: (draft: CharacterTemplate) => void) =>
    update((draft) => {
      const target = draft.characterTemplates[index];
      if (target) recipe(target);
    });

  return (
    <ListDetail
      entries={world.characterTemplates.map((candidate) => ({
        id: candidate.id,
        icon: candidate.portrait,
        title: candidate.name,
        subtitle: candidate.concept,
        color: candidate.color,
      }))}
      selectedId={template?.id}
      onSelect={setSelectedId}
      addLabel="Charaktervorlage"
      emptyText="Noch keine Vorlagen. Jede Vorlage wird in der Runde zu einem wählbaren Charakter."
      onAdd={() => {
        const created = createCharacterTemplate(world);
        update((draft) => void draft.characterTemplates.push(created));
        setSelectedId(created.id);
      }}
    >
      {template ? (
        <div className="card">
          <div className="detail-title">
            <EmojiInput
              value={template.portrait}
              onChange={(portrait) => set((draft) => void (draft.portrait = portrait))}
            />
            <TextInput
              value={template.name}
              onChange={(name) => set((draft) => void (draft.name = name))}
            />
            <input
              type="color"
              value={template.color}
              aria-label="Farbe"
              onChange={(event) => set((draft) => void (draft.color = event.target.value))}
            />
          </div>
          <div className="form-grid">
            <Field label="Klasse / Beruf / Konzept">
              <TextInput
                value={template.concept}
                onChange={(concept) => set((draft) => void (draft.concept = concept))}
              />
            </Field>
            <Field label="Lebenspunkte (max.)">
              <NumberInput
                value={template.maxHp}
                min={1}
                onChange={(maxHp) => set((draft) => void (draft.maxHp = maxHp))}
              />
            </Field>
            <Field label={`Start-${world.currencyName}`}>
              <NumberInput
                value={template.gold}
                min={0}
                onChange={(gold) => set((draft) => void (draft.gold = gold))}
              />
            </Field>
            <Field label="Inventarplätze" hint="0 = unbegrenzt">
              <NumberInput
                value={template.inventorySlots}
                min={0}
                onChange={(slots) => set((draft) => void (draft.inventorySlots = slots))}
              />
            </Field>
            <Field label="Beschreibung (öffentlich, in der Charakterwahl)" wide>
              <TextArea
                value={template.description}
                onChange={(description) => set((draft) => void (draft.description = description))}
              />
            </Field>
          </div>

          <h3>Attribute</h3>
          <div className="attribute-grid">
            {world.attributes.map((attribute) => (
              <Field
                key={attribute.id}
                label={`${attribute.name} (${attribute.min}–${attribute.max})`}
              >
                <NumberInput
                  value={template.attributes[attribute.id] ?? attribute.default}
                  min={attribute.min}
                  max={attribute.max}
                  onChange={(value) =>
                    set(
                      (draft) =>
                        void (draft.attributes[attribute.id] = Math.min(
                          attribute.max,
                          Math.max(attribute.min, value),
                        )),
                    )
                  }
                />
              </Field>
            ))}
          </div>

          <h3>Startausrüstung</h3>
          <ItemStackEditor
            stacks={template.startingItems}
            items={world.items}
            onChange={(stacks) => set((draft) => void (draft.startingItems = stacks))}
          />

          <h3>Fähigkeiten</h3>
          {template.abilities.map((ability, abilityIndex) => (
            <div className="ability-row" key={abilityIndex}>
              <TextInput
                value={ability.name}
                placeholder="Name"
                onChange={(name) =>
                  set((draft) => void (draft.abilities[abilityIndex]!.name = name))
                }
              />
              <TextInput
                value={ability.description}
                placeholder="Wirkung"
                onChange={(description) =>
                  set((draft) => void (draft.abilities[abilityIndex]!.description = description))
                }
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Fähigkeit entfernen"
                onClick={() => set((draft) => void draft.abilities.splice(abilityIndex, 1))}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            className="ghost"
            onClick={() => set((draft) => void draft.abilities.push({ name: '', description: '' }))}
          >
            + Fähigkeit
          </button>

          <div className="form-grid">
            <Field label="Geheimwissen (sieht nur der Spieler dieses Charakters)" wide>
              <TextArea
                value={template.secret}
                onChange={(secret) => set((draft) => void (draft.secret = secret))}
              />
            </Field>
            <Field label="Notizen für die Spielleitung" wide>
              <TextArea
                value={template.gmNotes}
                onChange={(gmNotes) => set((draft) => void (draft.gmNotes = gmNotes))}
              />
            </Field>
          </div>
          <ImageField
            label="Porträtbild (optional)"
            value={template.imageUrl}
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
                ...structuredClone(template),
                id: createId('tpl'),
                name: `${template.name} (Kopie)`,
              };
              update((draft) => void draft.characterTemplates.splice(index + 1, 0, copy));
              setSelectedId(copy.id);
            }}
            onDelete={() => update((draft) => void draft.characterTemplates.splice(index, 1))}
          />
        </div>
      ) : (
        <p className="muted">Lege links eine Charaktervorlage an.</p>
      )}
    </ListDetail>
  );
}
