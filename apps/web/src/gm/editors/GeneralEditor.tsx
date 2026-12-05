import { createAttribute, createTracker } from '@pnp-engine/shared';
import { EmojiInput, ImageField } from '../../components/fields';
import { Field, NumberInput, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';

export function GeneralEditor({ world, update }: EditorProps) {
  return (
    <div className="stack">
      <section className="card">
        <h2>Kampagne</h2>
        <div className="form-grid">
          <Field label="Name" wide>
            <TextInput
              value={world.name}
              onChange={(name) => update((draft) => void (draft.name = name))}
            />
          </Field>
          <Field label="Beschreibung (sehen alle in der Lobby)" wide>
            <TextArea
              value={world.description}
              onChange={(description) => update((draft) => void (draft.description = description))}
            />
          </Field>
          <Field label="Name der Währung">
            <TextInput
              value={world.currencyName}
              onChange={(currencyName) =>
                update((draft) => void (draft.currencyName = currencyName))
              }
            />
          </Field>
          <Field label="Kurzregeln (sehen die Spieler im Charakterbogen)" wide>
            <TextArea
              rows={4}
              value={world.rulesSummary}
              onChange={(rulesSummary) =>
                update((draft) => void (draft.rulesSummary = rulesSummary))
              }
            />
          </Field>
        </div>
        <ImageField
          label="Titelbild (Lobby und Beitritt)"
          value={world.coverImageUrl}
          maxSize={1200}
          onChange={(coverImageUrl) =>
            update((draft) => {
              if (coverImageUrl) draft.coverImageUrl = coverImageUrl;
              else delete draft.coverImageUrl;
            })
          }
        />
        <Toggle
          checked={world.useHitPoints}
          label="Lebenspunkte verwenden"
          onChange={(useHitPoints) => update((draft) => void (draft.useHitPoints = useHitPoints))}
        />
      </section>

      <section className="card">
        <h2>Uhren und Zähler</h2>
        <p className="muted">
          Gemeinsame Werte der Runde, z. B. Ansehen, Zeitdruck oder eine geheime Uhr der
          Gegenspieler. Die Spielleitung verändert sie live; öffentliche Zähler sehen alle.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th />
              <th>Name</th>
              <th>Min</th>
              <th>Max</th>
              <th>Start</th>
              <th>Für Spieler sichtbar</th>
              <th>Als Uhr</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {world.trackers.map((tracker, index) => (
              <tr key={tracker.id}>
                <td className="narrow-icon">
                  <EmojiInput
                    value={tracker.icon}
                    onChange={(icon) =>
                      update((draft) => void (draft.trackers[index]!.icon = icon))
                    }
                  />
                </td>
                <td>
                  <TextInput
                    value={tracker.name}
                    onChange={(name) =>
                      update((draft) => void (draft.trackers[index]!.name = name))
                    }
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={tracker.min}
                    onChange={(min) => update((draft) => void (draft.trackers[index]!.min = min))}
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={tracker.max}
                    onChange={(max) => update((draft) => void (draft.trackers[index]!.max = max))}
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={tracker.start}
                    onChange={(start) =>
                      update((draft) => void (draft.trackers[index]!.start = start))
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={tracker.public}
                    aria-label="Für Spieler sichtbar"
                    onChange={(event) =>
                      update((draft) => void (draft.trackers[index]!.public = event.target.checked))
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={tracker.clock}
                    aria-label="Als Uhr darstellen"
                    onChange={(event) =>
                      update((draft) => void (draft.trackers[index]!.clock = event.target.checked))
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Zähler entfernen"
                    onClick={() => update((draft) => void draft.trackers.splice(index, 1))}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="ghost"
          onClick={() => update((draft) => void draft.trackers.push(createTracker()))}
        >
          + Zähler
        </button>
      </section>

      <section className="card">
        <h2>Attribute</h2>
        <p className="muted">
          Die Werte, die jeder Charakter besitzt. Bei Proben zählt der Attributwert (plus Boni
          ausgerüsteter Items) – je nach Probe als Bonus oder als Zielwert.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Kürzel</th>
              <th>Min</th>
              <th>Max</th>
              <th>Standard</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {world.attributes.map((attribute, index) => (
              <tr key={attribute.id}>
                <td>
                  <TextInput
                    value={attribute.name}
                    onChange={(name) =>
                      update((draft) => void (draft.attributes[index]!.name = name))
                    }
                  />
                </td>
                <td className="narrow">
                  <TextInput
                    value={attribute.short}
                    maxLength={5}
                    onChange={(short) =>
                      update((draft) => void (draft.attributes[index]!.short = short))
                    }
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={attribute.min}
                    onChange={(min) => update((draft) => void (draft.attributes[index]!.min = min))}
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={attribute.max}
                    onChange={(max) => update((draft) => void (draft.attributes[index]!.max = max))}
                  />
                </td>
                <td className="narrow">
                  <NumberInput
                    value={attribute.default}
                    onChange={(value) =>
                      update((draft) => void (draft.attributes[index]!.default = value))
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Attribut entfernen"
                    onClick={() => {
                      if (window.confirm(`Attribut „${attribute.name}“ entfernen?`)) {
                        update((draft) => {
                          draft.attributes.splice(index, 1);
                        });
                      }
                    }}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="ghost"
          onClick={() =>
            update((draft) => {
              const attribute = createAttribute();
              draft.attributes.push(attribute);
              for (const template of draft.characterTemplates)
                template.attributes[attribute.id] = attribute.default;
            })
          }
        >
          + Attribut
        </button>
      </section>
    </div>
  );
}
