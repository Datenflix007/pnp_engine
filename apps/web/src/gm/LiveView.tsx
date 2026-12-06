import type { AnyView, Command, GmSession } from '@pnp-engine/shared';
import { useState } from 'react';
import { Glyph } from '../components/Glyph';
import { useAction } from '../components/ui';
import type { GameConnection } from '../lib/socket';
import { ChatPanel } from './live/ChatPanel';
import { EventsPanel } from './live/EventsPanel';
import { HeroesPanel } from './live/HeroesPanel';
import { MapPanel } from './live/MapPanel';
import { NetworkPanel } from './live/NetworkPanel';
import { NpcPanel } from './live/NpcPanel';
import { QuestsPanel } from './live/QuestsPanel';
import { TableBar } from './live/TableBar';

export interface LiveProps {
  session: GmSession;
  connection: GameConnection<AnyView>;
  /** Sendet ein Kommando und zeigt Fehler als Toast. */
  act: (command: Command, success?: string) => Promise<boolean>;
}

type SideTab = 'heroes' | 'npcs' | 'quests' | 'events' | 'chat';

/**
 * Spieltisch der Spielleitung: Karte in voller Höhe in der Mitte, darüber die
 * Szenenleiste, rechts die Seitenleiste mit Helden, NPCs, Quests, Ereignissen und Chat.
 */
export function LiveView({ session, connection }: Omit<LiveProps, 'act'>) {
  const run = useAction();
  const [tab, setTab] = useState<SideTab>('heroes');
  const [center, setCenter] = useState<'map' | 'network'>('map');
  const act = (command: Command, success?: string) => run(() => connection.send(command), success);
  const props: LiveProps = { session, connection, act };
  const openEvents = session.events.filter((event) => event.status === 'open').length;
  const unread = session.messages.filter(
    (message) => message.to === 'gm' || message.to.startsWith('npc:'),
  ).length;
  const activeQuests = Object.values(session.quests).filter(
    (progress) => progress.status === 'active',
  ).length;

  const tabs: { id: SideTab; label: string; glyph: string; badge?: number | string }[] = [
    { id: 'heroes', label: 'Helden', glyph: 'hero', badge: Object.values(session.players).length },
    { id: 'npcs', label: 'NPCs', glyph: 'mask' },
    { id: 'quests', label: 'Quests', glyph: 'quill', badge: activeQuests },
    { id: 'events', label: 'Ereignisse', glyph: 'bolt', badge: openEvents },
    { id: 'chat', label: 'Chat', glyph: 'chat', badge: unread > 0 ? '•' : 0 },
  ];

  return (
    <div className="table">
      <TableBar {...props} />
      <div className="table-stage">
        <div className="stage-switch" role="tablist" aria-label="Ansicht">
          <button
            type="button"
            role="tab"
            aria-selected={center === 'map'}
            className={center === 'map' ? 'active' : ''}
            onClick={() => setCenter('map')}
          >
            <Glyph name="map" size={16} /> Karte
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={center === 'network'}
            className={center === 'network' ? 'active' : ''}
            onClick={() => setCenter('network')}
          >
            <Glyph name="network" size={16} /> Beziehungen
          </button>
        </div>
        {center === 'map' ? <MapPanel {...props} /> : <NetworkPanel session={session} />}
      </div>
      <aside className="table-sidebar">
        <nav className="side-tabs" role="tablist">
          {tabs.map((entry) => (
            <button
              type="button"
              key={entry.id}
              role="tab"
              aria-selected={tab === entry.id}
              className={tab === entry.id ? 'side-tab active' : 'side-tab'}
              onClick={() => setTab(entry.id)}
            >
              <Glyph name={entry.glyph} size={20} />
              <span>{entry.label}</span>
              {entry.badge ? <span className="tab-badge">{entry.badge}</span> : null}
            </button>
          ))}
        </nav>
        <div className="side-panel">
          {tab === 'heroes' ? <HeroesPanel {...props} /> : null}
          {tab === 'npcs' ? <NpcPanel {...props} /> : null}
          {tab === 'quests' ? <QuestsPanel {...props} /> : null}
          {tab === 'events' ? <EventsPanel {...props} /> : null}
          {tab === 'chat' ? <ChatPanel {...props} /> : null}
        </div>
      </aside>
    </div>
  );
}
