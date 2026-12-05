import { EVENT_KIND_LABELS, createEventTemplate, type EventTemplate } from '@pnp-engine/shared';
import { useState } from 'react';
import { EVENT_ICONS, EventSpecEditor, describeSpec } from '../../components/fields';
import { Field, TextInput } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions, ListDetail, useSelection } from './ListDetail';

export function EventTemplateEditor({ world, update }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const template = useSelection(world.eventTemplates, selectedId);
  const index = template
    ? world.eventTemplates.findIndex((candidate) => candidate.id === template.id)
    : -1;
  const set = (recipe: (draft: EventTemplate) => void) =>
    update((draft) => {
      const target = draft.eventTemplates[index];
      if (target) recipe(target);
    });
  return (
    <ListDetail
      entries={world.eventTemplates.map((candidate) => ({
        id: candidate.id,
        icon: EVENT_ICONS[candidate.spec.kind],
        title: candidate.name,
        subtitle: EVENT_KIND_LABELS[candidate.spec.kind],
      }))}
      selectedId={template?.id}
      onSelect={setSelectedId}
      addLabel="Ereignisvorlage"
      emptyText="Abstimmungen, Quicktime-Events, Proben und Countdowns vorbereiten – live mit einem Klick starten."
      onAdd={() => {
        const created = createEventTemplate();
        update((draft) => void draft.eventTemplates.push(created));
        setSelectedId(created.id);
      }}
    >
      {template ? (
        <div className="card">
          <Field label="Name der Vorlage" wide>
            <TextInput
              value={template.name}
              onChange={(name) => set((draft) => void (draft.name = name))}
            />
          </Field>
          <EventSpecEditor
            spec={template.spec}
            attributes={world.attributes}
            onChange={(spec) => set((draft) => void (draft.spec = spec))}
          />
          <p className="muted small">Vorschau: {describeSpec(template.spec)}</p>
          <DetailActions
            onDelete={() => update((draft) => void draft.eventTemplates.splice(index, 1))}
          />
        </div>
      ) : (
        <p className="muted">Lege links eine Vorlage an.</p>
      )}
    </ListDetail>
  );
}
