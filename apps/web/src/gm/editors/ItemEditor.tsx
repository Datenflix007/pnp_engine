import {
  EQUIP_SLOTS,
  EQUIP_SLOT_LABELS,
  ITEM_CATEGORIES,
  ITEM_CATEGORY_LABELS,
  ITEM_RARITIES,
  ITEM_RARITY_LABELS,
  createId,
  createItem,
  type ItemDef,
  type ItemEffect,
} from '@pnp-engine/shared';
import { useState } from 'react';
import { EmojiInput } from '../../components/fields';
import { Field, NumberInput, Select, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

const EFFECT_LABELS: Record<ItemEffect['kind'], string> = {
  heal: 'Heilt LP (bei Benutzung)',
  damage: 'Schadet LP (bei Benutzung)',
  gold: 'Gibt Geld (bei Benutzung)',
  attribute: 'Attributbonus (solange ausgerüstet)',
};

export const RARITY_COLORS: Record<ItemDef['rarity'], string> = {
  common: '#9a9183',
  uncommon: '#4f9d5d',
  rare: '#4a7fc1',
  epic: '#9b59b6',
  legendary: '#e0a526',
};

export function ItemEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const [filter, setFilter] = useState('');
  const item = useSelection(world.items, selectedId);
  const index = item ? world.items.findIndex((candidate) => candidate.id === item.id) : -1;
  const set = (recipe: (draft: ItemDef) => void) =>
    update((draft) => {
      const target = draft.items[index];
      if (target) recipe(target);
    });

  const visible = world.items.filter((candidate) =>
    `${candidate.name} ${ITEM_CATEGORY_LABELS[candidate.category]}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );

  return (
    <ListDetail
      entries={visible.map((candidate) => ({
        id: candidate.id,
        icon: candidate.icon,
        title: candidate.name,
        subtitle: `${ITEM_CATEGORY_LABELS[candidate.category]} · ${ITEM_RARITY_LABELS[candidate.rarity]}`,
        color: RARITY_COLORS[candidate.rarity],
      }))}
      selectedId={item?.id}
      onSelect={setSelectedId}
      addLabel="Item"
      emptyText="Noch keine Items."
      toolbar={
        <input
          type="search"
          placeholder="Suchen …"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      }
      onAdd={() => {
        const created = createItem();
        update((draft) => void draft.items.push(created));
        setSelectedId(created.id);
      }}
    >
      {item ? (
        <div className="card">
          <div className="detail-title">
            <EmojiInput
              value={item.icon}
              onChange={(icon) => set((draft) => void (draft.icon = icon))}
            />
            <TextInput
              value={item.name}
              onChange={(name) => set((draft) => void (draft.name = name))}
            />
          </div>
          <div className="form-grid">
            <Field label="Kategorie">
              <Select
                value={item.category}
                options={ITEM_CATEGORIES.map((value) => ({
                  value,
                  label: ITEM_CATEGORY_LABELS[value],
                }))}
                onChange={(category) => set((draft) => void (draft.category = category))}
              />
            </Field>
            <Field label="Seltenheit">
              <Select
                value={item.rarity}
                options={ITEM_RARITIES.map((value) => ({
                  value,
                  label: ITEM_RARITY_LABELS[value],
                }))}
                onChange={(rarity) => set((draft) => void (draft.rarity = rarity))}
              />
            </Field>
            <Field label="Gewicht">
              <NumberInput
                value={item.weight}
                min={0}
                step={0.1}
                onChange={(weight) => set((draft) => void (draft.weight = weight))}
              />
            </Field>
            <Field label={`Wert (${world.currencyName})`}>
              <NumberInput
                value={item.value}
                min={0}
                onChange={(value) => set((draft) => void (draft.value = value))}
              />
            </Field>
            <Field label="Beschreibung (sehen die Spieler)" wide>
              <TextArea
                value={item.description}
                onChange={(description) => set((draft) => void (draft.description = description))}
              />
            </Field>
          </div>

          <h3>Verhalten</h3>
          <div className="toggle-grid">
            <Toggle
              checked={item.stackable}
              label="Stapelbar (z. B. Tränke, Pfeile)"
              onChange={(value) => set((draft) => void (draft.stackable = value))}
            />
            <Toggle
              checked={item.usable}
              label="Benutzbar"
              onChange={(value) => set((draft) => void (draft.usable = value))}
            />
            <Toggle
              checked={item.consumeOnUse}
              label="Verbraucht sich beim Benutzen"
              onChange={(value) => set((draft) => void (draft.consumeOnUse = value))}
            />
            <Toggle
              checked={item.equippable}
              label="Ausrüstbar"
              onChange={(value) => set((draft) => void (draft.equippable = value))}
            />
          </div>
          {item.equippable ? (
            <Field label="Ausrüstungsplatz">
              <Select
                value={item.slot ?? 'hand'}
                options={EQUIP_SLOTS.map((value) => ({ value, label: EQUIP_SLOT_LABELS[value] }))}
                onChange={(slot) => set((draft) => void (draft.slot = slot))}
              />
            </Field>
          ) : null}

          <h3>Effekte</h3>
          {item.effects.length === 0 ? (
            <p className="muted small">Keine Effekte – reiner Erzählgegenstand.</p>
          ) : null}
          {item.effects.map((effect, effectIndex) => (
            <div className="row" key={effectIndex}>
              <Select
                value={effect.kind}
                options={(Object.keys(EFFECT_LABELS) as ItemEffect['kind'][]).map((kind) => ({
                  value: kind,
                  label: EFFECT_LABELS[kind],
                }))}
                onChange={(kind) =>
                  set((draft) => {
                    draft.effects[effectIndex] =
                      kind === 'attribute'
                        ? {
                            kind,
                            attributeId: world.attributes[0]?.id ?? '',
                            amount: effect.amount,
                          }
                        : { kind, amount: effect.amount };
                  })
                }
              />
              {effect.kind === 'attribute' ? (
                <Select
                  value={effect.attributeId}
                  options={world.attributes.map((attribute) => ({
                    value: attribute.id,
                    label: attribute.name,
                  }))}
                  onChange={(attributeId) =>
                    set((draft) => {
                      const target = draft.effects[effectIndex];
                      if (target?.kind === 'attribute') target.attributeId = attributeId;
                    })
                  }
                />
              ) : null}
              <div className="narrow">
                <NumberInput
                  value={effect.amount}
                  onChange={(amount) =>
                    set((draft) => {
                      const target = draft.effects[effectIndex];
                      if (target) target.amount = amount;
                    })
                  }
                />
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Effekt entfernen"
                onClick={() => set((draft) => void draft.effects.splice(effectIndex, 1))}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            className="ghost"
            onClick={() => set((draft) => void draft.effects.push({ kind: 'heal', amount: 2 }))}
          >
            + Effekt
          </button>

          <Field label="Notizen für die Spielleitung (geheim)" wide>
            <TextArea
              value={item.gmNotes}
              onChange={(gmNotes) => set((draft) => void (draft.gmNotes = gmNotes))}
            />
          </Field>
          <DetailActions
            onDuplicate={() => {
              const copy = {
                ...structuredClone(item),
                id: createId('item'),
                name: `${item.name} (Kopie)`,
              };
              update((draft) => void draft.items.splice(index + 1, 0, copy));
              setSelectedId(copy.id);
            }}
            onDelete={() =>
              update((draft) => {
                draft.items.splice(index, 1);
                for (const template of draft.characterTemplates) {
                  template.startingItems = template.startingItems.filter(
                    (stack) => stack.itemId !== item.id,
                  );
                }
                for (const map of draft.maps) {
                  for (const location of map.locations)
                    location.loot = location.loot.filter((stack) => stack.itemId !== item.id);
                }
              })
            }
          />
        </div>
      ) : (
        <p className="muted">Lege links dein erstes Item an.</p>
      )}
    </ListDetail>
  );
}
