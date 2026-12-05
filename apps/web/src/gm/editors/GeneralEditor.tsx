import { createAttribute } from '@pnp-engine/shared';
import { Field, NumberInput, TextArea, TextInput } from '../../components/ui';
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
        </div>
      </section>

      <section className="card">
        <h2>Attribute</h2>
        <p className="muted">
          Die Werte, die jeder Charakter besitzt. Bei Proben wird der Attributwert (plus Boni
          ausgerüsteter Items) zum Würfelwurf addiert.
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
