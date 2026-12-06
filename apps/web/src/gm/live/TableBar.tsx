import { PRESENTATION_MODE_LABELS, type PresentationMode } from '@pnp-engine/shared';
import { useState } from 'react';
import { Glyph } from '../../components/Glyph';
import { Popover } from '../../components/Popover';
import { Qr } from '../../components/Qr';
import { ClockFace } from '../../components/Trackers';
import { Toggle, useAction } from '../../components/ui';
import { downloadJson, safeFileName } from '../../lib/files';
import { request } from '../../lib/socket';
import type { LiveProps } from '../LiveView';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const SCREEN_MODES: { mode: PresentationMode; glyph: string }[] = [
  { mode: 'lobby', glyph: 'invite' },
  { mode: 'map', glyph: 'map' },
  { mode: 'stage', glyph: 'scroll' },
  { mode: 'handout', glyph: 'book' },
  { mode: 'quests', glyph: 'quill' },
  { mode: 'party', glyph: 'hero' },
  { mode: 'event', glyph: 'bolt' },
  { mode: 'message', glyph: 'chat' },
  { mode: 'black', glyph: 'stop' },
];

/**
 * Leiste über dem Spieltisch – nach dem Vorbild der Szenen-Navigation in
 * virtuellen Spieltischen: Kapitel wechseln, Uhren stellen, Leinwand steuern,
 * Spieler einladen und die Runde verwalten.
 */
