import {
  SEQUENCE_SYMBOLS,
  describeResponse,
  type PlayerEventResponse,
  type PublicEvent,
} from '@pnp-engine/shared';
import { useEffect, useRef, useState } from 'react';
import { EVENT_ICONS } from '../components/fields';
import { markSeen, useRemaining } from '../lib/deadline';
import { formatSeconds, useNow } from '../lib/hooks';

interface OverlayProps {
  event: PublicEvent;
  respond: (response: PlayerEventResponse) => Promise<boolean>;
  attributeName?: string | undefined;
  onClose: () => void;
}

/** Vollbild-Ansicht für ein offenes Ereignis, das den Spieler betrifft. */
export function EventOverlay({ event, respond, attributeName, onClose }: OverlayProps) {
  const remaining = useRemaining(event);
  const answered = event.myResponse !== undefined;
  const closed = event.status !== 'open';
  const spec = event.spec;

  useEffect(() => {
    if (!answered && !closed && 'vibrate' in navigator) navigator.vibrate?.([80, 40, 80]);
  }, [answered, closed]);

  return (
    <div className={`event-overlay kind-${spec.kind}`}>
      <div className="event-sheet">
        <header className="event-sheet-head">
          <span className="event-big-icon">{EVENT_ICONS[spec.kind]}</span>
          {remaining !== undefined && !closed ? (
            <span className={`countdown${remaining < 4 ? ' urgent' : ''}`}>
              {formatSeconds(remaining)}
            </span>
          ) : null}
          {answered || closed ? (
            <button type="button" className="icon-button" onClick={onClose} aria-label="Schließen">
              ✕
            </button>
          ) : null}
        </header>
        {remaining !== undefined && event.endsAt !== undefined && !closed ? (
          <div className="time-bar">
            <span
              style={{ width: `${(remaining / ((event.endsAt - event.startedAt) / 1000)) * 100}%` }}
            />
          </div>
        ) : null}

        {spec.kind === 'poll' ? <Poll event={event} respond={respond} /> : null}
        {spec.kind === 'qte' ? <Qte event={event} respond={respond} remaining={remaining} /> : null}
        {spec.kind === 'check' ? (
          <Check event={event} respond={respond} attributeName={attributeName} />
        ) : null}

        {closed && !answered ? (
          <p className="event-outcome failure">Zu spät – das Ereignis ist vorbei.</p>
        ) : null}
        {event.revealed && event.entries ? (
          <ul className="response-list">
            {event.entries.map((entry, index) => (
              <li
                key={index}
                className={entry.success === undefined ? '' : entry.success ? 'success' : 'failure'}
              >
                <span>{entry.name}</span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function Poll({ event, respond }: Pick<OverlayProps, 'event' | 'respond'>) {
  if (event.spec.kind !== 'poll') return null;
  const spec = event.spec;
  const mine = event.myResponse?.kind === 'vote' ? event.myResponse.option : undefined;
  const total = event.pollCounts?.reduce((sum, count) => sum + count, 0) ?? 0;
  return (
    <div className="event-body">
      <h2>{spec.question}</h2>
      <div className="poll-options">
        {spec.options.map((option, index) => (
          <button
            type="button"
            key={index}
            className={`poll-option${mine === index ? ' chosen' : ''}`}
            disabled={mine !== undefined || event.status !== 'open'}
            onClick={() => void respond({ kind: 'vote', option: index })}
          >
            <span>{option}</span>
            {event.pollCounts ? (
              <span className="poll-count">
                {event.pollCounts[index]} ·{' '}
                {total ? Math.round(((event.pollCounts[index] ?? 0) / total) * 100) : 0}%
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {mine !== undefined && !event.revealed ? (
        <p className="muted">
          Deine Stimme ist abgegeben. {event.responseCount}/{event.targetCount} haben gewählt.
        </p>
      ) : null}
    </div>
  );
}

function Qte({
  event,
  respond,
  remaining,
}: Pick<OverlayProps, 'event' | 'respond'> & { remaining: number | undefined }) {
  const spec = event.spec;
  const [taps, setTaps] = useState(0);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ success: boolean; text: string }>();
  const submitted = useRef(false);
  const seen = markSeen(event.id);
  const now = useNow(50, spec.kind === 'qte' && spec.mode === 'reaction' && !result);
  const signalAt = seen + (event.reactionDelayMs ?? 2500);
  const signalShown = now >= signalAt;

  const finish = (success: boolean, score: number, text: string) => {
    if (submitted.current) return;
    submitted.current = true;
    setResult({ success, text });
    if ('vibrate' in navigator) navigator.vibrate?.(success ? 60 : [200, 80, 200]);
    void respond({ kind: 'qte', success, score });
  };

  // Zeit abgelaufen → aktuellen Stand abschicken.
  useEffect(() => {
    if (
      spec.kind !== 'qte' ||
      remaining === undefined ||
      remaining > 0 ||
      submitted.current ||
      event.myResponse
    )
      return;
    if (spec.mode === 'mash') finish(taps >= spec.goal, taps, `${taps} von ${spec.goal} Taps`);
    else finish(false, 0, 'Zeit abgelaufen!');
  });

  if (spec.kind !== 'qte') return null;
  if (event.myResponse && !result) {
    return (
      <div className="event-body">
        <h2>{spec.prompt}</h2>
        <p className="event-outcome">{describeResponse(event.myResponse, spec)}</p>
      </div>
    );
  }
  if (result) {
    return (
      <div className="event-body">
        <h2>{spec.prompt}</h2>
        <p className={`event-outcome ${result.success ? 'success' : 'failure'}`}>
          {result.success ? '✔ Geschafft!' : '✘ Verfehlt!'}
          <small>{result.text}</small>
        </p>
      </div>
    );
  }

  if (spec.mode === 'mash') {
    return (
      <div className="event-body">
        <h2>{spec.prompt}</h2>
        <button
          type="button"
          className="mash-button"
          onPointerDown={(pointerEvent) => {
            pointerEvent.preventDefault();
            const next = taps + 1;
            setTaps(next);
            if (next >= spec.goal) finish(true, next, `${next} Taps`);
          }}
        >
          <span className="mash-count">{taps}</span>
          <small>/ {spec.goal}</small>
          TIPPEN!
        </button>
        <div className="time-bar mash-progress">
          <span style={{ width: `${Math.min(100, (taps / spec.goal) * 100)}%` }} />
        </div>
      </div>
    );
  }

  if (spec.mode === 'reaction') {
    return (
      <div className="event-body">
        <h2>{spec.prompt}</h2>
        <button
          type="button"
          className={`reaction-button${signalShown ? ' go' : ''}`}
          onPointerDown={(pointerEvent) => {
            pointerEvent.preventDefault();
            if (!signalShown) {
              finish(false, 0, 'Zu früh!');
              return;
            }
            const reaction = Date.now() - signalAt;
            finish(reaction <= spec.goal, reaction, `${reaction} ms (Ziel: ≤ ${spec.goal} ms)`);
          }}
        >
          {signalShown ? 'JETZT!' : 'Warte auf das Signal …'}
        </button>
      </div>
    );
  }

  const sequence = event.sequence ?? [];
  return (
    <div className="event-body">
      <h2>{spec.prompt}</h2>
      <div className="sequence">
        {sequence.map((symbol, index) => (
          <span
            key={index}
            className={index < progress ? 'done' : index === progress ? 'current' : ''}
          >
            {symbol}
          </span>
        ))}
      </div>
      <div className="sequence-pad">
        {SEQUENCE_SYMBOLS.map((symbol) => (
          <button
            type="button"
            key={symbol}
            onPointerDown={(pointerEvent) => {
              pointerEvent.preventDefault();
              if (sequence[progress] === symbol) {
                const next = progress + 1;
                setProgress(next);
                if (next >= sequence.length) finish(true, next, 'Sequenz vollständig');
              } else {
                finish(false, progress, `Falsches Symbol nach ${progress} von ${sequence.length}`);
              }
            }}
          >
            {symbol}
          </button>
        ))}
      </div>
    </div>
  );
}

function Check({
  event,
  respond,
  attributeName,
}: Pick<OverlayProps, 'event' | 'respond' | 'attributeName'>) {
  const [manual, setManual] = useState('');
  if (event.spec.kind !== 'check') return null;
  const spec = event.spec;
  const response = event.myResponse?.kind === 'check' ? event.myResponse : undefined;
  return (
    <div className="event-body">
      <h2>{spec.prompt}</h2>
      <p className="muted">
        {spec.rollUnder
          ? `${spec.dice} – Erfolg bei Wurf ≤ ${attributeName ?? 'Zielwert'}${!spec.hideDifficulty && spec.difficulty ? ` ${spec.difficulty > 0 ? '+' : '−'} ${Math.abs(spec.difficulty)}` : ''}`
          : `${spec.dice}${attributeName ? ` + ${attributeName}` : ''} · ${spec.hideDifficulty ? 'Schwierigkeit geheim' : `Schwierigkeit ${spec.difficulty}`}`}
      </p>
      {response ? (
        <p
          className={`event-outcome ${spec.hideDifficulty && !event.revealed ? '' : response.success ? 'success' : 'failure'}`}
        >
          <span className="big-number">{response.total}</span>
          <small>
            {response.target !== undefined
              ? `Wurf ${response.roll} – Ziel ${response.target}`
              : `Wurf ${response.roll}${response.bonus ? ` ${response.bonus > 0 ? '+' : '−'} ${Math.abs(response.bonus)}` : ''}`}
          </small>
          {spec.hideDifficulty && !event.revealed ? (
            <small>Die Spielleitung entscheidet …</small>
          ) : response.success ? (
            'Erfolg!'
          ) : (
            'Misslungen.'
          )}
        </p>
      ) : (
        <>
          <button
            type="button"
            className="roll-button"
            disabled={event.status !== 'open'}
            onClick={() => void respond({ kind: 'check' })}
          >
            🎲 Digital würfeln
          </button>
          <div className="row manual-roll">
            <input
              type="number"
              inputMode="numeric"
              placeholder="Echter Würfel: Ergebnis"
              value={manual}
              onChange={(changeEvent) => setManual(changeEvent.target.value)}
            />
            <button
              type="button"
              className="secondary"
              disabled={manual === '' || event.status !== 'open'}
              onClick={() => void respond({ kind: 'check', roll: Number(manual) })}
            >
              Eintragen
            </button>
          </div>
        </>
      )}
    </div>
  );
}
