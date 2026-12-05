import { findItem } from '@pnp-engine/shared';
import { useState } from 'react';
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
    <section className="card map-panel">
      <div className="row map-panel-head">
        <h2>Karte</h2>
        <select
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
            className="ghost small"
            onClick={() => void act({ type: 'PRESENTATION_SET', presentation: { mode: 'map' } })}
          >
            📺 auf Leinwand
          </button>
        ) : null}
      </div>
      {map ? (
        <>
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
            onLocationClick={setSelectedId}
          />
          {location ? (
            <div className="location-panel">
              <div className="row">
                <h3>
                  {location.icon} {location.name}
                </h3>
                <button
                  type="button"
                  className={revealed.has(location.id) ? 'ghost small' : 'accent small'}
                  onClick={() =>
                    void act({
                      type: 'LOCATION_REVEAL',
                      mapId: map.id,
                      locationId: location.id,
                      revealed: !revealed.has(location.id),
                    })
                  }
                >
                  {revealed.has(location.id) ? '🙈 Verbergen' : '👁 Aufdecken'}
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Auswahl aufheben"
                  onClick={() => setSelectedId(undefined)}
                >
                  ✕
                </button>
              </div>
              {location.description ? <p>{location.description}</p> : null}
              {location.gmNotes ? <p className="gm-note">🔒 {location.gmNotes}</p> : null}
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
                  🚶 Ganze Gruppe hierher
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
                <div className="row wrap">
                  <span className="muted small">NPC platzieren:</span>
                  {Object.values(session.npcs).map((npc) => (
                    <button
                      type="button"
                      key={npc.id}
                      className={
                        npc.locationId === location.id && npc.mapId === map.id
                          ? 'chip active'
                          : 'chip'
                      }
                      onClick={() =>
                        void act({
                          type: 'NPC_UPDATE',
                          npcId: npc.id,
                          patch:
                            npc.locationId === location.id && npc.mapId === map.id
                              ? { locationId: null }
                              : { mapId: map.id, locationId: location.id },
                        })
                      }
                    >
                      {npc.portrait} {npc.name}
                    </button>
                  ))}
                </div>
              ) : null}
              {location.loot.length > 0 ? (
                <div className="loot">
                  <strong>Beute:</strong>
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
            <p className="muted small">
              Ort anklicken: aufdecken, Gruppe bewegen, NPCs platzieren, Beute verteilen.
            </p>
          )}
        </>
      ) : (
        <Empty>Diese Welt hat keine Karte.</Empty>
      )}
    </section>
  );
}
