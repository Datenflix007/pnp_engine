import type { AnyView, PlayerEventResponse, PlayerView } from '@pnp-engine/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from '../components/Glyph';
import { Tabs, useAction, useToast } from '../components/ui';
import { navigate, useLocalStorage } from '../lib/hooks';
import { request, useGameConnection } from '../lib/socket';
import { useWorldTheme } from '../lib/theme';
import { FullscreenButton } from '../components/Fullscreen';
import { useRemaining } from '../lib/deadline';
import { formatSeconds } from '../lib/hooks';
import { EventOverlay } from './EventOverlay';
import { JoinScreen } from './JoinScreen';
import { CharacterTab, ChatTab, DiceTab, InventoryTab, MapTab, QuestTab } from './tabs';

const TOKEN_KEY = 'pnp-engine:player-token';

export type PlayerTab = 'hero' | 'inventory' | 'quests' | 'map' | 'chat' | 'dice';

export function PlayerApp() {
  const [token, setToken] = useLocalStorage(TOKEN_KEY, '');
  const auth = useMemo(() => ({ role: 'player' as const, ...(token ? { token } : {}) }), [token]);
  const connection = useGameConnection<AnyView>(auth);
  const view = connection.view;
  useWorldTheme(view && 'theme' in view ? view.theme : undefined);

  // Token passt nicht mehr (neue Runde, entfernt) → vergessen.
  useEffect(() => {
    if (token && view && (view.role === 'guest' || view.role === 'idle')) setToken('');
  }, [token, view, setToken]);

  if (!view) {
    return (
      <main className="player-center">
        <div className="spinner" />
        <p className="muted">{connection.error ?? 'Verbinde mit dem Spielserver …'}</p>
      </main>
    );
  }
  if (view.role === 'idle') {
    return (
      <main className="player-center">
        <span className="big-emoji">🕯️</span>
        <h1>Noch keine Runde</h1>
        <p className="muted">Sobald die Spielleitung eine Runde startet, geht es hier los.</p>
        <button type="button" className="link-button" onClick={() => navigate('/')}>
          Startseite
        </button>
      </main>
    );
  }
  if (view.role === 'guest') {
    return (
      <JoinScreen
        view={view}
        onJoin={async (name, characterId) => {
          const result = await request<{ token: string }>(connection.socket, (socket, ack) =>
            socket.emit('join', { name, ...(characterId ? { characterId } : {}) }, ack),
          );
          setToken(result.token);
        }}
      />
    );
  }
  if (view.role !== 'player') return null;
  return (
    <PlayerGame
      view={view}
      send={connection.send}
      online={connection.status === 'online'}
      onLeave={() => setToken('')}
    />
  );
}

