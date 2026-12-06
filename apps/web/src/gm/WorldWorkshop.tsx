import {
  createEmptyWorld,
  normalizeWorld,
  type World,
  type WorldSummary,
} from '@pnp-engine/shared';
import { useCallback, useEffect, useState } from 'react';
import { Empty, useAction } from '../components/ui';
import { downloadJson, pickFile, safeFileName } from '../lib/files';
import { request, type GameSocket } from '../lib/socket';
import type { WorldRepository } from '../lib/worlds';
import { WorldEditor } from './WorldEditor';

interface WorldWorkshopProps {
  repository: WorldRepository;
  /** Vom Server gelieferte Liste (aktualisiert sich live). */
  worlds?: WorldSummary[] | undefined;
  activeWorldId?: string | undefined;
  socket?: GameSocket | undefined;
  onStarted?: () => void;
}

export function WorldWorkshop({
  repository,
  worlds: liveWorlds,
  activeWorldId,
  socket,
  onStarted,
}: WorldWorkshopProps) {
  const [worlds, setWorlds] = useState<WorldSummary[]>(liveWorlds ?? []);
  const [editing, setEditing] = useState<World>();
  const run = useAction();

  const reload = useCallback(async () => {
    if (liveWorlds) setWorlds(liveWorlds);
    else setWorlds(await repository.list());
  }, [repository, liveWorlds]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (editing) {
    return (
      <WorldEditor
        initial={editing}
        repository={repository}
        isLive={activeWorldId === editing.id}
        socket={socket}
        onClose={() => {
          setEditing(undefined);
          void reload();
        }}
      />
    );
  }

  const open = (id: string) => run(async () => setEditing(await repository.get(id)));

  return (
    <div className="workshop">
      <div className="section-head">
        <div>
          <h1>Welten &amp; Kampagnen</h1>
          <p className="muted">
            Eine Welt enthält alles, was du vorbereitest: Items, Charaktervorlagen, NPCs, Karten mit
            Orten, Handouts und Ereignisvorlagen.{' '}
            {repository.kind === 'browser'
              ? 'Hier offline gespeichert – exportiere die Datei und importiere sie später am Spielserver.'
              : 'Gespeichert auf dem Spielserver.'}
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            onClick={() =>
              run(async () => {
                const world = await repository.save(createEmptyWorld());
                setEditing(world);
              })
            }
          >
            + Neue Welt
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              run(async () => {
                const file = await pickFile('application/json,.json');
                if (!file) return;
                const world = normalizeWorld(JSON.parse(await file.text()));
                const existing = worlds.some((candidate) => candidate.id === world.id);
                if (
                  existing &&
                  !window.confirm(`„${world.name}“ existiert bereits. Überschreiben?`)
                )
                  return;
                await repository.save(world);
                await reload();
              }, 'Welt importiert.')
            }
          >
            Importieren …
          </button>
        </div>
      </div>

      {worlds.length === 0 ? <Empty>Noch keine Welten.</Empty> : null}
      <div className="world-grid">
        {worlds.map((world) => (
          <article
            key={world.id}
            className={`card world-card${world.id === activeWorldId ? ' is-live' : ''}`}
          >
            <header>
              <h2>{world.name}</h2>
              {world.id === activeWorldId ? (
                <span className="pill live-pill">läuft gerade</span>
              ) : null}
            </header>
            <p className="muted world-description">{world.description || 'Keine Beschreibung.'}</p>
            <p className="counts">
              {world.counts.templates} Figuren, {world.counts.npcs} NPCs, {world.counts.maps}{' '}
              {world.counts.maps === 1 ? 'Karte' : 'Karten'}, {world.counts.items} Gegenstände
            </p>
            <div className="world-actions">
              {socket ? (
                <button
                  type="button"
                  onClick={() =>
                    run(async () => {
                      if (
                        activeWorldId &&
                        !window.confirm(
                          'Die laufende Runde wird beendet (und archiviert). Neue Runde starten?',
                        )
                      )
                        return;
                      await request(socket, (s, ack) => s.emit('session:start', world.id, ack));
                      onStarted?.();
                    }, 'Runde gestartet – Spieler können jetzt beitreten.')
                  }
                >
                  ▶ Runde starten
                </button>
              ) : null}
              <button
                type="button"
                className={socket ? 'secondary' : ''}
                onClick={() => open(world.id)}
              >
                Vorbereiten
              </button>
              <details className="more-menu">
                <summary aria-label="Weitere Aktionen">⋯</summary>
                <div className="more-menu-list">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() =>
                      run(async () => {
                        const full = await repository.get(world.id);
                        downloadJson(`${safeFileName(full.name)}.pnpworld.json`, full);
                      })
                    }
                  >
                    Exportieren
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() =>
                      run(async () => {
                        const full = await repository.get(world.id);
                        const copy = normalizeWorld({
                          ...full,
                          id: undefined,
                          name: `${full.name} (Kopie)`,
                        });
                        await repository.save(copy);
                        await reload();
                      })
                    }
                  >
                    Duplizieren
                  </button>
                  <button
                    type="button"
                    className="ghost danger"
                    onClick={() =>
                      run(async () => {
                        if (
                          !window.confirm(
                            `„${world.name}“ endgültig löschen? Exportiere sie vorher, wenn du sie behalten willst.`,
                          )
                        )
                          return;
                        await repository.remove(world.id);
                        await reload();
                      })
                    }
                  >
                    Löschen
                  </button>
                </div>
              </details>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
