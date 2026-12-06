import type { AnyView, GmView, WorldTheme } from '@pnp-engine/shared';
import { useMemo, useState } from 'react';
import { Initial } from '../components/Glyph';
import { Tabs } from '../components/ui';
import { IS_PAGES_BUILD } from '../lib/env';
import { navigate } from '../lib/hooks';
import { useGameConnection } from '../lib/socket';
import { FullscreenButton } from '../components/Fullscreen';
import { ThemePreviewContext, useWorldTheme } from '../lib/theme';
import { BrowserWorldRepository, ServerWorldRepository, type WorldRepository } from '../lib/worlds';
import { LiveView } from './LiveView';
import { SettingsView } from './SettingsView';
import { WorldWorkshop } from './WorldWorkshop';

const PIN_KEY = 'pnp-engine:gm-pin';

export function GmApp() {
  if (IS_PAGES_BUILD) return <OfflineGm />;
  return <ServerGm />;
}

function OfflineGm() {
  const repository = useMemo(() => new BrowserWorldRepository(), []);
  const [preview, setPreview] = useState<WorldTheme>();
  useWorldTheme(preview);
  return (
    <ThemePreviewContext.Provider value={setPreview}>
      <div className="gm-shell">
        <header className="gm-topbar">
          <button type="button" className="brand" onClick={() => navigate('/')}>
            <Initial letter="P" size={30} /> PNP Engine
          </button>
          <span className="pill">Offline-Vorbereitung · gespeichert in diesem Browser</span>
        </header>
        <div className="gm-content">
          <WorldWorkshop repository={repository} />
        </div>
      </div>
    </ThemePreviewContext.Provider>
  );
}

function ServerGm() {
  const [pin, setPin] = useState(() => sessionStorage.getItem(PIN_KEY) ?? '');
  const [draft, setDraft] = useState('');
  const connection = useGameConnection<AnyView>(pin ? { role: 'gm', pin } : undefined);
  const [tab, setTab] = useState<'live' | 'prep' | 'settings'>('live');
  const [preview, setPreview] = useState<WorldTheme>();
  const repository: WorldRepository = useMemo(
    () =>
      new ServerWorldRepository(
        () => connection.socket,
        () => connection.meta?.worlds ?? [],
      ),
    [connection.socket, connection.meta],
  );

  if (!pin || connection.status === 'rejected') {
    return (
      <main className="login">
        <form
          className="card login-card"
          onSubmit={(event) => {
            event.preventDefault();
            sessionStorage.setItem(PIN_KEY, draft.trim());
            setPin(draft.trim());
          }}
        >
          <Initial letter="S" size={72} />
          <h1>Spielleitung</h1>
          <p className="muted">
            Die PIN steht im Konsolenfenster des Servers (oder in data/gm-pin.txt).
          </p>
          {connection.status === 'rejected' ? (
            <p className="error-text">{connection.error}</p>
          ) : null}
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            placeholder="PIN"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" disabled={!draft.trim()}>
            Anmelden
          </button>
          <button type="button" className="link-button" onClick={() => navigate('/')}>
            Zurück
          </button>
        </form>
      </main>
    );
  }

  const view =
    connection.view?.role === 'gm'
      ? (connection.view as GmView | { role: 'gm'; session: null })
      : undefined;
  const session = view?.session ?? null;

  return (
    <ThemePreviewContext.Provider value={setPreview}>
      <GmTheme theme={preview ?? session?.world.theme} />
      <div className="gm-shell">
        <header className="gm-topbar">
          <button type="button" className="brand" onClick={() => navigate('/')}>
            <Initial letter="P" size={30} /> PNP Engine
          </button>
          <Tabs
            tabs={[
              {
                id: 'live',
                label: session ? (
                  <>
                    <span className="live-dot" aria-hidden="true" />
                    Spieltisch
                  </>
                ) : (
                  'Spieltisch'
                ),
              },
              { id: 'prep', label: 'Vorbereitung' },
              { id: 'settings', label: 'Einstellungen' },
            ]}
            active={tab}
            onChange={setTab}
          />
          <span
            className={`conn-dot status-${connection.status}`}
            title={
              connection.status === 'online'
                ? 'Mit dem Spielserver verbunden'
                : connection.status === 'connecting'
                  ? 'Verbinde …'
                  : 'Verbindung getrennt'
            }
          >
            {connection.status === 'online'
              ? ''
              : connection.status === 'connecting'
                ? 'verbinde …'
                : 'getrennt'}
          </span>
          <FullscreenButton className="topbar-icon" />
          <button
            type="button"
            className="ghost small"
            onClick={() => {
              sessionStorage.removeItem(PIN_KEY);
              setPin('');
            }}
          >
            Abmelden
          </button>
        </header>
        <div className="gm-content">
          {tab === 'live' ? (
            session ? (
              <LiveView session={session} connection={connection} />
            ) : (
              <div className="card center-card">
                <h2>Keine Runde aktiv</h2>
                <p className="muted">
                  Wähle unter „Vorbereitung“ eine Welt und starte damit eine Runde.
                </p>
                <button type="button" onClick={() => setTab('prep')}>
                  Zur Vorbereitung
                </button>
              </div>
            )
          ) : null}
          {tab === 'prep' ? (
            <WorldWorkshop
              repository={repository}
              worlds={connection.meta?.worlds}
              activeWorldId={session?.world.id}
              socket={connection.socket}
              onStarted={() => setTab('live')}
            />
          ) : null}
          {tab === 'settings' ? <SettingsView connection={connection} /> : null}
        </div>
      </div>
    </ThemePreviewContext.Provider>
  );
}

function GmTheme({ theme }: { theme: WorldTheme | undefined }) {
  useWorldTheme(theme);
  return null;
}