function PlayerGame({
  view,
  send,
  online,
  onLeave,
}: {
  view: PlayerView;
  send: ReturnType<typeof useGameConnection>['send'];
  online: boolean;
  onLeave: () => void;
}) {
  const [tab, setTab] = useState<PlayerTab>('hero');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const run = useAction();
  const toast = useToast();
  const act = (command: Parameters<typeof send>[0], success?: string) =>
    run(() => send(command), success);

  // Neue Nachrichten an mich → Hinweis.
  const seenMessages = useRef(view.messages.length);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const fresh = view.messages
      .slice(seenMessages.current)
      .filter((message) => message.from !== view.you.id);
    seenMessages.current = view.messages.length;
    if (fresh.length === 0) return;
    const last = fresh.at(-1);
    if (tab !== 'chat') setUnread((count) => count + fresh.length);
    if (last && last.to === view.you.id) {
      toast(`${view.names[last.from] ?? 'Nachricht'}: ${last.text}`);
      if ('vibrate' in navigator) navigator.vibrate?.(100);
    }
  }, [view.messages, view.you.id, view.names, tab, toast]);

  const activeEvent = [...view.events].reverse().find(
    (event) =>
      event.spec.kind !== 'timer' &&
      event.isTarget &&
      !dismissed.includes(event.id) &&
      (event.status === 'open' ||
        event.revealed ||
        // Eigenes Ergebnis kurz stehen lassen, auch wenn das Ereignis schon beendet ist.
        (event.myResponse !== undefined && Date.now() - event.myResponse.at < 90_000)),
  );
  const timer = [...view.events]
    .reverse()
    .find((event) => event.spec.kind === 'timer' && event.status === 'open');

  if (!view.character) {
    return (
      <main className="player-shell">
        <header className="player-top">
          <strong className="grow">{view.worldName}</strong>
          <FullscreenButton />
        </header>
        <div className="player-content">
          <h2>Wähle deinen Charakter</h2>
          <div className="character-choices">
            {view.availableCharacters.map((character) => (
              <button
                type="button"
                key={character.id}
                className="character-choice"
                style={{ borderColor: character.color }}
                onClick={() => void act({ type: 'CHARACTER_CLAIM', characterId: character.id })}
              >
                <span className="big-emoji">{character.portrait}</span>
                <strong>{character.name}</strong>
                <small>{character.concept}</small>
                <span className="muted small">{character.description}</span>
              </button>
            ))}
          </div>
          {view.availableCharacters.length === 0 ? (
            <p className="muted">
              Alle Charaktere sind vergeben – die Spielleitung kann weitere hinzufügen.
            </p>
          ) : null}
        </div>
      </main>
    );
  }

  const attributeName = (event: (typeof view.events)[number]) => {
    const spec = event.spec;
    return spec.kind === 'check' && spec.attributeId
      ? view.attributes.find((attribute) => attribute.id === spec.attributeId)?.name
      : undefined;
  };

  return (
    <main className="player-shell">
      <header className="player-top" style={{ borderBottomColor: view.character.color }}>
        <span className="player-portrait">{view.character.portrait}</span>
        <div className="grow">
          <strong>{view.character.name}</strong>
          <small className="muted">
            {view.worldName}
            {!online ? ' – Verbindung unterbrochen' : ''}
          </small>
        </div>
        {view.useHitPoints ? (
          <span className="hp-chip" title="Lebenspunkte">
            <Glyph name="heart" size={15} /> {view.character.hp}/{view.character.maxHp}
          </span>
        ) : null}
        <FullscreenButton />
      </header>
      {timer ? <TimerBanner event={timer} /> : null}

      <div className="player-content">
        {tab === 'hero' ? <CharacterTab view={view} act={act} onLeave={onLeave} /> : null}
        {tab === 'inventory' ? <InventoryTab view={view} act={act} /> : null}
        {tab === 'quests' ? <QuestTab view={view} /> : null}
        {tab === 'map' ? <MapTab view={view} act={act} /> : null}
        {tab === 'chat' ? <ChatTab view={view} act={act} /> : null}
        {tab === 'dice' ? <DiceTab view={view} act={act} /> : null}
      </div>

      <nav className="player-nav">
        <Tabs
          tabs={[
            {
              id: 'hero',
              label: (
                <>
                  <Glyph name="hero" />
                  Held
                </>
              ),
            },
            {
              id: 'inventory',
              label: (
                <>
                  <Glyph name="bag" />
                  Inventar
                </>
              ),
              badge: view.character.inventory.length,
            },
            ...(view.quests.length > 0 || view.stage
              ? [
                  {
                    id: 'quests' as const,
                    label: (
                      <>
                        <Glyph name="book" />
                        Quests
                      </>
                    ),
                    badge: view.quests.filter((quest) => quest.status === 'active').length,
                  },
                ]
              : []),
            {
              id: 'map',
              label: (
                <>
                  <Glyph name="map" />
                  Karte
                </>
              ),
            },
            {
              id: 'chat',
              label: (
                <>
                  <Glyph name="chat" />
                  Chat
                </>
              ),
              badge: unread,
            },
            {
              id: 'dice',
              label: (
                <>
                  <Glyph name="die" />
                  Würfel
                </>
              ),
            },
          ]}
          active={tab}
          onChange={(next) => {
            setTab(next);
            if (next === 'chat') setUnread(0);
          }}
        />
      </nav>

      {activeEvent ? (
        <EventOverlay
          key={activeEvent.id}
          event={activeEvent}
          attributeName={attributeName(activeEvent)}
          respond={(response: PlayerEventResponse) =>
            act({ type: 'EVENT_RESPOND', eventId: activeEvent.id, response })
          }
          onClose={() => setDismissed((current) => [...current, activeEvent.id])}
        />
      ) : null}
    </main>
  );
}

function TimerBanner({ event }: { event: PlayerView['events'][number] }) {
  const remaining = useRemaining(event) ?? 0;
  if (event.spec.kind !== 'timer') return null;
  return (
    <div className={`timer-banner${remaining < 10 ? ' urgent' : ''}`}>
      ⏳ {event.spec.label}: <strong>{formatSeconds(remaining)}</strong>
    </div>
  );
}
