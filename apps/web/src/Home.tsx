import { useState } from 'react';
import { Glyph, Initial } from './components/Glyph';
import { IS_PAGES_BUILD, SERVER_ADDRESS_KEY, normalizeServerAddress } from './lib/env';
import { navigate, useLocalStorage } from './lib/hooks';

export function Home() {
  const [address, setAddress] = useLocalStorage(SERVER_ADDRESS_KEY, '');
  const [draft, setDraft] = useState(address);
  const [error, setError] = useState('');

  const goToServer = (path: string) => {
    const normalized = normalizeServerAddress(draft);
    if (!normalized) {
      setError('Bitte die Adresse des Spielservers eingeben, z. B. 192.168.178.42:3000');
      return;
    }
    setAddress(draft);
    window.location.href = `${normalized}/#${path}`;
  };

  return (
    <main className="home">
      <header className="home-hero">
        <Initial letter="P" size={96} />
        <div>
          <h1>PNP Engine</h1>
          <p>Digitale Spielleitung für Pen-&amp;-Paper-Runden am echten Tisch – im eigenen WLAN.</p>
        </div>
      </header>

      {IS_PAGES_BUILD ? (
        <section className="card home-join">
          <h2>Einer Runde beitreten</h2>
          <p className="muted">
            Die Runde läuft auf dem Rechner der Spielleitung. Gib die Adresse ein, die dort
            angezeigt wird – oder scanne einfach den QR-Code auf der Leinwand.
          </p>
          <div className="row">
            <input
              type="text"
              inputMode="url"
              placeholder="192.168.178.42:3000"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError('');
              }}
              onKeyDown={(event) => event.key === 'Enter' && goToServer('/play')}
            />
            <button type="button" onClick={() => goToServer('/play')}>
              Beitreten
            </button>
          </div>
          {error ? <p className="error-text">{error}</p> : null}
          <div className="row small-links">
            <button type="button" className="link-button" onClick={() => goToServer('/screen')}>
              Als Leinwand öffnen
            </button>
            <button type="button" className="link-button" onClick={() => goToServer('/gm')}>
              Spielleitung am Server
            </button>
          </div>
        </section>
      ) : null}

      <section className="home-grid">
        {!IS_PAGES_BUILD ? (
          <button type="button" className="home-tile" onClick={() => navigate('/play')}>
            <span className="tile-icon">
              <Glyph name="figure" size={34} />
            </span>
            <strong>Mitspielen</strong>
            <span>Charakter wählen, Inventar, Karte, Ereignisse</span>
          </button>
        ) : null}
        <button type="button" className="home-tile" onClick={() => navigate('/gm')}>
          <span className="tile-icon">
            <Glyph name="quill" size={34} />
          </span>
          <strong>{IS_PAGES_BUILD ? 'Runde vorbereiten (offline)' : 'Spielleitung'}</strong>
          <span>
            {IS_PAGES_BUILD
              ? 'Items, Charaktervorlagen, NPCs und Karten im Browser bauen und als Datei exportieren'
              : 'Vorbereiten, Runde starten, Ereignisse auslösen'}
          </span>
        </button>
        {!IS_PAGES_BUILD ? (
          <button type="button" className="home-tile" onClick={() => navigate('/screen')}>
            <span className="tile-icon">
              <Glyph name="screen" size={34} />
            </span>
            <strong>Leinwand</strong>
            <span>Für Fernseher oder Beamer: QR-Code, Karte, Abstimmungen</span>
          </button>
        ) : null}
      </section>
    </main>
  );
}
