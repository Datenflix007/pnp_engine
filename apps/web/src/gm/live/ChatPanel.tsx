import { useEffect, useRef, useState } from 'react';
import { DieShape } from '../../components/Dice';
import { Toggle } from '../../components/ui';
import type { LiveProps } from '../LiveView';

export function ChatPanel({ session, act }: LiveProps) {
  const [to, setTo] = useState('all');
  const [text, setText] = useState('');
  const [dice, setDice] = useState('1d20');
  const [secret, setSecret] = useState(true);
  const listRef = useRef<HTMLUListElement>(null);
  const players = Object.values(session.players);

  const nameOf = (id: string) => {
    if (id === 'gm') return 'Spielleitung';
    if (id === 'system') return 'System';
    if (id === 'all') return 'alle';
    if (id.startsWith('npc:')) return session.npcs[id.slice(4)]?.name ?? 'NPC';
    const player = session.players[id];
    const character = player?.characterId ? session.characters[player.characterId] : undefined;
    return character?.name ?? player?.name ?? id;
  };

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [session.messages.length]);

  const send = async () => {
    if (!text.trim()) return;
    if (await act({ type: 'MESSAGE_SEND', to, text })) setText('');
  };

  return (
    <div className="stack chat-panel">
      <section className="card compact chat-card">
        <ul className="chat-list" ref={listRef}>
          {session.messages.map((message) => (
            <li
              key={message.id}
              className={`chat-message from-${message.from === 'gm' ? 'me' : message.from === 'system' ? 'system' : 'other'}${message.to !== 'all' ? ' private' : ''}`}
            >
              <span className="chat-meta">
                {nameOf(message.from)}
                {message.to !== 'all' ? ` → ${nameOf(message.to)}` : ''} ·{' '}
                {new Date(message.at).toLocaleTimeString('de-DE', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span>{message.text}</span>
            </li>
          ))}
        </ul>
        <div className="row">
          <select value={to} onChange={(event) => setTo(event.target.value)} aria-label="Empfänger">
            <option value="all">an alle</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                🔒 {nameOf(player.id)}
              </option>
            ))}
          </select>
        </div>
        <div className="row">
          <input
            type="text"
            placeholder={to === 'all' ? 'Nachricht an alle …' : 'Geheime Nachricht …'}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && void send()}
          />
          <button type="button" onClick={() => void send()} disabled={!text.trim()}>
            Senden
          </button>
        </div>
      </section>

      <section className="card compact">
        <h3>Würfeln</h3>
        <div className="row">
          <input
            type="text"
            value={dice}
            onChange={(event) => setDice(event.target.value)}
            onKeyDown={(event) =>
              event.key === 'Enter' && void act({ type: 'DICE_ROLL', expression: dice, secret })
            }
          />
          <button
            type="button"
            onClick={() => void act({ type: 'DICE_ROLL', expression: dice, secret })}
          >
            Würfeln
          </button>
        </div>
        <div className="row wrap">
          {['1d20', '1d6', '2d6', '1d100', '3d6'].map((preset) => (
            <button
              type="button"
              key={preset}
              className="chip"
              onClick={() => void act({ type: 'DICE_ROLL', expression: preset, secret })}
            >
              {preset.replace('d', 'W')}
            </button>
          ))}
        </div>
        <Toggle checked={secret} onChange={setSecret} label="Verdeckt würfeln (nur du siehst es)" />
        <ol className="roll-cards">
          {[...session.rolls]
            .reverse()
            .slice(0, 15)
            .map((roll) => (
              <li key={roll.id} className={`roll-card${roll.by === 'gm' ? ' mine' : ''}`}>
                <div className="roll-card-head">
                  <strong>{nameOf(roll.by)}</strong>
                  <span className="muted">
                    {(roll.label || roll.result.expression).replace(/(\d)d(\d)/g, '$1W$2')}
                    {roll.secret ? ' · verdeckt' : ''}
                  </span>
                </div>
                <div className="roll-card-body">
                  <span className="roll-dice">
                    {roll.result.rolls.map((die, index) => (
                      <span
                        key={index}
                        className={`roll-die${die.value === die.sides ? ' crit' : ''}${die.value === 1 ? ' fumble' : ''}`}
                      >
                        <DieShape sides={die.sides} size={26} value={die.value} />
                      </span>
                    ))}
                  </span>
                  <span className="roll-total">{roll.result.total}</span>
                </div>
              </li>
            ))}
        </ol>
      </section>
    </div>
  );
}
