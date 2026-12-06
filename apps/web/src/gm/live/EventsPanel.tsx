import {
  EVENT_KIND_LABELS,
  createEventSpec,
  describeResponse,
  type EventSpec,
  type LiveEvent,
} from '@pnp-engine/shared';
import { useState } from 'react';
import { EventSpecEditor, describeSpec } from '../../components/fields';
import { Glyph } from '../../components/Glyph';
import { Empty, Modal } from '../../components/ui';
import { formatSeconds, useNow } from '../../lib/hooks';
import type { LiveProps } from '../LiveView';

const KIND_ORDER = ['check', 'poll', 'qte', 'timer'] as const;
const KIND_TITLE: Record<(typeof KIND_ORDER)[number], string> = {
  check: 'Proben',
  poll: 'Abstimmungen',
  qte: 'Quicktime-Events',
  timer: 'Countdowns',
};
const KIND_GLYPH: Record<(typeof KIND_ORDER)[number], string> = {
  check: 'die',
  poll: 'vote',
  qte: 'bolt',
  timer: 'hourglass',
};

export function EventsPanel({ session, act }: LiveProps) {
  const [targets, setTargets] = useState<'all' | string[]>('all');
  const [custom, setCustom] = useState<EventSpec>();
  const players = Object.values(session.players);
  const events = [...session.events].reverse();
  const open = events.filter((event) => event.status === 'open');
  const done = events.filter((event) => event.status !== 'open');

  const start = async (spec: EventSpec) => {
    const okay = await act({ type: 'EVENT_START', spec, targets });
    if (okay) {
      setCustom(undefined);
      if (session.presentation.mode !== 'event') {
        void act({ type: 'PRESENTATION_SET', presentation: { mode: 'event' } });
      }
    }
  };

  return (
    <div className="stack panel-scroll">
      <section className="card compact">
        <h3>Für wen?</h3>
        <div className="row wrap">
          <button
            type="button"
            className={targets === 'all' ? 'chip active' : 'chip'}
            onClick={() => setTargets('all')}
          >
            Alle
          </button>
          {players.map((player) => {
            const active = targets !== 'all' && targets.includes(player.id);
            const label = player.characterId
              ? (session.characters[player.characterId]?.name ?? player.name)
              : player.name;
            return (
              <button
                type="button"
                key={player.id}
                className={active ? 'chip active' : 'chip'}
                onClick={() => {
                  const current = targets === 'all' ? [] : targets;
                  const next = active
                    ? current.filter((id) => id !== player.id)
                    : [...current, player.id];
                  setTargets(next.length === 0 ? 'all' : next);
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {open.length > 0 ? <h4 className="side-heading">Läuft gerade</h4> : null}
      {open.map((event) => (
        <EventCard key={event.id} event={event} session={session} act={act} />
      ))}

      <section className="card compact launcher">
        {KIND_ORDER.map((kind) => {
          const templates = session.world.eventTemplates.filter(
            (template) => template.spec.kind === kind,
          );
          return (
            <div key={kind} className="launcher-group">
              <div className="launcher-head">
                <Glyph name={KIND_GLYPH[kind]} size={16} />
                <h4>{KIND_TITLE[kind]}</h4>
                <button
                  type="button"
                  className="link-button small"
                  onClick={() => setCustom(createEventSpec(kind))}
                >
                  + Neu
                </button>
              </div>
              {templates.map((template) => (
                <button
                  type="button"
                  key={template.id}
                  className="launcher-row"
                  onClick={() => void start(template.spec)}
                  title={describeSpec(template.spec)}
                >
                  <span className="grow">{template.name}</span>
                  <span className="launcher-go">
                    <Glyph name="play" size={12} /> Start
                  </span>
                </button>
              ))}
            </div>
          );
        })}
      </section>

      {custom ? (
        <Modal title="Ereignis starten" onClose={() => setCustom(undefined)}>
          <EventSpecEditor
            spec={custom}
            attributes={session.world.attributes}
            onChange={setCustom}
          />
          <div className="row">
            <button type="button" className="accent" onClick={() => void start(custom)}>
              Starten ({targets === 'all' ? 'alle' : `${targets.length} Spieler`})
            </button>
          </div>
        </Modal>
      ) : null}

      {done.length > 0 ? <h4 className="side-heading">Verlauf</h4> : null}
      {done.length === 0 && open.length === 0 ? (
        <Empty>Noch keine Ereignisse in dieser Runde.</Empty>
      ) : null}
      {done.map((event) => (
        <EventCard key={event.id} event={event} session={session} act={act} />
      ))}
    </div>
  );
}

function EventCard({
  event,
  session,
  act,
}: Pick<LiveProps, 'session' | 'act'> & { event: LiveEvent }) {
  const now = useNow(250, event.status === 'open' && event.endsAt !== undefined);
  const remaining = event.endsAt === undefined ? undefined : (event.endsAt - now) / 1000;
  const name = (playerId: string) => {
    const player = session.players[playerId];
    const character = player?.characterId ? session.characters[player.characterId] : undefined;
    return character?.name ?? player?.name ?? '?';
  };
  const spec = event.spec;
  const counts =
    spec.kind === 'poll'
      ? spec.options.map(
          (_, index) =>
            Object.values(event.responses).filter(
              (response) => response.kind === 'vote' && response.option === index,
            ).length,
        )
      : [];
  const total = Object.keys(event.responses).length;

  return (
    <article className={`card compact event-card ${event.status}`}>
      <header className="row">
        <span className="event-icon">
          <Glyph name={KIND_GLYPH[spec.kind]} size={20} />
        </span>
        <div className="grow">
          <strong>
            {spec.kind === 'poll'
              ? spec.question
              : spec.kind === 'timer'
                ? spec.label
                : spec.prompt}
          </strong>
          <small className="muted">
            {EVENT_KIND_LABELS[spec.kind]}
            {spec.kind === 'check'
              ? ` · ${describeSpec(spec).split(' · ').slice(1).join(' · ')}`
              : ''}
            {spec.kind !== 'timer' ? ` · ${total}/${event.targets.length} Antworten` : ''}
          </small>
        </div>
        <span className={`pill ${event.status === 'open' ? 'live-pill' : ''}`}>
          {event.status === 'open'
            ? remaining !== undefined
              ? formatSeconds(remaining)
              : 'offen'
            : 'beendet'}
        </span>
      </header>

      {spec.kind === 'poll' ? (
        <ul className="poll-results">
          {spec.options.map((option, index) => (
            <li key={index}>
              <span className="poll-label">{option}</span>
              <span className="poll-bar">
                <span style={{ width: `${total ? ((counts[index] ?? 0) / total) * 100 : 0}%` }} />
              </span>
              <strong>{counts[index]}</strong>
            </li>
          ))}
        </ul>
      ) : null}
      {spec.kind !== 'timer' ? (
        <ul className="response-list">
          {event.targets.map((playerId) => {
            const response = event.responses[playerId];
            return (
              <li
                key={playerId}
                className={
                  response && response.kind !== 'vote'
                    ? response.success
                      ? 'success'
                      : 'failure'
                    : ''
                }
              >
                <span>{name(playerId)}</span>
                <span>
                  {response
                    ? describeResponse(response, spec)
                    : event.status === 'open'
                      ? '…'
                      : '—'}
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
      <div className="row wrap">
        {event.status === 'open' ? (
          <button
            type="button"
            className="secondary small"
            onClick={() => void act({ type: 'EVENT_CLOSE', eventId: event.id })}
          >
            Beenden
          </button>
        ) : null}
        {spec.kind !== 'timer' ? (
          <button
            type="button"
            className={event.revealed ? 'ghost small' : 'accent small'}
            onClick={() =>
              void act({ type: 'EVENT_REVEAL', eventId: event.id, revealed: !event.revealed })
            }
          >
            {event.revealed ? 'Ergebnis verbergen' : 'Ergebnis allen zeigen'}
          </button>
        ) : null}
        <button
          type="button"
          className="ghost small"
          onClick={() => void act({ type: 'EVENT_DISMISS', eventId: event.id })}
        >
          Entfernen
        </button>
      </div>
    </article>
  );
}
