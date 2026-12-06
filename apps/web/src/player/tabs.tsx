import { DieShape } from '../components/Dice';
import {
  EQUIP_SLOT_LABELS,
  ITEM_CATEGORY_LABELS,
  ITEM_RARITY_LABELS,
  effectiveAttributes,
  type Command,
  type InventoryEntry,
  type ItemDef,
  type PlayerView,
  type World,
} from '@pnp-engine/shared';
import { useEffect, useRef, useState } from 'react';
import { MapView } from '../components/MapView';
import { TrackerDisplay } from '../components/Trackers';
import { Empty, HpBar, Modal, NumberInput, Portrait } from '../components/ui';
import { RARITY_COLORS } from '../gm/editors/ItemEditor';

interface TabProps {
  view: PlayerView;
  act: (command: Command, success?: string) => Promise<boolean>;
}

export function CharacterTab({ view, act, onLeave }: TabProps & { onLeave: () => void }) {
  const character = view.character;
  const [notes, setNotes] = useState(character?.notes ?? '');
  const [showSecret, setShowSecret] = useState(false);
  if (!character) return null;
  // Für effektive Werte genügt ein Mini-World-Objekt mit den bekannten Items.
  const attributes = effectiveAttributes(character, { items: view.itemDefs } as World);

  return (
    <div className="stack">
      <section className="card hero-sheet" style={{ borderTopColor: character.color }}>
        <div className="hero-sheet-head">
          <Portrait
            portrait={character.portrait}
            imageUrl={character.imageUrl}
            color={character.color}
            size={72}
          />
          <div>
            <h2>{character.name}</h2>
            <p className="muted">{character.concept}</p>
          </div>
        </div>
        {view.useHitPoints ? <HpBar hp={character.hp} maxHp={character.maxHp} /> : null}
        {character.conditions.length > 0 ? (
          <div className="row wrap">
            {character.conditions.map((condition) => (
              <span key={condition} className="chip condition">
                {condition}
              </span>
            ))}
          </div>
        ) : null}
        <div className="attribute-tiles">
          {view.attributes.map((attribute) => {
            const base = character.attributes[attribute.id] ?? 0;
            const value = attributes[attribute.id] ?? base;
            return (
              <div key={attribute.id} className="attribute-tile">
                <span>{attribute.name}</span>
                <strong>{value}</strong>
                {value !== base ? <small>Basis {base}</small> : null}
              </div>
            );
          })}
          <div className="attribute-tile gold">
            <span>{view.currencyName}</span>
            <strong>{character.gold}</strong>
          </div>
        </div>
        {character.description ? <p>{character.description}</p> : null}
      </section>

      {view.trackers.length > 0 ? (
        <section className="card">
          <h3>Lage der Gruppe</h3>
          <div className="tracker-list">
            {view.trackers.map((tracker) => (
              <TrackerDisplay key={tracker.id} tracker={tracker} />
            ))}
          </div>
        </section>
      ) : null}

      {character.abilities.length > 0 ? (
        <section className="card">
          <h3>Fähigkeiten</h3>
          <ul className="ability-list">
            {character.abilities.map((ability, index) => (
              <li key={index}>
                <strong>{ability.name}</strong>
                <span>{ability.description}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {character.secret ? (
        <section className="card secret-card">
          <h3>Dein Geheimnis</h3>
          {showSecret ? (
            <p>{character.secret}</p>
          ) : (
            <p className="muted">Nur du kannst das sehen. Lass niemanden auf dein Handy schauen.</p>
          )}
          <button type="button" className="secondary" onClick={() => setShowSecret(!showSecret)}>
            {showSecret ? 'Verbergen' : 'Aufdecken'}
          </button>
        </section>
      ) : null}

      {view.rulesSummary ? (
        <section className="card">
          <h3>Regeln in Kürze</h3>
          <p className="rules-text">{view.rulesSummary}</p>
        </section>
      ) : null}

      <section className="card">
        <h3>Notizen</h3>
        <textarea
          rows={5}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Hinweise, Namen, Verdächtige …"
        />
        <button
          type="button"
          className="secondary"
          disabled={notes === character.notes}
          onClick={() => void act({ type: 'NOTES_SET', notes }, 'Notizen gespeichert.')}
        >
          Speichern
        </button>
      </section>

      {view.party.length > 1 ? (
        <section className="card">
          <h3>Gruppe</h3>
          <ul className="party-list">
            {view.party
              .filter((member) => member.id !== character.id)
              .map((member) => (
                <li key={member.id}>
                  <Portrait
                    portrait={member.portrait}
                    imageUrl={member.imageUrl}
                    color={member.color}
                    size={34}
                  />
                  <span className="grow">
                    <strong>{member.name}</strong>
                    <small className="muted">
                      {member.playerName} {member.connected ? '' : '· offline'}
                    </small>
                  </span>
                  {member.hp !== undefined ? (
                    <span className="hp-chip">
                      {member.hp}/{member.maxHp} LP
                    </span>
                  ) : null}
                </li>
              ))}
          </ul>
        </section>
      ) : null}
      <button
        type="button"
        className="link-button"
        onClick={() => {
          if (
            window.confirm(
              'Dieses Gerät abmelden? Dein Charakter bleibt erhalten; die Spielleitung kann ihn neu zuweisen.',
            )
          )
            onLeave();
        }}
      >
        Von diesem Gerät abmelden
      </button>
    </div>
  );
}

export function InventoryTab({ view, act }: TabProps) {
  const character = view.character;
  const [selected, setSelected] = useState<InventoryEntry>();
  if (!character) return null;
  const defs = new Map(view.itemDefs.map((item) => [item.id, item]));
  const weight = character.inventory.reduce(
    (sum, entry) => sum + (defs.get(entry.itemId)?.weight ?? 0) * entry.quantity,
    0,
  );
  const equipped = character.inventory.filter((entry) => entry.equipped);
  const bag = character.inventory.filter((entry) => !entry.equipped);

  const renderEntry = (entry: InventoryEntry) => {
    const item = defs.get(entry.itemId);
    return (
      <button
        type="button"
        key={entry.uid}
        className="inventory-slot"
        style={{ borderColor: item ? RARITY_COLORS[item.rarity] : undefined }}
        onClick={() => setSelected(entry)}
      >
        <span className="slot-icon">{item?.icon ?? '❔'}</span>
        <span className="slot-name">{item?.name ?? 'Unbekannt'}</span>
        {entry.quantity > 1 ? <span className="slot-qty">×{entry.quantity}</span> : null}
        {entry.equipped ? <span className="slot-equipped">angelegt</span> : null}
      </button>
    );
  };

  const current = selected
    ? character.inventory.find((entry) => entry.uid === selected.uid)
    : undefined;
  const currentItem = current ? defs.get(current.itemId) : undefined;

  return (
    <div className="stack">
      <div className="inventory-head">
        <span>
          {character.inventory.length}
          {character.inventorySlots ? ` / ${character.inventorySlots}` : ''} Plätze
        </span>
        <span>Last {Math.round(weight * 10) / 10}</span>
        <span>
          {character.gold} {view.currencyName}
        </span>
      </div>
      {equipped.length > 0 ? (
        <section>
          <h3>Angelegt</h3>
          <div className="inventory-grid">{equipped.map(renderEntry)}</div>
        </section>
      ) : null}
      <section>
        <h3>Rucksack</h3>
        {bag.length === 0 ? (
          <Empty>Leer.</Empty>
        ) : (
          <div className="inventory-grid">{bag.map(renderEntry)}</div>
        )}
      </section>
      {view.settings.allowTrade && view.party.length > 1 ? (
        <GoldTransfer view={view} act={act} />
      ) : null}

      {current && currentItem ? (
        <ItemModal
          entry={current}
          item={currentItem}
          view={view}
          act={act}
          onClose={() => setSelected(undefined)}
        />
      ) : null}
    </div>
  );
}

function ItemModal({
  entry,
  item,
  view,
  act,
  onClose,
}: TabProps & { entry: InventoryEntry; item: ItemDef; onClose: () => void }) {
  const [target, setTarget] = useState('');
  const [quantity, setQuantity] = useState(1);
  const others = view.party.filter((member) => member.id !== view.character?.id);
  const attributeName = (id: string) =>
    view.attributes.find((attribute) => attribute.id === id)?.name ?? id;
  return (
    <Modal title={`${item.icon} ${item.name}`} onClose={onClose}>
      <p className="item-meta" style={{ color: RARITY_COLORS[item.rarity] }}>
        {ITEM_RARITY_LABELS[item.rarity]} · {ITEM_CATEGORY_LABELS[item.category]}
        {item.slot && item.equippable ? ` · ${EQUIP_SLOT_LABELS[item.slot]}` : ''}
      </p>
      {item.description ? <p>{item.description}</p> : null}
      {item.effects.length > 0 ? (
        <ul className="effect-list">
          {item.effects.map((effect, index) => (
            <li key={index}>
              {effect.kind === 'heal'
                ? `Heilt ${effect.amount} LP`
                : effect.kind === 'damage'
                  ? `Verursacht ${effect.amount} Schaden`
                  : effect.kind === 'gold'
                    ? `${effect.amount} ${view.currencyName}`
                    : `${effect.amount > 0 ? '+' : ''}${effect.amount} ${attributeName(effect.attributeId)} (ausgerüstet)`}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="muted small">
        Gewicht {item.weight} · Wert {item.value} {view.currencyName}
        {entry.quantity > 1 ? ` · Anzahl ${entry.quantity}` : ''}
      </p>
      <div className="row wrap">
        {item.usable ? (
          <button
            type="button"
            onClick={async () => {
              if (await act({ type: 'ITEM_USE', uid: entry.uid }, `${item.name} benutzt.`))
                onClose();
            }}
          >
            Benutzen
          </button>
        ) : null}
        {item.equippable ? (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              void act({ type: 'ITEM_EQUIP', uid: entry.uid, equipped: !entry.equipped })
            }
          >
            {entry.equipped ? 'Ablegen' : 'Anlegen'}
          </button>
        ) : null}
        <button
          type="button"
          className="ghost danger"
          onClick={async () => {
            if (
              window.confirm(`${item.name} wegwerfen?`) &&
              (await act({ type: 'ITEM_DROP', uid: entry.uid, quantity: 1 }))
            )
              onClose();
          }}
        >
          Wegwerfen
        </button>
      </div>
      {view.settings.allowTrade && others.length > 0 ? (
        <div className="give-box">
          <h4>Übergeben</h4>
          <div className="row">
            <select value={target} onChange={(event) => setTarget(event.target.value)}>
              <option value="">an …</option>
              {others.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.portrait} {member.name}
                </option>
              ))}
            </select>
            {entry.quantity > 1 ? (
              <div className="narrow">
                <NumberInput
                  value={quantity}
                  min={1}
                  max={entry.quantity}
                  onChange={(value) =>
                    setQuantity(Math.max(1, Math.min(entry.quantity, Math.round(value))))
                  }
                />
              </div>
            ) : null}
            <button
              type="button"
              className="secondary"
              disabled={!target}
              onClick={async () => {
                if (
                  await act(
                    { type: 'ITEM_TRANSFER', uid: entry.uid, quantity, toCharacterId: target },
                    'Übergeben.',
                  )
                )
                  onClose();
              }}
            >
              Geben
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function GoldTransfer({ view, act }: TabProps) {
  const [target, setTarget] = useState('');
  const [amount, setAmount] = useState(1);
  const others = view.party.filter((member) => member.id !== view.character?.id);
  return (
    <section className="card compact">
      <h3>{view.currencyName} übergeben</h3>
      <div className="row">
        <select value={target} onChange={(event) => setTarget(event.target.value)}>
          <option value="">an …</option>
          {others.map((member) => (
            <option key={member.id} value={member.id}>
              {member.portrait} {member.name}
            </option>
          ))}
        </select>
        <div className="narrow">
          <NumberInput
            value={amount}
            min={1}
            onChange={(value) => setAmount(Math.max(1, Math.round(value)))}
          />
        </div>
        <button
          type="button"
          className="secondary"
          disabled={!target}
          onClick={() =>
            void act({ type: 'GOLD_TRANSFER', amount, toCharacterId: target }, 'Übergeben.')
          }
        >
          Geben
        </button>
      </div>
    </section>
  );
}

export function MapTab({ view, act }: TabProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const map = view.map;
  if (!map) return <Empty>Noch keine Karte.</Empty>;
  const location = map.locations.find((candidate) => candidate.id === selectedId);
  const myLocation = view.character?.locationId;
  const npcsHere = view.npcs.filter((npc) => npc.locationId === selectedId);
  const reachable = (() => {
    if (!view.settings.allowPlayerMovement || !location || location.id === myLocation) return false;
    const current = map.locations.find((candidate) => candidate.id === myLocation);
    if (!current) return true;
    const anyConnections = map.locations.some((candidate) => candidate.connections.length > 0);
    return (
      !anyConnections ||
      current.connections.includes(location.id) ||
      location.connections.includes(current.id)
    );
  })();

  return (
    <div className="stack">
      <h2 className="map-title">{map.name}</h2>
      <MapView
        imageUrl={map.imageUrl}
        aspect={map.aspect}
        locations={map.locations}
        selectedId={selectedId}
        highlightIds={myLocation ? [myLocation] : []}
        tokens={[
          ...view.party
            .filter((member) => member.locationId)
            .map((member) => ({
              id: member.id,
              locationId: member.locationId ?? '',
              label: member.portrait,
              imageUrl: member.imageUrl,
              color: member.color,
              title: member.name,
              kind: 'character' as const,
            })),
          ...view.npcs
            .filter((npc) => npc.locationId)
            .map((npc) => ({
              id: npc.id,
              locationId: npc.locationId ?? '',
              label: npc.portrait,
              imageUrl: npc.imageUrl,
              color: npc.color,
              title: npc.name,
              kind: 'npc' as const,
            })),
        ]}
        onLocationClick={setSelectedId}
      />
      {location ? (
        <section className="card compact">
          <h3>
            {location.icon} {location.name}
          </h3>
          {location.description ? <p>{location.description}</p> : null}
          {npcsHere.length > 0 ? (
            <p className="muted small">
              Hier: {npcsHere.map((npc) => `${npc.portrait} ${npc.name}`).join(', ')}
            </p>
          ) : null}
          {reachable ? (
            <button
              type="button"
              onClick={() => void act({ type: 'PLAYER_MOVE', locationId: location.id })}
            >
              Hierher gehen
            </button>
          ) : null}
        </section>
      ) : (
        <p className="muted small">
          {view.settings.allowPlayerMovement
            ? 'Tippe einen Ort an, um hinzugehen.'
            : 'Tippe einen Ort an, um mehr zu erfahren.'}
        </p>
      )}
    </div>
  );
}

export function ChatTab({ view, act }: TabProps) {
  const [to, setTo] = useState('gm');
  const [text, setText] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [view.messages.length]);
  const send = async () => {
    if (!text.trim()) return;
    if (await act({ type: 'MESSAGE_SEND', to, text })) setText('');
  };
  const nameOf = (id: string) => (id === view.you.id ? 'Du' : (view.names[id] ?? id));
  const talkableNpcs = view.npcs.filter(
    (npc) =>
      !npc.onActiveMap ||
      !view.character?.locationId ||
      npc.locationId === view.character.locationId,
  );

  return (
    <div className="chat-tab">
      <ul className="chat-list" ref={listRef}>
        {view.messages.length === 0 ? <li className="muted">Noch keine Nachrichten.</li> : null}
        {view.messages.map((message) => (
          <li
            key={message.id}
            className={`chat-message from-${message.from === view.you.id ? 'me' : message.from === 'system' ? 'system' : message.from.startsWith('npc:') ? 'npc' : 'other'}${message.to !== 'all' ? ' private' : ''}`}
          >
            <span className="chat-meta">
              {nameOf(message.from)}
              {message.to !== 'all'
                ? ` → ${message.to === view.you.id ? 'dich' : nameOf(message.to)} (privat)`
                : ''}
            </span>
            <span>{message.text}</span>
          </li>
        ))}
      </ul>
      <div className="chat-compose">
        <select value={to} onChange={(event) => setTo(event.target.value)} aria-label="Empfänger">
          <option value="gm">An die Spielleitung (privat)</option>
          <option value="all">an alle</option>
          {talkableNpcs.map((npc) => (
            <option key={npc.id} value={`npc:${npc.id}`}>
              An {npc.name}
            </option>
          ))}
        </select>
        <div className="row">
          <input
            type="text"
            value={text}
            placeholder="Nachricht …"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && void send()}
          />
          <button type="button" onClick={() => void send()} disabled={!text.trim()}>
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}

const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100];

/** Würfelbecher: Würfel antippen sammelt sie, „Würfeln“ wirft alle zusammen. */
export function DiceTab({ view, act }: TabProps) {
  const [pool, setPool] = useState<Record<number, number>>({});
  const [modifier, setModifier] = useState(0);
  const [secret, setSecret] = useState(false);
  const [custom, setCustom] = useState('');
  const log = [...view.rolls].reverse();
  const expression =
    DICE_SIDES.filter((sides) => pool[sides])
      .map((sides) => `${pool[sides]}d${sides}`)
      .join('+') + (modifier ? `${modifier > 0 ? '+' : '-'}${Math.abs(modifier)}` : '');
  const label = expression.replace(/d/g, 'W');
  const empty = DICE_SIDES.every((sides) => !pool[sides]);
  const roll = async (value: string) => {
    if (await act({ type: 'DICE_ROLL', expression: value, secret })) {
      setPool({});
      setModifier(0);
    }
  };

  return (
    <div className="stack dice-tab">
      <section className="card dice-tray">
        <div className="dice-row">
          {DICE_SIDES.map((sides) => (
            <button
              type="button"
              key={sides}
              className={pool[sides] ? 'die-button picked' : 'die-button'}
              onClick={() => setPool({ ...pool, [sides]: (pool[sides] ?? 0) + 1 })}
              onContextMenu={(event) => {
                event.preventDefault();
                setPool({ ...pool, [sides]: Math.max(0, (pool[sides] ?? 0) - 1) });
              }}
              aria-label={`W${sides} hinzufügen`}
            >
              <DieShape sides={sides} size={34} />
              <span>W{sides}</span>
              {pool[sides] ? <span className="die-count">{pool[sides]}</span> : null}
            </button>
          ))}
        </div>
        <div className="dice-pool">
          <div className="modifier">
            <button
              type="button"
              className="icon-button"
              aria-label="Modifikator verringern"
              onClick={() => setModifier(modifier - 1)}
            >
              −
            </button>
            <span title="Modifikator">{modifier >= 0 ? `+${modifier}` : modifier}</span>
            <button
              type="button"
              className="icon-button"
              aria-label="Modifikator erhöhen"
              onClick={() => setModifier(modifier + 1)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="roll-button"
            disabled={empty}
            onClick={() => void roll(expression)}
          >
            {empty ? 'Würfel antippen' : `${label} würfeln`}
          </button>
          {!empty ? (
            <button type="button" className="ghost small" onClick={() => setPool({})}>
              Leeren
            </button>
          ) : null}
        </div>
        <label className="checkbox secret-roll">
          <input
            type="checkbox"
            checked={secret}
            onChange={(event) => setSecret(event.target.checked)}
          />{' '}
          Verdeckt (nur du und die Spielleitung)
        </label>
        <details className="custom-roll">
          <summary>Eigener Ausdruck</summary>
          <form
            className="row"
            onSubmit={(event) => {
              event.preventDefault();
              if (custom.trim()) void roll(custom.trim());
            }}
          >
            <input
              type="text"
              placeholder="z. B. 3d6+2"
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
            <button type="submit" className="secondary">
              Würfeln
            </button>
          </form>
        </details>
      </section>

      {log.length === 0 ? <Empty>Noch nichts gewürfelt.</Empty> : null}
      <ol className="roll-cards">
        {log.map((entry, index) => {
          const mine = entry.by === view.you.id;
          return (
            <li
              key={entry.id}
              className={`roll-card${mine ? ' mine' : ''}${index === 0 ? ' latest' : ''}`}
            >
              <div className="roll-card-head">
                <strong>{mine ? 'Du' : (view.names[entry.by] ?? 'Jemand')}</strong>
                <span className="muted">
                  {entry.result.expression.replace(/d/g, 'W')}
                  {entry.secret ? ' · verdeckt' : ''}
                </span>
              </div>
              <div className="roll-card-body">
                <span className="roll-dice">
                  {entry.result.rolls.map((die, dieIndex) => (
                    <span
                      key={dieIndex}
                      className={`roll-die${die.value === die.sides ? ' crit' : ''}${die.value === 1 ? ' fumble' : ''}`}
                    >
                      <DieShape sides={die.sides} size={30} value={die.value} />
                    </span>
                  ))}
                  {entry.result.modifier ? (
                    <span className="roll-mod">
                      {entry.result.modifier > 0 ? '+' : '−'}
                      {Math.abs(entry.result.modifier)}
                    </span>
                  ) : null}
                </span>
                <span className="roll-total">{entry.result.total}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function QuestTab({ view }: { view: PlayerView }) {
  const active = view.quests.filter((quest) => quest.status === 'active');
  const finished = view.quests.filter((quest) => quest.status !== 'active');
  return (
    <div className="stack">
      {view.stage ? (
        <section className="card stage-card">
          <p className="quest-meta">
            {view.stage.label} {ROMAN[view.stage.number - 1] ?? view.stage.number}
          </p>
          <h2>{view.stage.title}</h2>
          {view.stage.intro ? <p className="pre-line">{view.stage.intro}</p> : null}
        </section>
      ) : null}
      <section className="card">
        <h2>Questbuch</h2>
        {active.length === 0 ? <Empty>Gerade kein offener Auftrag.</Empty> : null}
        <div className="quest-list">
          {[...active, ...finished].map((quest) => (
            <article
              key={quest.id}
              className={`quest-card ${quest.status}${quest.main ? ' main' : ''}`}
            >
              <h3>
                {quest.main ? '⚜' : '✦'} {quest.title}
                {quest.status === 'completed' ? ' ✓' : quest.status === 'failed' ? ' ✗' : ''}
              </h3>
              {quest.giver ? (
                <p className="quest-meta">
                  Auftrag von {quest.giver.portrait} {quest.giver.name}
                </p>
              ) : null}
              {quest.description ? <p>{quest.description}</p> : null}
              <ul>
                {quest.objectives.map((objective) => (
                  <li key={objective.id} className={objective.done ? 'done' : ''}>
                    {objective.done ? '☑' : '☐'} {objective.text}
                    {objective.optional ? <em className="muted"> (optional)</em> : null}
                  </li>
                ))}
              </ul>
              {quest.rewardText ? (
                <p className="quest-meta">Belohnung: {quest.rewardText}</p>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