export function TableBar({ session, connection, act }: LiveProps) {
  const label = session.world.theme.stageLabel;
  const activeStage = session.world.stages.find((stage) => stage.id === session.activeStageId);
  const [notesOpen, setNotesOpen] = useState(false);

  return (
    <div className="table-bar">
      <div className="table-bar-row">
        {session.world.stages.length > 0 ? (
          <nav className="scene-nav" aria-label={label}>
            {session.world.stages.map((stage, index) => (
              <button
                type="button"
                key={stage.id}
                className={session.activeStageId === stage.id ? 'scene active' : 'scene'}
                title={stage.intro || stage.title}
                onClick={() => {
                  if (session.activeStageId === stage.id) {
                    setNotesOpen(!notesOpen);
                    return;
                  }
                  if (
                    session.activeStageId &&
                    !window.confirm(
                      `${label} „${stage.title}“ beginnen? Karte und Leinwand wechseln.`,
                    )
                  )
                    return;
                  void act({ type: 'STAGE_START', stageId: stage.id }, `${stage.title} begonnen`);
                }}
              >
                <span className="scene-number">{ROMAN[index] ?? index + 1}</span>
                <span className="scene-title">{stage.title}</span>
              </button>
            ))}
          </nav>
        ) : (
          <span className="table-world">{session.world.name}</span>
        )}

        <div className="table-tools">
          <InviteMenu session={session} connection={connection} act={act} />
          <ScreenMenu session={session} connection={connection} act={act} />
          <RoundMenu session={session} connection={connection} act={act} />
        </div>
      </div>

      {session.world.trackers.length > 0 ? (
        <div className="tracker-strip">
          {session.world.trackers.map((tracker) => {
            const value = session.trackers[tracker.id] ?? tracker.start;
            const set = (next: number) =>
              void act({
                type: 'TRACKER_SET',
                trackerId: tracker.id,
                value: Math.max(tracker.min, Math.min(tracker.max, next)),
              });
            return (
              <div
                key={tracker.id}
                className={tracker.public ? 'tracker-chip' : 'tracker-chip secret'}
                title={`${tracker.description || tracker.name}${tracker.public ? '' : ' – nur für dich sichtbar'}`}
              >
                {tracker.clock ? (
                  <ClockFace
                    value={value - tracker.min}
                    max={tracker.max - tracker.min}
                    size={22}
                  />
                ) : (
                  <span className="tracker-chip-icon">{tracker.icon}</span>
                )}
                <span className="tracker-chip-name">{tracker.name}</span>
                <button
                  type="button"
                  aria-label={`${tracker.name} verringern`}
                  disabled={value <= tracker.min}
                  onClick={() => set(value - 1)}
                >
                  <Glyph name="minus" size={14} />
                </button>
                <strong className="tracker-chip-value">{value}</strong>
                <button
                  type="button"
                  aria-label={`${tracker.name} erhöhen`}
                  disabled={value >= tracker.max}
                  onClick={() => set(value + 1)}
                >
                  <Glyph name="plus" size={14} />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {activeStage?.gmNotes && notesOpen ? (
        <div className="stage-notes-bar">
          <strong>Ablauf:</strong> {activeStage.gmNotes}
          <button
            type="button"
            className="icon-button"
            aria-label="Ablauf schließen"
            onClick={() => setNotesOpen(false)}
          >
            <Glyph name="close" size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function InviteMenu({ session, connection, act }: LiveProps) {
  const joinUrl = connection.meta?.joinUrls[0];
  const waiting = Object.values(session.players).filter((player) => !player.characterId).length;
  return (
    <Popover
      align="end"
      title="Spieler einladen"
      label={
        <>
          <Glyph name="invite" size={18} />
          <span className="tool-label">Einladen</span>
          <span className={session.lobbyOpen ? 'tool-state ok' : 'tool-state'}>
            {session.lobbyOpen ? 'offen' : 'zu'}
          </span>
          {waiting ? <span className="tab-badge">{waiting}</span> : null}
        </>
      }
    >
      <div className="invite">
        {joinUrl ? <Qr text={`${joinUrl}/#/play`} size={180} /> : null}
        <div className="invite-text">
          <p>Mit dem Handy scannen oder im Browser öffnen:</p>
          {connection.meta?.joinUrls.map((url) => (
            <code key={url}>{url}</code>
          ))}
          <p className="muted small">Leinwand am Fernseher: {joinUrl}/#/screen</p>
          <Toggle
            checked={session.lobbyOpen}
            label="Neue Spieler dürfen beitreten"
            onChange={(open) => void act({ type: 'LOBBY_SET', open })}
          />
        </div>
      </div>
    </Popover>
  );
}

function ScreenMenu({ session, act }: LiveProps) {
  const presentation = session.presentation;
  const [message, setMessage] = useState(presentation.message ?? '');
  const show = (mode: PresentationMode) =>
    void act({
      type: 'PRESENTATION_SET',
      presentation:
        mode === 'handout'
          ? { mode, handoutId: presentation.handoutId ?? session.world.handouts[0]?.id ?? '' }
          : mode === 'message'
            ? { mode, message }
            : { mode },
    });
  return (
    <Popover
      align="end"
      title="Was zeigt die Leinwand?"
      label={
        <>
          <Glyph name="screen" size={18} />
          <span className="tool-label">Leinwand</span>
          <span className="tool-state">{PRESENTATION_MODE_LABELS[presentation.mode]}</span>
          <Glyph name="chevron" size={14} />
        </>
      }
    >
      <div className="screen-menu">
        <div className="screen-modes">
          {SCREEN_MODES.map(({ mode, glyph }) => (
            <button
              type="button"
              key={mode}
              className={presentation.mode === mode ? 'screen-mode active' : 'screen-mode'}
              disabled={
                (mode === 'handout' && session.world.handouts.length === 0) ||
                (mode === 'stage' && !session.activeStageId) ||
                (mode === 'quests' && session.world.quests.length === 0) ||
                (mode === 'message' && !message.trim())
              }
              onClick={() => show(mode)}
            >
              <Glyph name={glyph} size={20} />
              {PRESENTATION_MODE_LABELS[mode]}
            </button>
          ))}
        </div>
        {session.world.handouts.length > 0 ? (
          <label className="field-inline-light">
            Handout
            <select
              value={presentation.handoutId ?? session.world.handouts[0]?.id ?? ''}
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
          </label>
        ) : null}
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            if (message.trim()) show('message');
          }}
        >
          <input
            type="text"
            placeholder="Großer Text, z. B. „Zwei Stunden später …“"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <button type="submit" className="secondary" disabled={!message.trim()}>
            Zeigen
          </button>
        </form>
      </div>
    </Popover>
  );
}

function RoundMenu({ session, connection, act }: LiveProps) {
  const run = useAction();
  return (
    <Popover
      align="end"
      title="Runde"
      label={<Glyph name="gear" size={18} />}
      className="icon-only"
    >
      {(close) => (
        <div className="round-menu">
          <h4>Regeln für diese Runde</h4>
          <Toggle
            checked={session.settings.allowPlayerMovement}
            label="Spieler bewegen sich selbst auf der Karte"
            onChange={(allowPlayerMovement) =>
              void act({ type: 'SETTINGS_SET', settings: { allowPlayerMovement } })
            }
          />
          <Toggle
            checked={session.settings.allowTrade}
            label="Spieler dürfen tauschen"
            onChange={(allowTrade) => void act({ type: 'SETTINGS_SET', settings: { allowTrade } })}
          />
          <Toggle
            checked={session.settings.showPartyHp}
            label="Lebenspunkte der Gruppe sichtbar"
            onChange={(showPartyHp) =>
              void act({ type: 'SETTINGS_SET', settings: { showPartyHp } })
            }
          />
          <hr />
          <button
            type="button"
            className="menu-item"
            onClick={() =>
              run(async () => {
                const data = await request<unknown>(connection.socket, (socket, ack) =>
                  socket.emit('session:export', ack),
                );
                downloadJson(`${safeFileName(session.world.name)}-spielstand.json`, data);
                close();
              })
            }
          >
            <Glyph name="save" size={16} /> Spielstand herunterladen
          </button>
          <button
            type="button"
            className="menu-item danger"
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
            <Glyph name="door" size={16} /> Runde beenden
          </button>
        </div>
      )}
    </Popover>
  );
}
