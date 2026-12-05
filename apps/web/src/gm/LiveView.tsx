import type { AnyView, Command, GmSession } from '@pnp-engine/shared';
import { useState } from 'react';
import { Tabs, useAction } from '../components/ui';
import type { GameConnection } from '../lib/socket';
import { ChatPanel } from './live/ChatPanel';
import { EventsPanel } from './live/EventsPanel';
import { HeroesPanel } from './live/HeroesPanel';
import { MapPanel } from './live/MapPanel';
import { NetworkPanel } from './live/NetworkPanel';
import { NpcPanel } from './live/NpcPanel';
import { QuestsPanel } from './live/QuestsPanel';
import { SessionPanel } from './live/SessionPanel';

export interface LiveProps {
  session: GmSession;
  connection: GameConnection<AnyView>;
  /** Sendet ein Kommando und zeigt Fehler als Toast. */
  act: (command: Command, success?: string) => Promise<boolean>;
}

type SideTab = 'heroes' | 'npcs' | 'quests' | 'events' | 'chat';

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

  return (
    <div className="live-grid">
      <div className="live-left">
        <SessionPanel {...props} />
      </div>
      <div className="live-center">
        <Tabs
          tabs={[
            { id: 'map', label: 'Karte' },
            { id: 'network', label: 'Beziehungsnetz' },
          ]}
          active={center}
          onChange={setCenter}
        />
        {center === 'map' ? <MapPanel {...props} /> : <NetworkPanel session={session} />}
      </div>
      <div className="live-right">
        <Tabs
          tabs={[
            { id: 'heroes', label: 'Helden', badge: Object.values(session.players).length },
            { id: 'npcs', label: 'NPCs', badge: Object.keys(session.npcs).length },
            {
              id: 'quests',
              label: 'Quests',
              badge: Object.values(session.quests).filter(
                (progress) => progress.status === 'active',
              ).length,
            },
            { id: 'events', label: 'Ereignisse', badge: openEvents },
            { id: 'chat', label: 'Chat', badge: unread > 0 ? '•' : 0 },
          ]}
          active={tab}
          onChange={setTab}
        />
        {tab === 'heroes' ? <HeroesPanel {...props} /> : null}
        {tab === 'npcs' ? <NpcPanel {...props} /> : null}
        {tab === 'quests' ? <QuestsPanel {...props} /> : null}
        {tab === 'events' ? <EventsPanel {...props} /> : null}
        {tab === 'chat' ? <ChatPanel {...props} /> : null}
      </div>
    </div>
  );
}
