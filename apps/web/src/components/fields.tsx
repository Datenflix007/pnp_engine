import {
  EVENT_KIND_LABELS,
  QTE_MODE_LABELS,
  createEventSpec,
  type AttributeDef,
  type EventSpec,
  type ItemDef,
  type ItemStack,
} from '@pnp-engine/shared';
import { imageFileToDataUrl, pickFile } from '../lib/files';
import { Field, NumberInput, Select, TextArea, TextInput, Toggle, useToast } from './ui';

export function EmojiInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      className="emoji-input"
      type="text"
      value={value}
      maxLength={8}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Symbol (Emoji)"
    />
  );
}

export function ImageField({
  value,
  onChange,
  label = 'Bild',
  maxSize,
  onAspect,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  label?: string;
  maxSize?: number;
  onAspect?: (aspect: number) => void;
}) {
  const toast = useToast();
  const isData = value?.startsWith('data:');
  return (
    <Field label={label} hint="Hochladen (wird verkleinert gespeichert) oder Bild-URL eintragen.">
      <div className="image-field">
        {value ? (
          <img src={value} alt="" className="image-preview" />
        ) : (
          <span className="image-placeholder">Kein Bild</span>
        )}
        <div className="image-actions">
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              const file = await pickFile('image/*');
              if (!file) return;
              try {
                const { url, aspect } = await imageFileToDataUrl(file, maxSize);
                onChange(url);
                onAspect?.(Math.round(aspect * 100) / 100);
              } catch (error) {
                toast(
                  error instanceof Error ? error.message : 'Bild konnte nicht geladen werden.',
                  'error',
                );
              }
            }}
          >
            Hochladen …
          </button>
          <input
            type="url"
            placeholder="https://…"
            value={isData ? '' : (value ?? '')}
            onChange={(event) => onChange(event.target.value || undefined)}
          />
          {value ? (
            <button type="button" className="ghost danger" onClick={() => onChange(undefined)}>
              Entfernen
            </button>
          ) : null}
        </div>
      </div>
    </Field>
  );
}

