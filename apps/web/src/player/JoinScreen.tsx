import { FullscreenButton } from '../components/Fullscreen';
import type { GuestView } from '@pnp-engine/shared';
import { useState } from 'react';
import { useAction } from '../components/ui';

export function JoinScreen({
  view,
  onJoin,
}: {
  view: GuestView;
  onJoin: (name: string, characterId?: string) => Promise<void>;
}) {
  const [name, setName] = useState(() => localStorage.getItem('pnp-engine:player-name') ?? '');
  const [characterId, setCharacterId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const run = useAction();

  return (
    <main className="join">
      <div className="join-corner">
        <FullscreenButton />
      </div>
      {view.coverImageUrl ? <img className="join-cover" src={view.coverImageUrl} alt="" /> : null}
      <header className="join-head">
        <p className="eyebrow">Pen &amp; Paper</p>
        <h1>{view.worldName}</h1>
        {view.worldDescription ? <p className="muted">{view.worldDescription}</p> : null}
      </header>
      {!view.lobbyOpen ? (
        <p className="hint-box">Die Spielleitung hat den Beitritt gerade geschlossen.</p>
      ) : (
        <form
          className="join-form"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              setBusy(true);
              try {
                localStorage.setItem('pnp-engine:player-name', name.trim());
                await onJoin(name.trim(), characterId);
              } finally {
                setBusy(false);
              }
            });
          }}
        >
          <label className="field">
            <span className="field-label">Dein Name</span>
            <input
              type="text"
              value={name}
              maxLength={40}
              autoComplete="nickname"
              onChange={(event) => setName(event.target.value)}
              placeholder="z. B. Anna"
            />
          </label>
          <span className="field-label">Dein Charakter</span>
          <div className="character-choices">
            {view.availableCharacters.map((character) => (
              <button
                type="button"
                key={character.id}
                className={`character-choice${characterId === character.id ? ' chosen' : ''}`}
                style={{ borderColor: character.color }}
                onClick={() => setCharacterId(character.id)}
              >
                <span className="big-emoji">
                  {character.imageUrl ? (
                    <img src={character.imageUrl} alt="" />
                  ) : (
                    character.portrait
                  )}
                </span>
                <strong>{character.name}</strong>
                <small>{character.concept}</small>
                <span className="muted small">{character.description}</span>
              </button>
            ))}
          </div>
          {view.availableCharacters.length === 0 ? (
            <p className="muted">Gerade ist kein Charakter frei – du kannst trotzdem beitreten.</p>
          ) : null}
          <button type="submit" className="join-button" disabled={!name.trim() || busy}>
            {busy ? 'Trete bei …' : characterId ? 'Als dieser Charakter beitreten' : 'Beitreten'}
          </button>
        </form>
      )}
    </main>
  );
}
