import { effectiveAttributes, findItem, type Character } from '@pnp-engine/shared';
import { useState } from 'react';
import { Glyph } from '../../components/Glyph';
import { Empty, HpBar, NumberInput, Portrait } from '../../components/ui';
import type { LiveProps } from '../LiveView';

export function HeroesPanel(props: LiveProps) {
  const { session, act } = props;
  const characters = Object.values(session.characters);
  const waiting = Object.values(session.players).filter((player) => !player.characterId);
  const claimed = characters.filter((character) => character.playerId);
  const free = characters.filter((character) => !character.playerId);
  const [templateId, setTemplateId] = useState(session.world.characterTemplates[0]?.id ?? '');

  return (
    <div className="stack panel-scroll">
      {waiting.length > 0 ? (
        <section className="card compact">
          <h3>Ohne Charakter</h3>
          {waiting.map((player) => (
            <div key={player.id} className="row">
              <span className={player.connected ? 'dot online' : 'dot'} />
              <span>{player.name}</span>
              <select
                defaultValue=""
                onChange={(event) => {
                  // Spielleitung kann Spieler nicht direkt zuweisen; Hinweis per Nachricht.
                  if (event.target.value) {
                    void act({
                      type: 'MESSAGE_SEND',
                      to: player.id,
                      text: `Bitte wähle ${session.characters[event.target.value]?.name ?? 'einen Charakter'}.`,
                    });
                  }
                }}
              >
                <option value="">Charakter vorschlagen …</option>
                {characters
                  .filter((character) => !character.playerId)
                  .map((character) => (
                    <option key={character.id} value={character.id}>
                      {character.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                className="ghost small danger"
                onClick={() => void act({ type: 'PLAYER_KICK', playerId: player.id })}
              >
                Entfernen
              </button>
            </div>
          ))}
        </section>
      ) : null}

      {characters.length === 0 ? <Empty>Keine Charaktere in dieser Runde.</Empty> : null}
      {claimed.length > 0 ? <h4 className="side-heading">Am Tisch</h4> : null}
      {claimed.map((character) => (
        <CharacterCard key={character.id} character={character} {...props} />
      ))}
      {free.length > 0 ? (
        <h4 className="side-heading">
          Noch frei <span className="muted">– warten auf Spieler</span>
        </h4>
      ) : null}
      {free.map((character) => (
        <CharacterCard key={character.id} character={character} {...props} />
      ))}

      {session.world.characterTemplates.length > 0 ? (
        <section className="card compact">
          <h3>Charakter hinzufügen</h3>
          <div className="row">
            <select value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
              {session.world.characterTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.portrait} {template.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="secondary"
              onClick={() => void act({ type: 'CHARACTER_ADD', templateId })}
            >
              Hinzufügen
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function CharacterCard({ character, session, act }: LiveProps & { character: Character }) {
  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState(session.world.items[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState('');
  const player = character.playerId ? session.players[character.playerId] : undefined;
  const attributes = effectiveAttributes(character, session.world);

  return (
    <article
      className={`card compact hero-card${player ? '' : ' unclaimed'}`}
      style={{ borderLeftColor: character.color }}
    >
      <header className="hero-head" onClick={() => setOpen(!open)}>
        <Portrait
          portrait={character.portrait}
          imageUrl={character.imageUrl}
          color={character.color}
          size={40}
        />
        <div className="hero-name">
          <strong>{character.name}</strong>
          <small>
            {player ? (
              <>
                <span className={player.connected ? 'dot online' : 'dot'} /> {player.name}
              </>
            ) : (
              character.concept
            )}
          </small>
        </div>
        <span className={open ? 'chevron open' : 'chevron'}>
          <Glyph name="chevron" size={16} />
        </span>
      </header>
      {session.world.useHitPoints ? (
        <div className="row hp-row">
          <button
            type="button"
            className="icon-button"
            aria-label="1 Schaden"
            onClick={() =>
              void act({ type: 'CHARACTER_ADJUST', characterId: character.id, hp: -1 })
            }
          >
            −
          </button>
          <HpBar hp={character.hp} maxHp={character.maxHp} />
          <button
            type="button"
            className="icon-button"
            aria-label="1 heilen"
            onClick={() => void act({ type: 'CHARACTER_ADJUST', characterId: character.id, hp: 1 })}
          >
            +
          </button>
        </div>
      ) : null}
      {character.conditions.length > 0 ? (
        <div className="row wrap">
          {character.conditions.map((entry) => (
            <button
              type="button"
              key={entry}
              className="chip condition"
              title="Entfernen"
              onClick={() =>
                void act({
                  type: 'CHARACTER_UPDATE',
                  characterId: character.id,
                  patch: { conditions: character.conditions.filter((other) => other !== entry) },
                })
              }
            >
              {entry} ✕
            </button>
          ))}
        </div>
      ) : null}
      {open ? (
        <div className="hero-details">
          <div className="attribute-chips">
            {session.world.attributes.map((attribute) => (
              <span key={attribute.id} className="attr" title={attribute.name}>
                {attribute.short} <strong>{attributes[attribute.id] ?? 0}</strong>
              </span>
            ))}
            <span className="attr">
              💰 <strong>{character.gold}</strong>
            </span>
          </div>
          <div className="row">
            <button
              type="button"
              className="ghost small"
              onClick={() =>
                void act({ type: 'CHARACTER_ADJUST', characterId: character.id, gold: -5 })
              }
            >
              −5 {session.world.currencyName}
            </button>
            <button
              type="button"
              className="ghost small"
              onClick={() =>
                void act({ type: 'CHARACTER_ADJUST', characterId: character.id, gold: 5 })
              }
            >
              +5 {session.world.currencyName}
            </button>
            {session.world.useHitPoints ? (
              <button
                type="button"
                className="ghost small"
                onClick={() =>
                  void act({
                    type: 'CHARACTER_ADJUST',
                    characterId: character.id,
                    hp: character.maxHp,
                  })
                }
              >
                Voll heilen
              </button>
            ) : null}
          </div>
          <div className="row">
            <input
              type="text"
              placeholder="Zustand (z. B. vergiftet)"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && condition.trim()) {
                  void act({
                    type: 'CHARACTER_UPDATE',
                    characterId: character.id,
                    patch: { conditions: [...character.conditions, condition] },
                  });
                  setCondition('');
                }
              }}
            />
          </div>

          <h4>
            Inventar ({character.inventory.length}
            {character.inventorySlots ? ` / ${character.inventorySlots}` : ''})
          </h4>
          <ul className="mini-inventory">
            {character.inventory.map((entry) => {
              const item = findItem(session.world, entry.itemId);
              return (
                <li key={entry.uid}>
                  <span>
                    {item?.icon} {item?.name ?? '?'}{' '}
                    {entry.quantity > 1 ? `×${entry.quantity}` : ''} {entry.equipped ? '🛡' : ''}
                  </span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Wegnehmen"
                    title="Wegnehmen"
                    onClick={() =>
                      void act({
                        type: 'ITEM_TAKE',
                        characterId: character.id,
                        uid: entry.uid,
                        quantity: 1,
                      })
                    }
                  >
                    −
                  </button>
                </li>
              );
            })}
          </ul>
          {session.world.items.length > 0 ? (
            <div className="row">
              <select value={itemId} onChange={(event) => setItemId(event.target.value)}>
                {session.world.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.icon} {item.name}
                  </option>
                ))}
              </select>
              <div className="narrow">
                <NumberInput
                  value={quantity}
                  min={1}
                  onChange={(value) => setQuantity(Math.max(1, Math.round(value)))}
                />
              </div>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  void act({ type: 'ITEM_GIVE', characterId: character.id, itemId, quantity })
                }
              >
                Geben
              </button>
            </div>
          ) : null}
          {character.secret ? <p className="gm-note">🔒 Geheimwissen: {character.secret}</p> : null}
          {character.notes ? (
            <p className="muted small">📝 Notizen des Spielers: {character.notes}</p>
          ) : null}
          <div className="row">
            {player ? (
              <button
                type="button"
                className="ghost small"
                onClick={() => void act({ type: 'CHARACTER_RELEASE', characterId: character.id })}
              >
                Vom Spieler lösen
              </button>
            ) : null}
            <button
              type="button"
              className="ghost small danger"
              onClick={() => {
                if (window.confirm(`${character.name} aus der Runde entfernen?`))
                  void act({ type: 'CHARACTER_REMOVE', characterId: character.id });
              }}
            >
              Entfernen
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