export function ItemStackEditor({
  stacks,
  items,
  onChange,
  emptyText = 'Keine Gegenstände.',
}: {
  stacks: ItemStack[];
  items: ItemDef[];
  onChange: (stacks: ItemStack[]) => void;
  emptyText?: string;
}) {
  const options = items.map((item) => ({ value: item.id, label: `${item.icon} ${item.name}` }));
  return (
    <div className="stack-editor">
      {stacks.length === 0 ? <p className="muted small">{emptyText}</p> : null}
      {stacks.map((stack, index) => (
        <div className="row" key={`${stack.itemId}-${index}`}>
          <Select
            value={stack.itemId}
            options={
              items.some((item) => item.id === stack.itemId)
                ? options
                : [{ value: stack.itemId, label: '⚠ unbekannt' }, ...options]
            }
            onChange={(itemId) =>
              onChange(
                stacks.map((entry, position) =>
                  position === index ? { ...entry, itemId } : entry,
                ),
              )
            }
          />
          <div className="narrow">
            <NumberInput
              value={stack.quantity}
              min={1}
              onChange={(quantity) =>
                onChange(
                  stacks.map((entry, position) =>
                    position === index
                      ? { ...entry, quantity: Math.max(1, Math.round(quantity)) }
                      : entry,
                  ),
                )
              }
            />
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Entfernen"
            onClick={() => onChange(stacks.filter((_, position) => position !== index))}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="ghost"
        disabled={items.length === 0}
        onClick={() => {
          const first = items[0];
          if (first) onChange([...stacks, { itemId: first.id, quantity: 1 }]);
        }}
      >
        + Gegenstand
      </button>
      {items.length === 0 ? (
        <p className="muted small">Lege zuerst im Reiter „Items“ Gegenstände an.</p>
      ) : null}
    </div>
  );
}

export function EventSpecEditor({
  spec,
  attributes,
  onChange,
}: {
  spec: EventSpec;
  attributes: AttributeDef[];
  onChange: (spec: EventSpec) => void;
}) {
  const kindOptions = (Object.keys(EVENT_KIND_LABELS) as EventSpec['kind'][]).map((kind) => ({
    value: kind,
    label: EVENT_KIND_LABELS[kind],
  }));
  return (
    <div className="form-grid">
      <Field label="Art">
        <Select
          value={spec.kind}
          options={kindOptions}
          onChange={(kind) => onChange(createEventSpec(kind))}
        />
      </Field>
      {spec.kind === 'poll' ? (
        <>
          <Field label="Frage" wide>
            <TextInput
              value={spec.question}
              onChange={(question) => onChange({ ...spec, question })}
            />
          </Field>
          <Field label="Antwortmöglichkeiten" wide hint="Eine pro Zeile.">
            <TextArea
              rows={4}
              value={spec.options.join('\n')}
              onChange={(text) => onChange({ ...spec, options: text.split('\n') })}
            />
          </Field>
          <Field label="Zeitlimit (Sekunden, 0 = offen)">
            <NumberInput
              value={spec.durationSec}
              min={0}
              onChange={(durationSec) => onChange({ ...spec, durationSec })}
            />
          </Field>
          <Toggle
            checked={spec.anonymous}
            label="Geheime Wahl (nur Summen sichtbar)"
            onChange={(anonymous) => onChange({ ...spec, anonymous })}
          />
        </>
      ) : null}
      {spec.kind === 'qte' ? (
        <>
          <Field label="Aufforderung" wide>
            <TextInput value={spec.prompt} onChange={(prompt) => onChange({ ...spec, prompt })} />
          </Field>
          <Field label="Modus">
            <Select
              value={spec.mode}
              options={(Object.keys(QTE_MODE_LABELS) as (keyof typeof QTE_MODE_LABELS)[]).map(
                (mode) => ({ value: mode, label: QTE_MODE_LABELS[mode] }),
              )}
              onChange={(mode) =>
                onChange({
                  ...spec,
                  mode,
                  goal: mode === 'mash' ? 25 : mode === 'reaction' ? 600 : 5,
                })
              }
            />
          </Field>
          <Field
            label={
              spec.mode === 'mash'
                ? 'Benötigte Taps'
                : spec.mode === 'reaction'
                  ? 'Max. Reaktionszeit (ms)'
                  : 'Länge der Sequenz'
            }
          >
            <NumberInput
              value={spec.goal}
              min={1}
              onChange={(goal) => onChange({ ...spec, goal })}
            />
          </Field>
          <Field label="Zeitlimit (Sekunden)">
            <NumberInput
              value={spec.durationSec}
              min={2}
              onChange={(durationSec) => onChange({ ...spec, durationSec })}
            />
          </Field>
        </>
      ) : null}
      {spec.kind === 'check' ? (
        <>
          <Field label="Beschreibung" wide>
            <TextInput value={spec.prompt} onChange={(prompt) => onChange({ ...spec, prompt })} />
          </Field>
          <Field label="Attribut-Bonus">
            <Select
              value={spec.attributeId ?? ''}
              options={[
                { value: '', label: '– keiner –' },
                ...attributes.map((attribute) => ({ value: attribute.id, label: attribute.name })),
              ]}
              onChange={(attributeId) => {
                const { attributeId: _old, ...rest } = spec;
                void _old;
                onChange(attributeId ? { ...rest, attributeId } : rest);
              }}
            />
          </Field>
          <Field label="Würfel" hint="z. B. 1d20, 2W6+1">
            <TextInput value={spec.dice} onChange={(dice) => onChange({ ...spec, dice })} />
          </Field>
          <Field
            label={spec.rollUnder ? 'Modifikator auf den Zielwert' : 'Schwierigkeit (Mindestwert)'}
            hint={
              spec.rollUnder
                ? 'Erfolg, wenn Wurf ≤ Attribut + Modifikator (z. B. −1 = schwerer).'
                : 'Erfolg, wenn Wurf + Attribut ≥ Schwierigkeit.'
            }
          >
            <NumberInput
              value={spec.difficulty}
              onChange={(difficulty) => onChange({ ...spec, difficulty })}
            />
          </Field>
          <Field label="Zeitlimit (Sekunden, 0 = offen)">
            <NumberInput
              value={spec.durationSec}
              min={0}
              onChange={(durationSec) => onChange({ ...spec, durationSec })}
            />
          </Field>
          <Toggle
            checked={spec.rollUnder ?? false}
            label="Unterwürfeln (Wurf ≤ Attribut)"
            onChange={(rollUnder) =>
              onChange({
                ...spec,
                rollUnder,
                difficulty: rollUnder ? 0 : 12,
                dice: rollUnder ? '1d6' : '1d20',
              })
            }
          />
          <Toggle
            checked={spec.hideDifficulty}
            label="Schwierigkeit geheim halten"
            onChange={(hideDifficulty) => onChange({ ...spec, hideDifficulty })}
          />
        </>
      ) : null}
      {spec.kind === 'timer' ? (
        <>
          <Field label="Beschriftung" wide>
            <TextInput value={spec.label} onChange={(label) => onChange({ ...spec, label })} />
          </Field>
          <Field label="Dauer (Sekunden)">
            <NumberInput
              value={spec.durationSec}
              min={1}
              onChange={(durationSec) => onChange({ ...spec, durationSec })}
            />
          </Field>
        </>
      ) : null}
    </div>
  );
}

export function describeSpec(spec: EventSpec): string {
  switch (spec.kind) {
    case 'poll':
      return `${spec.question} (${spec.options.filter(Boolean).length} Optionen)`;
    case 'qte':
      return `${spec.prompt} · ${QTE_MODE_LABELS[spec.mode].split(' ')[0]} · ${spec.durationSec}s`;
    case 'check':
      return spec.rollUnder
        ? `${spec.prompt} · ${spec.dice} ≤ Attribut${spec.difficulty ? ` ${spec.difficulty > 0 ? '+' : '−'} ${Math.abs(spec.difficulty)}` : ''}`
        : `${spec.prompt} · ${spec.dice} gegen ${spec.difficulty}`;
    case 'timer':
      return `${spec.label} · ${spec.durationSec}s`;
  }
}

export const EVENT_ICONS: Record<EventSpec['kind'], string> = {
  poll: '🗳️',
  qte: '⚡',
  check: '🎲',
  timer: '⏳',
};
