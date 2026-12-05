import { createHandout, type Handout } from '@pnp-engine/shared';
import { useState } from 'react';
import { ImageField } from '../../components/fields';
import { Field, TextArea, TextInput } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export function HandoutEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const handout = useSelection(world.handouts, selectedId);
  const index = handout ? world.handouts.findIndex((candidate) => candidate.id === handout.id) : -1;
  const set = (recipe: (draft: Handout) => void) =>
    update((draft) => {
      const target = draft.handouts[index];
      if (target) recipe(target);
    });
  return (
    <ListDetail
      entries={world.handouts.map((candidate) => ({
        id: candidate.id,
        icon: candidate.imageUrl ? '🖼️' : '📃',
        title: candidate.title,
      }))}
      selectedId={handout?.id}
      onSelect={setSelectedId}
      addLabel="Handout"
      emptyText="Briefe, Aushänge, Bilder – live auf der Leinwand zeigen."
      onAdd={() => {
        const created = createHandout();
        update((draft) => void draft.handouts.push(created));
        setSelectedId(created.id);
      }}
    >
      {handout ? (
        <div className="card">
          <Field label="Titel" wide>
            <TextInput
              value={handout.title}
              onChange={(title) => set((draft) => void (draft.title = title))}
            />
          </Field>
          <Field label="Text" wide>
            <TextArea
              rows={8}
              value={handout.text}
              onChange={(text) => set((draft) => void (draft.text = text))}
            />
          </Field>
          <ImageField
            value={handout.imageUrl}
            onChange={(imageUrl) =>
              set((draft) => {
                if (imageUrl) draft.imageUrl = imageUrl;
                else delete draft.imageUrl;
              })
            }
          />
          <DetailActions onDelete={() => update((draft) => void draft.handouts.splice(index, 1))} />
        </div>
      ) : (
        <p className="muted">Lege links ein Handout an.</p>
      )}
    </ListDetail>
  );
}
