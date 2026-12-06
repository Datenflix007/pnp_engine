import {
  createId,
  createLocation,
  createMap,
  type GameMap,
  type MapLocation,
} from '@pnp-engine/shared';
import { lazy, Suspense, useState } from 'react';
import { EmojiInput, ImageField, ItemStackEditor } from '../../components/fields';
import { MapView } from '../../components/MapView';
import { Field, NumberInput, Select, TextArea, TextInput, Toggle } from '../../components/ui';
import type { EditorProps } from '../WorldEditor';
import { DetailActions } from './ListDetail';

// Der Kartenzeichner ist groß (Stempel, Vorlagen) und wird erst beim Öffnen geladen.
const MapPainter = lazy(() =>
  import('./MapPainter').then((module) => ({ default: module.MapPainter })),
);

const LOCATION_ICONS = [
  '📍',
  '🏠',
  '🏰',
  '⛪',
  '🍺',
  '🌲',
  '⛰️',
  '🌊',
  '🕳️',
  '🪦',
  '🏚️',
  '⚔️',
  '💎',
  '🔮',
  '🚪',
  '🗝️',
  '⛺',
  '🌉',
];

export function MapEditor({ world, update }: EditorProps) {
  const [mapId, setMapId] = useState<string | undefined>(world.maps[0]?.id);
  const [locationId, setLocationId] = useState<string>();
  const [addMode, setAddMode] = useState(true);
  const [painting, setPainting] = useState(false);
  const map = world.maps.find((candidate) => candidate.id === mapId) ?? world.maps[0];
  const mapIndex = map ? world.maps.findIndex((candidate) => candidate.id === map.id) : -1;
  const location = map?.locations.find((candidate) => candidate.id === locationId);

  const setMap = (recipe: (draft: GameMap) => void) =>
    update((draft) => {
      const target = draft.maps[mapIndex];
      if (target) recipe(target);
    });
  const setLocation = (id: string, recipe: (draft: MapLocation) => void) =>
    setMap((draft) => {
      const target = draft.locations.find((candidate) => candidate.id === id);
      if (target) recipe(target);
    });

  return (
    <div className="map-editor">
      {painting && map ? (
        <Suspense
          fallback={<div className="painter painter-loading">Kartenzeichner wird geladen …</div>}
        >
          <MapPainter
            map={map}
            onClose={() => setPainting(false)}
            onSave={(drawing, imageUrl) =>
              setMap((draft) => {
                draft.drawing = drawing;
                draft.imageUrl = imageUrl;
                draft.aspect = Math.round((drawing.width / drawing.height) * 1000) / 1000;
              })
            }
          />
        </Suspense>
      ) : null}
      <div className="map-tabs">
        {world.maps.map((candidate) => (
          <button
            type="button"
            key={candidate.id}
            className={candidate.id === map?.id ? 'chip active' : 'chip'}
            onClick={() => {
              setMapId(candidate.id);
              setLocationId(undefined);
            }}
          >
            🗺️ {candidate.name}
          </button>
        ))}
        <button
          type="button"
          className="chip add"
          onClick={() => {
            const created = createMap({ name: `Karte ${world.maps.length + 1}` });
            update((draft) => void draft.maps.push(created));
            setMapId(created.id);
          }}
        >
          + Karte
        </button>
      </div>

      {map ? (
        <div className="map-editor-grid">
          <section className="map-canvas-pane">
            <div className="row map-toolbar">
              <Toggle
                checked={addMode}
                onChange={setAddMode}
                label="Klick auf die Karte setzt einen neuen Ort"
              />
              <span className="muted small grow">
                Orte ziehen zum Verschieben, anklicken zum Bearbeiten
              </span>
              <button type="button" className="primary" onClick={() => setPainting(true)}>
                {map.drawing ? 'Karte weiterzeichnen' : 'Karte zeichnen'}
              </button>
            </div>
            <MapView
              imageUrl={map.imageUrl}
              aspect={map.aspect}
              large
              selectedId={location?.id}
              locations={map.locations.map((candidate) => ({
                ...candidate,
                hidden: candidate.hiddenAtStart,
                linked: candidate.linkedMapId !== undefined,
              }))}
              tokens={world.npcs
                .filter((npc) => npc.mapId === map.id && npc.locationId)
                .map((npc) => ({
                  id: npc.id,
                  locationId: npc.locationId ?? '',
                  label: npc.portrait,
                  imageUrl: npc.imageUrl,
                  color: npc.color,
                  title: npc.name,
                  kind: 'npc' as const,
                  dim: npc.hiddenAtStart,
                }))}
              onLocationClick={setLocationId}
              onLocationMove={(id, x, y) => {
                setLocation(id, (draft) => {
                  draft.x = x;
                  draft.y = y;
                });
                setLocationId(id);
              }}
              {...(addMode
                ? {
                    onBackgroundClick: (x: number, y: number) => {
                      const created = createLocation({
                        x,
                        y,
                        name: `Ort ${map.locations.length + 1}`,
                      });
                      // Neuer Ort wird automatisch mit dem zuletzt gewählten verbunden.
                      if (location) created.connections.push(location.id);
                      setMap((draft) => void draft.locations.push(created));
                      setLocationId(created.id);
                    },
                  }
                : {})}
            />
            <p className="muted small">
              Gedimmte Orte sind zu Beginn verborgen und werden live von dir aufgedeckt. ↪ =
              Übergang zu einer anderen Karte.
            </p>
          </section>

          <aside className="map-side">
            {location ? (
              <div className="card">
                <div className="detail-title">
                  <EmojiInput
                    value={location.icon}
                    onChange={(icon) =>
                      setLocation(location.id, (draft) => void (draft.icon = icon))
                    }
                  />
                  <TextInput
                    value={location.name}
                    onChange={(name) =>
                      setLocation(location.id, (draft) => void (draft.name = name))
                    }
                  />
                  <input
                    type="color"
                    value={location.color}
                    aria-label="Farbe"
                    onChange={(event) =>
                      setLocation(location.id, (draft) => void (draft.color = event.target.value))
                    }
                  />
                </div>
                <div className="icon-picker">
                  {LOCATION_ICONS.map((icon) => (
                    <button
                      type="button"
                      key={icon}
                      onClick={() => setLocation(location.id, (draft) => void (draft.icon = icon))}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
                <Field label="Beschreibung (sehen die Spieler nach dem Aufdecken)" wide>
                  <TextArea
                    value={location.description}
                    onChange={(description) =>
                      setLocation(location.id, (draft) => void (draft.description = description))
                    }
                  />
                </Field>
                <Toggle
                  checked={location.hiddenAtStart}
                  label="Zu Beginn verborgen"
                  onChange={(value) =>
                    setLocation(location.id, (draft) => void (draft.hiddenAtStart = value))
                  }
                />
                <Field
                  label="Wege zu anderen Orten"
                  hint="Steuert, wohin Spieler bei freier Bewegung gehen dürfen."
                >
                  <div className="checkbox-list">
                    {map.locations
                      .filter((candidate) => candidate.id !== location.id)
                      .map((candidate) => {
                        const connected =
                          location.connections.includes(candidate.id) ||
                          candidate.connections.includes(location.id);
                        return (
                          <label key={candidate.id} className="checkbox">
                            <input
                              type="checkbox"
                              checked={connected}
                              onChange={(event) =>
                                setMap((draft) => {
                                  const self = draft.locations.find(
                                    (entry) => entry.id === location.id,
                                  );
                                  const other = draft.locations.find(
                                    (entry) => entry.id === candidate.id,
                                  );
                                  if (!self || !other) return;
                                  self.connections = self.connections.filter(
                                    (id) => id !== candidate.id,
                                  );
                                  other.connections = other.connections.filter(
                                    (id) => id !== location.id,
                                  );
                                  if (event.target.checked) self.connections.push(candidate.id);
                                })
                              }
                            />
                            {candidate.icon} {candidate.name}
                          </label>
                        );
                      })}
                  </div>
                </Field>
                <Field label="Übergang zu Karte">
                  <Select
                    value={location.linkedMapId ?? ''}
                    options={[
                      { value: '', label: '– keiner –' },
                      ...world.maps
                        .filter((candidate) => candidate.id !== map.id)
                        .map((candidate) => ({ value: candidate.id, label: candidate.name })),
                    ]}
                    onChange={(linkedMapId) =>
                      setLocation(location.id, (draft) => {
                        if (linkedMapId) draft.linkedMapId = linkedMapId;
                        else delete draft.linkedMapId;
                      })
                    }
                  />
                </Field>
                <h3>Beute an diesem Ort</h3>
                <ItemStackEditor
                  stacks={location.loot}
                  items={world.items}
                  emptyText="Keine Beute vorbereitet."
                  onChange={(loot) => setLocation(location.id, (draft) => void (draft.loot = loot))}
                />
                <Field label="Notizen für die Spielleitung" wide>
                  <TextArea
                    value={location.gmNotes}
                    onChange={(gmNotes) =>
                      setLocation(location.id, (draft) => void (draft.gmNotes = gmNotes))
                    }
                  />
                </Field>
                <DetailActions
                  onDelete={() => {
                    setMap((draft) => {
                      draft.locations = draft.locations.filter(
                        (candidate) => candidate.id !== location.id,
                      );
                      for (const other of draft.locations)
                        other.connections = other.connections.filter((id) => id !== location.id);
                    });
                    update((draft) => {
                      for (const npc of draft.npcs)
                        if (npc.locationId === location.id) delete npc.locationId;
                    });
                    setLocationId(undefined);
                  }}
                />
              </div>
            ) : (
              <div className="card">
                <h2>Karte</h2>
                <Field label="Name">
                  <TextInput
                    value={map.name}
                    onChange={(name) => setMap((draft) => void (draft.name = name))}
                  />
                </Field>
                <Field label="Beschreibung">
                  <TextArea
                    value={map.description}
                    onChange={(description) =>
                      setMap((draft) => void (draft.description = description))
                    }
                  />
                </Field>
                <div className="paint-callout">
                  <p>
                    {map.drawing
                      ? 'Dieses Kartenbild stammt aus dem Kartenzeichner.'
                      : 'Zeichne die Karte selbst – mit Vorlagen, Gelände-Pinseln und über 130 Stempeln im Stil der Buchmalerei – oder lade ein Bild hoch.'}
                  </p>
                  <button type="button" className="primary" onClick={() => setPainting(true)}>
                    {map.drawing ? 'Karte weiterzeichnen' : 'Karte zeichnen'}
                  </button>
                </div>
                <ImageField
                  label="Oder eigenes Kartenbild"
                  value={map.imageUrl}
                  maxSize={2000}
                  onAspect={(aspect) => setMap((draft) => void (draft.aspect = aspect))}
                  onChange={(imageUrl) =>
                    setMap((draft) => {
                      if (imageUrl) draft.imageUrl = imageUrl;
                      else delete draft.imageUrl;
                      // Ein hochgeladenes Bild ersetzt die Zeichnung.
                      delete draft.drawing;
                    })
                  }
                />
                <Field label="Seitenverhältnis (Breite ÷ Höhe)">
                  <NumberInput
                    value={map.aspect}
                    min={0.25}
                    max={4}
                    step={0.05}
                    onChange={(aspect) => setMap((draft) => void (draft.aspect = aspect))}
                  />
                </Field>
                <p className="muted small">
                  {map.locations.length} Orte · Wähle einen Ort auf der Karte, um ihn zu bearbeiten.
                </p>
                <DetailActions
                  onDuplicate={() => {
                    const copy = {
                      ...structuredClone(map),
                      id: createId('map'),
                      name: `${map.name} (Kopie)`,
                    };
                    update((draft) => void draft.maps.push(copy));
                    setMapId(copy.id);
                  }}
                  onDelete={() => {
                    update((draft) => {
                      draft.maps.splice(mapIndex, 1);
                      for (const npc of draft.npcs) {
                        if (npc.mapId === map.id) {
                          delete npc.mapId;
                          delete npc.locationId;
                        }
                      }
                    });
                    setMapId(undefined);
                  }}
                />
              </div>
            )}
            {location ? (
              <button type="button" className="ghost" onClick={() => setLocationId(undefined)}>
                ← Karteneinstellungen
              </button>
            ) : null}
          </aside>
        </div>
      ) : (
        <div className="card center-card">
          <p>Noch keine Karte. Lege eine an und setze per Klick deine Orte darauf.</p>
        </div>
      )}
    </div>
  );
}
