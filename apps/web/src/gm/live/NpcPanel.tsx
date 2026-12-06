import { Glyph } from '../../components/Glyph';
import { findNpcDef, type NpcAiReply, type NpcState } from '@pnp-engine/shared';
import { useState } from 'react';
import { Empty, Portrait, Toggle, useAction } from '../../components/ui';
import { request } from '../../lib/socket';
import type { LiveProps } from '../LiveView';

const ATTITUDES = [
  'feindselig',
  'ablehnend',
  'misstrauisch',
  'neutral',
  'wohlwollend',
  'freundlich',
  'loyal',
];

export function NpcPanel(props: LiveProps) {
  const { session, act } = props;
  const npcs = Object.values(session.npcs);
  const aiReady = props.connection.meta?.ai.provider !== 'off';
  const [defId, setDefId] = useState(session.world.npcs[0]?.id ?? '');
  return (
    <div className="stack panel-scroll">
      {!aiReady ? (
        <p className="side-note">
          KI-Stimmen für NPCs sind aus. Einrichten unter <strong>Einstellungen</strong>.
        </p>
      ) : null}
      {npcs.length === 0 ? (
        <Empty>Diese Welt hat keine NPCs. Lege sie in der Vorbereitung an.</Empty>
      ) : null}
      {npcs.map((npc) => (
        <NpcCard key={npc.id} npc={npc} aiReady={aiReady} {...props} />
      ))}
      {session.world.npcs.length > 0 ? (
        <section className="card compact">
          <h3>Weiteren NPC aus Vorlage</h3>
          <div className="row">
            <select value={defId} onChange={(event) => setDefId(event.target.value)}>
              {session.world.npcs.map((npc) => (
                <option key={npc.id} value={npc.id}>
                  {npc.portrait} {npc.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="secondary"
              onClick={() => void act({ type: 'NPC_ADD', npcDefId: defId })}
            >
              Hinzufügen
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function NpcCard({
  npc,
  session,
  act,
  connection,
  aiReady,
}: LiveProps & { npc: NpcState; aiReady: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [to, setTo] = useState('all');
  const [situation, setSituation] = useState('');
  const [suggestion, setSuggestion] = useState<NpcAiReply>();
  const [thinking, setThinking] = useState(false);
  const run = useAction();
  const def = findNpcDef(session.world, npc.id);
  const map = session.world.maps.find((candidate) => candidate.id === npc.mapId);
  const location = map?.locations.find((candidate) => candidate.id === npc.locationId);
  const players = Object.values(session.players);
  const conversation = session.messages
    .filter((message) => message.from === `npc:${npc.id}` || message.to === `npc:${npc.id}`)
    .slice(-6);

  const say = async (speech: string) => {
    if (!speech.trim()) return;
    const okay = await act({ type: 'NPC_SAY', npcId: npc.id, to, text: speech });
    if (okay) {
      setText('');
      setSuggestion(undefined);
    }
  };

  return (
    <article
      className={`card compact npc-card${npc.visible ? '' : ' is-hidden'}`}
      style={{ borderLeftColor: npc.color }}
    >
      <header className="hero-head" onClick={() => setOpen(!open)}>
        <Portrait portrait={npc.portrait} imageUrl={npc.imageUrl} color={npc.color} size={40} />
        <div className="hero-name">
          <strong>
            {npc.name}
            {npc.autoReply ? <span className="tag">KI</span> : null}
          </strong>
          <small>
            {npc.visible ? null : <span className="tag muted-tag">verborgen</span>}
            {location ? location.name : 'nicht auf der Karte'}, {ATTITUDES[npc.attitude + 3]}
          </small>
        </div>
        <span className={open ? 'chevron open' : 'chevron'}>
          <Glyph name="chevron" size={16} />
        </span>
      </header>
      {open ? (
        <div className="hero-details">
          <div className="row wrap">
            <Toggle
              checked={npc.visible}
              label="Sichtbar"
              onChange={(visible) =>
                void act({ type: 'NPC_UPDATE', npcId: npc.id, patch: { visible } })
              }
            />
            <Toggle
              checked={npc.autoReply}
              label="KI antwortet automatisch"
              onChange={(autoReply) =>
                void act({ type: 'NPC_UPDATE', npcId: npc.id, patch: { autoReply } })
              }
            />
          </div>
          <div className="row">
            <span className="muted small">Haltung:</span>
            <button
              type="button"
              className="icon-button"
              onClick={() =>
                void act({
                  type: 'NPC_UPDATE',
                  npcId: npc.id,
                  patch: { attitude: npc.attitude - 1 },
                })
              }
            >
              −
            </button>
            <span className="attitude">{ATTITUDES[npc.attitude + 3]}</span>
            <button
              type="button"
              className="icon-button"
              onClick={() =>
                void act({
                  type: 'NPC_UPDATE',
                  npcId: npc.id,
                  patch: { attitude: npc.attitude + 1 },
                })
              }
            >
              +
            </button>
          </div>
          {def?.goals ? <p className="gm-note">🎯 {def.goals}</p> : null}

          {conversation.length > 0 ? (
            <ul className="mini-chat">
              {conversation.map((message) => (
                <li key={message.id} className={message.from.startsWith('npc:') ? 'from-npc' : ''}>
                  <strong>
                    {message.from.startsWith('npc:')
                      ? npc.name
                      : (session.players[message.from]?.name ?? message.from)}
                    :
                  </strong>{' '}
                  {message.text}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="row">
            <select
              value={to}
              onChange={(event) => setTo(event.target.value)}
              aria-label="Empfänger"
            >
              <option value="all">an alle</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  nur an {player.name}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <input
              type="text"
              placeholder={`${npc.name} sagt …`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && void say(text)}
            />
            <button type="button" disabled={!text.trim()} onClick={() => void say(text)}>
              Sprechen
            </button>
          </div>

          {aiReady ? (
            <div className="ai-box">
              <div className="row">
                <input
                  type="text"
                  placeholder="Situation / Frage an die KI (optional)"
                  value={situation}
                  onChange={(event) => setSituation(event.target.value)}
                />
                <button
                  type="button"
                  className="secondary"
                  disabled={thinking}
                  onClick={() =>
                    run(async () => {
                      setThinking(true);
                      try {
                        const reply = await request<NpcAiReply>(
                          connection.socket,
                          (socket, ack) =>
                            socket.emit(
                              'npc:suggest',
                              { npcId: npc.id, ...(situation.trim() ? { situation } : {}) },
                              ack,
                            ),
                          70_000,
                        );
                        setSuggestion(reply);
                      } finally {
                        setThinking(false);
                      }
                    })
                  }
                >
                  {thinking ? 'denkt …' : 'KI-Vorschlag'}
                </button>
              </div>
              {suggestion ? (
                <div className="suggestion">
                  {suggestion.speech ? <p>„{suggestion.speech}“</p> : null}
                  {suggestion.action ? <p className="muted">↳ {suggestion.action}</p> : null}
                  <div className="row wrap">
                    {suggestion.speech ? (
                      <button type="button" onClick={() => void say(suggestion.speech)}>
                        So sagen
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setText(suggestion.speech)}
                    >
                      Bearbeiten
                    </button>
                    {suggestion.attitudeChange !== 0 ? (
                      <button
                        type="button"
                        className="ghost"
                        onClick={() =>
                          void act({
                            type: 'NPC_UPDATE',
                            npcId: npc.id,
                            patch: { attitude: npc.attitude + suggestion.attitudeChange },
                          })
                        }
                      >
                        Haltung {suggestion.attitudeChange > 0 ? '+1' : '−1'}
                      </button>
                    ) : null}
                    {suggestion.memory ? (
                      <button
                        type="button"
                        className="ghost"
                        onClick={() =>
                          void act({
                            type: 'NPC_UPDATE',
                            npcId: npc.id,
                            patch: { memory: [...npc.memory, suggestion.memory] },
                          })
                        }
                      >
                        Merken
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setSuggestion(undefined)}
                    >
                      Verwerfen
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {npc.memory.length > 0 ? (
            <details>
              <summary className="muted small">Gedächtnis ({npc.memory.length})</summary>
              <ul className="memory-list">
                {npc.memory.map((line, index) => (
                  <li key={index}>
                    {line}
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Vergessen"
                      onClick={() =>
                        void act({
                          type: 'NPC_UPDATE',
                          npcId: npc.id,
                          patch: { memory: npc.memory.filter((_, position) => position !== index) },
                        })
                      }
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
