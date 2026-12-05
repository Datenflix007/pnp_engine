import { PRESENTATION_MODE_LABELS, type PresentationMode } from '@pnp-engine/shared';
import { useState } from 'react';
import { Qr } from '../../components/Qr';
import { TrackerDisplay } from '../../components/Trackers';
import { Toggle, useAction } from '../../components/ui';
import { downloadJson, safeFileName } from '../../lib/files';
import { request } from '../../lib/socket';
import type { LiveProps } from '../LiveView';

const MODE_ICONS: Record<PresentationMode, string> = {
  lobby: '🔳',
  map: '🗺️',
  handout: '📃',
  message: '💬',
  event: '⚡',
  party: '🛡️',
  black: '⬛',
  stage: '📜',
  quests: '⚜️',
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function SessionPanel({ session, connection, act }: LiveProps) {
  const [message, setMessage] = useState(session.presentation.message ?? '');
  const run = useAction();
  const joinUrl = connection.meta?.joinUrls[0];
  const presentation = session.presentation;

  return (
    <div className="stack">
      <section className="card compact">
        <h2>Lobby</h2>
        {joinUrl ? (
          <div className="lobby-qr">
            <Qr text={`${joinUrl}/#/play`} size={120} />
            <div>
              <code>{joinUrl}</code>
              <p className="muted small">
                QR scannen oder Adresse öffnen. Leinwand: {joinUrl}/#/screen
              </p>
            </div>
          </div>
        ) : null}
        <Toggle
          checked={session.lobbyOpen}
          label={session.lobbyOpen ? 'Beitritt offen' : 'Beitritt geschlossen'}
          onChange={(open) => void act({ type: 'LOBBY_SET', open })}
        />
      </section>

      {session.world.trackers.length > 0 ? (
        <section className="card compact">
          <h2>Uhren &amp; Zähler</h2>
          <div className="tracker-list">
            {session.world.trackers.map((tracker) => (
              <TrackerDisplay
                key={tracker.id}
                tracker={{ ...tracker, value: session.trackers[tracker.id] ?? tracker.start }}
                onChange={(value) =>
                  void act({ type: 'TRACKER_SET', trackerId: tracker.id, value })
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {session.world.stages.length > 0 ? (
        <section className="card compact">
          <h2>{session.world.theme.stageLabel}</h2>
          <div className="stage-control">
            {session.world.stages.map((stage, index) => (
              <button
                type="button"
                key={stage.id}
                className={session.activeStageId === stage.id ? 'chip active' : 'chip'}
                title={stage.gmNotes || stage.intro}
                onClick={() => {
                  if (
                    session.activeStageId &&
                    session.activeStageId !== stage.id &&
                    !window.confirm(
                      `${session.world.theme.stageLabel} „${stage.title}“ starten? Karte und Leinwand wechseln.`,
                    )
                  )
                    return;
                  void act({ type: 'STAGE_START', stageId: stage.id }, `${stage.title} begonnen`);
                }}
              >
                {ROMAN[index] ?? index + 1}. {stage.title}
              </button>
            ))}
          </div>
          {(() => {
            const active = session.world.stages.find((stage) => stage.id === session.activeStageId);
            return active?.gmNotes ? (
              <p className="hint-box small stage-notes">{active.gmNotes}</p>
            ) : null;
          })()}
        </section>
      ) : null}

      <section className="card compact">
        <h2>Leinwand</h2>
        <div className="mode-grid">
          {(Object.keys(PRESENTATION_MODE_LABELS) as PresentationMode[]).map((mode) => (
            <button
              type="button"
              key={mode}
              className={presentation.mode === mode ? 'mode active' : 'mode'}
              disabled={
                (mode === 'handout' && session.world.handouts.length === 0) ||
                (mode === 'stage' && !session.activeStageId) ||
                (mode === 'quests' && session.world.quests.length === 0)
              }
              onClick={() =>
                void act({
                  type: 'PRESENTATION_SET',
                  presentation:
                    mode === 'handout'
                      ? {
                          mode,
                          handoutId: presentation.handoutId ?? session.world.handouts[0]?.id ?? '',
                        }
                      : mode === 'message'
                        ? { mode, message }
                        : { mode },
                })
              }
            >
              <span>{MODE_ICONS[mode]}</span>
              {PRESENTATION_MODE_LABELS[mode]}
            </button>
          ))}
        </div>
        {presentation.mode === 'handout' ? (
          <select
            value={presentation.handoutId ?? ''}
            onChange={(event) =>
              void act({
                type: 'PRESENTATION_SET',
                presentation: { mode: 'handout', handoutId: event.target.value },
              })
            }
          >
            {session.world.handouts.map((handout) => (
              <option key={handout.id} value={handout.id}>
                {handout.title}
              </option>
            ))}
          </select>
        ) : null}
        <div className="row">
          <input
            type="text"
            placeholder="Großer Text für alle …"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && message.trim())
                void act({ type: 'PRESENTATION_SET', presentation: { mode: 'message', message } });
            }}
          />
          <button
            type="button"
            className="secondary"
            disabled={!message.trim()}
            onClick={() =>
              void act({ type: 'PRESENTATION_SET', presentation: { mode: 'message', message } })
            }
          >
            Zeigen
          </button>
        </div>
      </section>

      <section className="card compact">
        <h2>Regeln</h2>
        <Toggle
          checked={session.settings.allowPlayerMovement}
          label="Spieler bewegen sich selbst"
          onChange={(allowPlayerMovement) =>
            void act({ type: 'SETTINGS_SET', settings: { allowPlayerMovement } })
          }
        />
        <Toggle
          checked={session.settings.allowTrade}
          label="Tauschen erlaubt"
          onChange={(allowTrade) => void act({ type: 'SETTINGS_SET', settings: { allowTrade } })}
        />
        <Toggle
          checked={session.settings.showPartyHp}
          label="LP der Gruppe sichtbar"
          onChange={(showPartyHp) => void act({ type: 'SETTINGS_SET', settings: { showPartyHp } })}
        />
      </section>

      <section className="card compact">
        <h2>Runde</h2>
        <div className="row wrap">
          <button
            type="button"
            className="ghost"
            onClick={() =>
              run(async () => {
                const data = await request<unknown>(connection.socket, (socket, ack) =>
                  socket.emit('session:export', ack),
                );
                downloadJson(`${safeFileName(session.world.name)}-spielstand.json`, data);
              })
            }
          >
            Spielstand sichern
          </button>
          <button
            type="button"
            className="ghost danger"
            onClick={() =>
              run(async () => {
                if (
                  !window.confirm(
                    'Runde beenden? Der Spielstand wird im Ordner data/archive abgelegt.',
                  )
                )
                  return;
                await request(connection.socket, (socket, ack) => socket.emit('session:end', ack));
              }, 'Runde beendet.')
            }
          >
            Runde beenden
          </button>
        </div>
      </section>
    </div>
  );
}
