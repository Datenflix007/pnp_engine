import { findItem } from '@pnp-engine/shared';
import { useState } from 'react';
import { Glyph } from '../../components/Glyph';
import { MapView } from '../../components/MapView';
import { Empty } from '../../components/ui';
import type { LiveProps } from '../LiveView';

export function MapPanel({ session, act }: LiveProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const map = session.world.maps.find((candidate) => candidate.id === session.activeMapId);
  const revealed = new Set(map ? (session.revealed[map.id] ?? []) : []);
  const location = map?.locations.find((candidate) => candidate.id === selectedId);
  const characters = Object.values(session.characters);
  const claimed = characters.filter((character) => character.playerId !== undefined);
  const npcsOnMap = Object.values(session.npcs).filter(
    (npc) => npc.mapId === map?.id && npc.locationId,
  );

  return (
    <section className="map-panel">
      <div className="map-float map-float-top">
        <select
          aria-label="Aktive Karte"
          value={map?.id ?? ''}
          onChange={(event) => void act({ type: 'MAP_SET_ACTIVE', mapId: event.target.value })}
        >
          {!map ? <option value="">– keine Karte –</option> : null}
          {session.world.maps.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.name}
            </option>
          ))}
        </select>
        {map ? (
          <button
            type="button"
            className={session.presentation.mode === 'map' ? 'float-button active' : 'float-button'}
            title="Diese Karte auf der Leinwand zeigen"
            onClick={() => void act({ type: 'PRESENTATION_SET', presentation: { mode: 'map' } })}
          >
            <Glyph name="screen" size={16} />
            {session.presentation.mode === 'map' ? 'Auf der Leinwand' : 'Auf Leinwand zeigen'}
          </button>
        ) : null}
      </div>
      {map ? (
        <>
          <div className="map-fit" style={{ ['--aspect' as string]: map.aspect }}>
            <MapView
              imageUrl={map.imageUrl}
              aspect={map.aspect}
              selectedId={selectedId}
              locations={map.locations.map((candidate) => ({
                ...candidate,
                hidden: !revealed.has(candidate.id),
                linked: candidate.linkedMapId !== undefined,
              }))}
              tokens={[
                ...characters
                  .filter((character) => character.locationId)
                  .map((character) => ({
                    id: character.id,
                    locationId: character.locationId ?? '',
                    label: character.portrait,
                    imageUrl: character.imageUrl,
                    color: character.color,
                    title: character.name,
                    kind: 'character' as const,
                  })),
                ...npcsOnMap.map((npc) => ({
                  id: npc.id,
                  locationId: npc.locationId ?? '',
                  label: npc.portrait,
                  imageUrl: npc.imageUrl,
                  color: npc.color,
                  title: `${npc.name}${npc.visible ? '' : ' (verborgen)'}`,
                  kind: 'npc' as const,
                  dim: !npc.visible,
                })),
              ]}
              onLocationClick={(id) => setSelectedId(id === selectedId ? undefined : id)}
            />
          </div>
          {location ? (
            <div className="location-panel map-float">
              <div className="location-head">
                <span className="location-icon">{location.icon}</span>
                <h3>{location.name}</h3>
                <button
                  type="button"
                  className={revealed.has(location.id) ? 'secondary small' : 'small'}
                  onClick={() =>
                    void act({
                      type: 'LOCATION_REVEAL',
                      mapId: map.id,
                      locationId: location.id,
                      revealed: !revealed.has(location.id),
                    })
                  }
                >
                  <Glyph name={revealed.has(location.id) ? 'eyeOff' : 'eye'} size={16} />
                  {revealed.has(location.id) ? 'Verbergen' : 'Aufdecken'}
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Schließen"
                  onClick={() => setSelectedId(undefined)}
                >
                  <Glyph name="close" size={16} />
                </button>
              </div>
              {location.description ? <p>{location.description}</p> : null}
              {location.gmNotes ? <p className="gm-note">{location.gmNotes}</p> : null}
              <h4>Helden</h4>
              <div className="row wrap">
                <button
                  type="button"
                  disabled={claimed.length === 0}
                  onClick={() =>
                    void act({
                      type: 'CHARACTER_MOVE',
                      characterIds: claimed.map((character) => character.id),
                      locationId: location.id,
                    })
                  }
                >
                  <Glyph name="walk" size={16} /> Alle hierher
                </button>
                {characters.map((character) => (
                  <button
                    type="button"
                    key={character.id}
                    className={character.locationId === location.id ? 'chip active' : 'chip'}
                    title={`${character.name} hierher bewegen`}
                    onClick={() =>
                      void act({
                        type: 'CHARACTER_MOVE',
                        characterIds: [character.id],
                        locationId: location.id,
                      })
                    }
                  >
                    {character.portrait} {character.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              {Object.values(session.npcs).length > 0 ? (
                <>
                  <h4>NPCs hier</h4>
                  <div className="row wrap">
                    {Object.values(session.npcs)
                      .filter((npc) => npc.locationId === location.id && npc.mapId === map.id)
                      .map((npc) => (
                        <button
                          type="button"
                          key={npc.id}
                          className="chip active"
                          title={`${npc.name} von hier entfernen`}
                          onClick={() =>
                            void act({
                              type: 'NPC_UPDATE',
                              npcId: npc.id,
                              patch: { locationId: null },
                            })
                          }
                        >
                          {npc.portrait} {npc.name} <Glyph name="close" size={12} />
                        </button>
                      ))}
                    <select
                      className="inline-select"
                      value=""
                      aria-label="NPC hierher holen"
                      onChange={(event) =>
                        event.target.value &&
                        void act({
                          type: 'NPC_UPDATE',
                          npcId: event.target.value,
                          patch: { mapId: map.id, locationId: location.id },
                        })
                      }
                    >
                      <option value="">+ NPC hierher …</option>
                      {Object.values(session.npcs)
                        .filter((npc) => !(npc.locationId === location.id && npc.mapId === map.id))
                        .map((npc) => (
                          <option key={npc.id} value={npc.id}>
                            {npc.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              ) : null}
              {location.loot.length > 0 ? (
                <div className="loot">
                  <h4>Beute</h4>
                  {location.loot.map((stack, index) => {
                    const item = findItem(session.world, stack.itemId);
                    if (!item) return null;
                    return (
                      <div key={index} className="row wrap loot-row">
                        <span>
                          {item.icon} {stack.quantity}× {item.name}
                        </span>
                        {claimed.map((character) => (
                          <button
                            type="button"
                            key={character.id}
                            className="chip"
                            title={`${character.name} geben`}
                            onClick={() =>
                              void act(
                                {
                                  type: 'ITEM_GIVE',
                                  characterId: character.id,
                                  itemId: item.id,
                                  quantity: stack.quantity,
                                },
                                `${item.name} → ${character.name}`,
                              )
                            }
                          >
                            → {character.portrait}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : null}
              {location.linkedMapId ? (
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    void act({ type: 'MAP_SET_ACTIVE', mapId: location.linkedMapId ?? '' })
                  }
                >
                  ↪ Zur Karte „
                  {
                    session.world.maps.find((candidate) => candidate.id === location.linkedMapId)
                      ?.name
                  }
                  “ wechseln
                </button>
              ) : null}
            </div>
          ) : (
            <p className="map-hint">
              Ort anklicken, um ihn aufzudecken, Helden zu bewegen oder Beute zu verteilen.
            </p>
          )}
        </>
      ) : (
        <Empty>Diese Welt hat keine Karte.</Empty>
      )}
    </section>
  );
}
