import type { Actor, Command, PlayerEventResponse } from './commands.js';
import { rollDice } from './dice.js';
import { normalizeWorld } from './factory.js';
import {
  SESSION_SCHEMA_VERSION,
  type Character,
  type ChatMessage,
  type EventResponse,
  type LiveEvent,
  type NpcState,
  type QuestProgress,
  type Session,
} from './session.js';
import type { CharacterTemplate, ItemDef, NpcDef, World } from './world.js';

export interface ReducerContext {
  now: number;
  random: () => number;
  createId: (prefix: string) => string;
}

export type ReducerResult = { ok: true; session: Session } | { ok: false; error: string };

const MAX_MESSAGES = 300;
const MAX_ROLLS = 100;
const MAX_EVENTS = 40;
const MAX_TEXT = 2000;
const QTE_GRACE_MS = 3000;
export const SEQUENCE_SYMBOLS = ['⬆️', '⬇️', '⬅️', '➡️', '🔴', '🔵'] as const;

class CommandError extends Error {}
function fail(message: string): never {
  throw new CommandError(message);
}

// ---------------------------------------------------------------------------
// Hilfsfunktionen, die auch Clients nutzen
// ---------------------------------------------------------------------------

export function findItem(world: World, itemId: string): ItemDef | undefined {
  return world.items.find((item) => item.id === itemId);
}

/** Basiswerte plus Boni aus ausgerüsteten Gegenständen. */
export function effectiveAttributes(character: Character, world: World): Record<string, number> {
  const result: Record<string, number> = { ...character.attributes };
  for (const entry of character.inventory) {
    if (!entry.equipped) continue;
    const item = findItem(world, entry.itemId);
    for (const effect of item?.effects ?? []) {
      if (effect.kind === 'attribute') {
        result[effect.attributeId] = (result[effect.attributeId] ?? 0) + effect.amount;
      }
    }
  }
  return result;
}

export function inventoryWeight(character: Character, world: World): number {
  return character.inventory.reduce(
    (sum, entry) => sum + (findItem(world, entry.itemId)?.weight ?? 0) * entry.quantity,
    0,
  );
}

export function instantiateCharacter(
  template: CharacterTemplate,
  world: World,
  createId: (prefix: string) => string,
): Character {
  const character: Character = {
    id: createId('char'),
    templateId: template.id,
    name: template.name,
    concept: template.concept,
    description: template.description,
    portrait: template.portrait,
    ...(template.imageUrl === undefined ? {} : { imageUrl: template.imageUrl }),
    color: template.color,
    attributes: { ...template.attributes },
    hp: template.maxHp,
    maxHp: template.maxHp,
    gold: template.gold,
    inventorySlots: template.inventorySlots,
    inventory: [],
    abilities: template.abilities.map((ability) => ({ ...ability })),
    secret: template.secret,
    notes: '',
    conditions: [],
  };
  for (const stack of template.startingItems) {
    const item = findItem(world, stack.itemId);
    if (item !== undefined) {
      addItem(character, item, stack.quantity, createId, true);
    }
  }
  return character;
}

export function instantiateNpc(def: NpcDef, id: string = def.id): NpcState {
  return {
    id,
    name: def.name,
    portrait: def.portrait,
    ...(def.imageUrl === undefined ? {} : { imageUrl: def.imageUrl }),
    color: def.color,
    description: def.description,
    ...(def.mapId === undefined ? {} : { mapId: def.mapId }),
    ...(def.locationId === undefined ? {} : { locationId: def.locationId }),
    visible: !def.hiddenAtStart,
    autoReply: def.autoReply,
    attitude: 0,
    memory: [],
  };
}

/** Findet die Vorlage zu einer NPC-Instanz (Instanz-IDs beginnen mit der Vorlagen-ID). */
export function findNpcDef(world: World, npcId: string): NpcDef | undefined {
  return (
    world.npcs.find((def) => def.id === npcId) ??
    world.npcs.find((def) => npcId.startsWith(`${def.id}~`))
  );
}

export function createSession(
  world: World,
  context: Pick<ReducerContext, 'now' | 'createId'>,
): Session {
  const snapshot = normalizeWorld(structuredClone(world));
  const characters: Record<string, Character> = {};
  for (const template of snapshot.characterTemplates) {
    const character = instantiateCharacter(template, snapshot, context.createId);
    characters[character.id] = character;
  }
  const npcs: Record<string, NpcState> = {};
  for (const def of snapshot.npcs) npcs[def.id] = instantiateNpc(def);
  const revealed: Record<string, string[]> = {};
  for (const map of snapshot.maps) {
    revealed[map.id] = map.locations
      .filter((location) => !location.hiddenAtStart)
      .map((location) => location.id);
  }
  const firstMap = snapshot.maps[0];
  const trackers: Record<string, number> = {};
  for (const tracker of snapshot.trackers) trackers[tracker.id] = tracker.start;
  const quests: Record<string, QuestProgress> = {};
  for (const quest of snapshot.quests) quests[quest.id] = emptyQuestProgress();
  return {
    schemaVersion: SESSION_SCHEMA_VERSION,
    id: context.createId('session'),
    world: snapshot,
    createdAt: context.now,
    lobbyOpen: true,
    players: {},
    playerTokens: {},
    characters,
    npcs,
    ...(firstMap === undefined ? {} : { activeMapId: firstMap.id }),
    revealed,
    quests,
    trackers,
    events: [],
    messages: [],
    rolls: [],
    presentation: { mode: 'lobby' },
    settings: { allowPlayerMovement: false, allowTrade: true, showPartyHp: true },
  };
}

export function emptyQuestProgress(): QuestProgress {
  return { status: 'hidden', done: [], revealed: [], rewarded: false };
}

/** Fügt Items hinzu; wirft bei vollem Inventar. */
function addItem(
  character: Character,
  item: ItemDef,
  quantity: number,
  createId: (prefix: string) => string,
  ignoreSlots = false,
): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    fail('Ungültige Anzahl.');
  }
  const slotsFree = (needed: number) =>
    ignoreSlots ||
    character.inventorySlots === 0 ||
    character.inventory.length + needed <= character.inventorySlots;

  if (item.stackable) {
    const stack = character.inventory.find((entry) => entry.itemId === item.id);
    if (stack !== undefined) {
      stack.quantity += quantity;
      return;
    }
    if (!slotsFree(1)) fail(`Das Inventar von ${character.name} ist voll.`);
    character.inventory.push({ uid: createId('inv'), itemId: item.id, quantity, equipped: false });
    return;
  }
  if (!slotsFree(quantity)) fail(`Das Inventar von ${character.name} ist voll.`);
  for (let index = 0; index < quantity; index += 1) {
    character.inventory.push({
      uid: createId('inv'),
      itemId: item.id,
      quantity: 1,
      equipped: false,
    });
  }
}

function removeEntry(character: Character, uid: string, quantity: number): number {
  const entry = character.inventory.find((candidate) => candidate.uid === uid);
  if (entry === undefined) fail('Gegenstand nicht im Inventar.');
  const amount = Math.min(entry.quantity, Math.max(1, Math.floor(quantity)));
  entry.quantity -= amount;
  if (entry.quantity <= 0) {
    character.inventory = character.inventory.filter((candidate) => candidate.uid !== uid);
  }
  return amount;
}

function cleanText(text: unknown, max = MAX_TEXT): string {
  if (typeof text !== 'string') fail('Text fehlt.');
  const trimmed = text.trim();
  if (trimmed.length === 0) fail('Text darf nicht leer sein.');
  return trimmed.slice(0, max);
}

function playerName(session: Session, id: string): string {
  if (id === 'gm') return 'Spielleitung';
  if (id === 'system') return 'System';
  if (id.startsWith('npc:')) return session.npcs[id.slice(4)]?.name ?? 'NPC';
  const player = session.players[id];
  if (player === undefined) return 'Unbekannt';
  const character =
    player.characterId === undefined ? undefined : session.characters[player.characterId];
  return character?.name ?? player.name;
}

function pushMessage(
  session: Session,
  context: ReducerContext,
  message: Omit<ChatMessage, 'id' | 'at'>,
): void {
  session.messages.push({ ...message, id: context.createId('msg'), at: context.now });
  if (session.messages.length > MAX_MESSAGES) {
    session.messages.splice(0, session.messages.length - MAX_MESSAGES);
  }
}

function getCharacter(session: Session, id: string): Character {
  const character = session.characters[id];
  if (character === undefined) fail('Charakter nicht gefunden.');
  return character;
}

function ownCharacter(session: Session, playerId: string): Character {
  const player = session.players[playerId];
  if (player?.characterId === undefined) fail('Du hast noch keinen Charakter gewählt.');
  return getCharacter(session, player.characterId);
}

function clampHp(character: Character): void {
  character.maxHp = Math.max(1, Math.round(character.maxHp));
  character.hp = Math.min(character.maxHp, Math.max(0, Math.round(character.hp)));
}

function closeEvent(event: LiveEvent): void {
  event.status = 'closed';
}

function resolveCheck(
  session: Session,
  event: LiveEvent,
  playerId: string,
  response: Extract<PlayerEventResponse, { kind: 'check' }>,
  context: ReducerContext,
): EventResponse {
  if (event.spec.kind !== 'check') fail('Falscher Ereignistyp.');
  const character = ownCharacter(session, playerId);
  const attributes = effectiveAttributes(character, session.world);
  const bonus =
    event.spec.attributeId === undefined ? 0 : (attributes[event.spec.attributeId] ?? 0);
  let roll: number;
  let manual = false;
  if (response.roll === undefined) {
    const result = rollDice(event.spec.dice, context.random);
    if (result === undefined) fail('Ungültiger Würfelausdruck in der Probe.');
    roll = result.total;
  } else {
    if (!Number.isFinite(response.roll) || response.roll < -100 || response.roll > 1000) {
      fail('Ungültiges Würfelergebnis.');
    }
    roll = Math.round(response.roll);
    manual = true;
  }
  if (event.spec.rollUnder) {
    // Unterwürfeln: Wurf ≤ Attribut + Modifikator.
    const target = bonus + event.spec.difficulty;
    return {
      kind: 'check',
      roll,
      bonus,
      total: roll,
      target,
      success: roll <= target,
      manual,
      at: context.now,
    };
  }
  const total = roll + bonus;
  return {
    kind: 'check',
    roll,
    bonus,
    total,
    success: total >= event.spec.difficulty,
    manual,
    at: context.now,
  };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function applyCommand(
  session: Session,
  actor: Actor,
  command: Command,
  context: ReducerContext,
): ReducerResult {
  // Alles außer der (großen, meist unveränderten) Welt wird kopiert.
  const { world, ...rest } = session;
  const next: Session = { ...structuredClone(rest), world };
  try {
    handle(next, actor, command, context);
    return { ok: true, session: next };
  } catch (error) {
    if (error instanceof CommandError) return { ok: false, error: error.message };
    throw error;
  }
}

function requireRole(actor: Actor, role: Actor['role']): void {
  if (actor.role !== role) fail('Keine Berechtigung für diese Aktion.');
}

function handle(session: Session, actor: Actor, command: Command, context: ReducerContext): void {
  switch (command.type) {
    // ----- System ---------------------------------------------------------
    case 'PLAYER_JOIN': {
      requireRole(actor, 'system');
      if (!session.lobbyOpen) fail('Die Lobby ist geschlossen.');
      const name = cleanText(command.name, 40);
      session.players[command.playerId] = {
        id: command.playerId,
        name,
        connected: true,
        joinedAt: context.now,
      };
      session.playerTokens[command.playerId] = command.token;
      if (command.characterId !== undefined) {
        claimCharacter(session, command.playerId, command.characterId);
      }
      pushMessage(session, context, {
        from: 'system',
        to: 'gm',
        text: `${name} ist beigetreten.`,
      });
      return;
    }
    case 'PLAYER_CONNECTION': {
      requireRole(actor, 'system');
      const player = session.players[command.playerId];
      if (player !== undefined) player.connected = command.connected;
      return;
    }
    case 'NPC_AUTO_SAY': {
      requireRole(actor, 'system');
      const npc = session.npcs[command.npcId];
      if (npc === undefined) fail('NPC nicht gefunden.');
      pushNpcMessage(session, context, npc, command.to, command.text);
      if (command.memory !== undefined && command.memory.trim()) {
        npc.memory = [...npc.memory, command.memory.trim().slice(0, 200)].slice(-20);
      }
      return;
    }
    case 'SYSTEM_NOTE': {
      requireRole(actor, 'system');
      pushMessage(session, context, { from: 'system', to: 'gm', text: cleanText(command.text) });
      return;
    }
    case 'TICK': {
      requireRole(actor, 'system');
      for (const event of session.events) {
        if (event.status === 'open' && event.endsAt !== undefined && context.now >= event.endsAt) {
          closeEvent(event);
        }
      }
      return;
    }

    // ----- Gemeinsam ------------------------------------------------------
    case 'MESSAGE_SEND': {
      if (actor.role === 'system') fail('Keine Berechtigung.');
      const text = cleanText(command.text);
      const from = actor.role === 'gm' ? 'gm' : actor.playerId;
      let to = command.to;
      if (actor.role === 'player') {
        if (to.startsWith('npc:')) {
          const npc = session.npcs[to.slice(4)];
          if (npc === undefined || !npc.visible) fail('Dieser NPC ist nicht ansprechbar.');
        } else if (to !== 'gm' && to !== 'all' && session.players[to] === undefined) {
          fail('Empfänger unbekannt.');
        }
      } else if (to !== 'all' && session.players[to] === undefined) {
        to = 'all';
      }
      pushMessage(session, context, { from, to, text });
      return;
    }
    case 'DICE_ROLL': {
      if (actor.role === 'system') fail('Keine Berechtigung.');
      const result = rollDice(command.expression, context.random);
      if (result === undefined) fail('Würfelausdruck nicht erkannt (z. B. 2d6+1).');
      session.rolls.push({
        id: context.createId('roll'),
        by: actor.role === 'gm' ? 'gm' : actor.playerId,
        label: (command.label ?? '').slice(0, 80),
        result,
        secret: command.secret === true,
        at: context.now,
      });
      if (session.rolls.length > MAX_ROLLS)
        session.rolls.splice(0, session.rolls.length - MAX_ROLLS);
      return;
    }

    // ----- Spieler ------------------------------------------------------
    case 'CHARACTER_CLAIM': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      claimCharacter(session, actor.playerId, command.characterId);
      return;
    }
    case 'NOTES_SET': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      ownCharacter(session, actor.playerId).notes = String(command.notes).slice(0, 5000);
      return;
    }
    case 'ITEM_USE': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      const character = ownCharacter(session, actor.playerId);
      const entry = character.inventory.find((candidate) => candidate.uid === command.uid);
      if (entry === undefined) fail('Gegenstand nicht im Inventar.');
      const item = findItem(session.world, entry.itemId);
      if (item === undefined || !item.usable) fail('Dieser Gegenstand kann nicht benutzt werden.');
      const changes: string[] = [];
      for (const effect of item.effects) {
        if (effect.kind === 'heal') {
          character.hp += effect.amount;
          changes.push(`+${effect.amount} LP`);
        } else if (effect.kind === 'damage') {
          character.hp -= effect.amount;
          changes.push(`−${effect.amount} LP`);
        } else if (effect.kind === 'gold') {
          character.gold = Math.max(0, character.gold + effect.amount);
          changes.push(
            `${effect.amount >= 0 ? '+' : ''}${effect.amount} ${session.world.currencyName}`,
          );
        }
      }
      clampHp(character);
      if (item.consumeOnUse) removeEntry(character, entry.uid, 1);
      pushMessage(session, context, {
        from: 'system',
        to: 'gm',
        text: `${character.name} benutzt ${item.icon} ${item.name}${changes.length ? ` (${changes.join(', ')})` : ''}.`,
      });
      return;
    }
    case 'ITEM_EQUIP': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      const character = ownCharacter(session, actor.playerId);
      const entry = character.inventory.find((candidate) => candidate.uid === command.uid);
      if (entry === undefined) fail('Gegenstand nicht im Inventar.');
      const item = findItem(session.world, entry.itemId);
      if (item === undefined || !item.equippable)
        fail('Dieser Gegenstand kann nicht angelegt werden.');
      if (command.equipped && item.slot !== undefined) {
        // Gleicher Slot: vorheriges Item ablegen.
        for (const other of character.inventory) {
          if (other.uid !== entry.uid && other.equipped) {
            if (findItem(session.world, other.itemId)?.slot === item.slot) other.equipped = false;
          }
        }
      }
      entry.equipped = command.equipped;
      return;
    }
    case 'ITEM_DROP': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      const character = ownCharacter(session, actor.playerId);
      const entry = character.inventory.find((candidate) => candidate.uid === command.uid);
      const item = entry === undefined ? undefined : findItem(session.world, entry.itemId);
      const amount = removeEntry(character, command.uid, command.quantity);
      pushMessage(session, context, {
        from: 'system',
        to: 'gm',
        text: `${character.name} wirft ${amount}× ${item?.name ?? 'Gegenstand'} weg.`,
      });
      return;
    }
    case 'ITEM_TRANSFER': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      if (!session.settings.allowTrade) fail('Die Spielleitung hat Tauschen deaktiviert.');
      const character = ownCharacter(session, actor.playerId);
      const target = getCharacter(session, command.toCharacterId);
      if (target.id === character.id) fail('Du kannst dir nichts selbst geben.');
      const entry = character.inventory.find((candidate) => candidate.uid === command.uid);
      if (entry === undefined) fail('Gegenstand nicht im Inventar.');
      const item = findItem(session.world, entry.itemId);
      if (item === undefined) fail('Unbekannter Gegenstand.');
      const amount = Math.min(entry.quantity, Math.max(1, Math.floor(command.quantity)));
      addItem(target, item, amount, context.createId);
      removeEntry(character, entry.uid, amount);
      const text = `${character.name} gibt ${target.name} ${amount}× ${item.icon} ${item.name}.`;
      pushMessage(session, context, { from: 'system', to: 'gm', text });
      if (target.playerId !== undefined) {
        pushMessage(session, context, { from: 'system', to: target.playerId, text });
      }
      return;
    }
    case 'GOLD_TRANSFER': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      if (!session.settings.allowTrade) fail('Die Spielleitung hat Tauschen deaktiviert.');
      const character = ownCharacter(session, actor.playerId);
      const target = getCharacter(session, command.toCharacterId);
      const amount = Math.floor(command.amount);
      if (!Number.isFinite(amount) || amount < 1) fail('Ungültiger Betrag.');
      if (amount > character.gold) fail(`Nicht genug ${session.world.currencyName}.`);
      if (target.id === character.id) fail('Du kannst dir nichts selbst geben.');
      character.gold -= amount;
      target.gold += amount;
      const text = `${character.name} gibt ${target.name} ${amount} ${session.world.currencyName}.`;
      pushMessage(session, context, { from: 'system', to: 'gm', text });
      if (target.playerId !== undefined) {
        pushMessage(session, context, { from: 'system', to: target.playerId, text });
      }
      return;
    }
    case 'PLAYER_MOVE': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      if (!session.settings.allowPlayerMovement) fail('Bewegung ist gerade gesperrt.');
      const character = ownCharacter(session, actor.playerId);
      const map = session.world.maps.find((candidate) => candidate.id === session.activeMapId);
      const destination = map?.locations.find((location) => location.id === command.locationId);
      if (map === undefined || destination === undefined) fail('Ort nicht gefunden.');
      if (!(session.revealed[map.id] ?? []).includes(destination.id)) fail('Ort nicht gefunden.');
      const current = map.locations.find((location) => location.id === character.locationId);
      if (current !== undefined && current.id !== destination.id) {
        const connected =
          current.connections.includes(destination.id) ||
          destination.connections.includes(current.id);
        const anyConnections = map.locations.some((location) => location.connections.length > 0);
        if (anyConnections && !connected) fail('Dorthin führt kein direkter Weg.');
      }
      character.locationId = destination.id;
      return;
    }
    case 'EVENT_RESPOND': {
      requireRole(actor, 'player');
      if (actor.role !== 'player') return;
      const event = session.events.find((candidate) => candidate.id === command.eventId);
      if (event === undefined) fail('Ereignis nicht gefunden.');
      if (event.status !== 'open') fail('Das Ereignis ist bereits beendet.');
      if (!event.targets.includes(actor.playerId)) fail('Dieses Ereignis gilt nicht für dich.');
      if (event.responses[actor.playerId] !== undefined) fail('Du hast bereits geantwortet.');
      const response = command.response;
      if (event.endsAt !== undefined && context.now > event.endsAt + QTE_GRACE_MS) {
        fail('Zu spät!');
      }
      let stored: EventResponse;
      if (event.spec.kind === 'poll' && response.kind === 'vote') {
        if (
          !Number.isInteger(response.option) ||
          response.option < 0 ||
          response.option >= event.spec.options.length
        ) {
          fail('Ungültige Auswahl.');
        }
        stored = { kind: 'vote', option: response.option, at: context.now };
      } else if (event.spec.kind === 'qte' && response.kind === 'qte') {
        const score = Number.isFinite(response.score) ? Math.max(0, Math.round(response.score)) : 0;
        stored = { kind: 'qte', success: response.success === true, score, at: context.now };
      } else if (event.spec.kind === 'check' && response.kind === 'check') {
        stored = resolveCheck(session, event, actor.playerId, response, context);
      } else {
        fail('Antwort passt nicht zum Ereignis.');
      }
      event.responses[actor.playerId] = stored;
      if (event.targets.every((target) => event.responses[target] !== undefined)) {
        closeEvent(event);
      }
      return;
    }

    // ----- Spielleitung -------------------------------------------------
    default:
      requireRole(actor, 'gm');
      handleGm(session, command, context);
  }
}

function pushNpcMessage(
  session: Session,
  context: ReducerContext,
  npc: NpcState,
  to: string,
  text: string,
): void {
  const target = to === 'all' || session.players[to] !== undefined ? to : 'all';
  pushMessage(session, context, { from: `npc:${npc.id}`, to: target, text: cleanText(text) });
}

function claimCharacter(session: Session, playerId: string, characterId: string): void {
  const player = session.players[playerId];
  if (player === undefined) fail('Spieler unbekannt.');
  const character = getCharacter(session, characterId);
  if (character.playerId !== undefined && character.playerId !== playerId) {
    fail(`${character.name} ist bereits vergeben.`);
  }
  if (player.characterId !== undefined && player.characterId !== characterId) {
    const previous = session.characters[player.characterId];
    if (previous !== undefined) delete previous.playerId;
  }
  character.playerId = playerId;
  player.characterId = characterId;
}

function handleGm(session: Session, command: Command, context: ReducerContext): void {
  switch (command.type) {
    case 'LOBBY_SET':
      session.lobbyOpen = command.open;
      return;
    case 'SETTINGS_SET':
      session.settings = {
        allowPlayerMovement:
          command.settings.allowPlayerMovement ?? session.settings.allowPlayerMovement,
        allowTrade: command.settings.allowTrade ?? session.settings.allowTrade,
        showPartyHp: command.settings.showPartyHp ?? session.settings.showPartyHp,
      };
      return;
    case 'PRESENTATION_SET': {
      const { mode, handoutId, message } = command.presentation;
      if (
        mode === 'handout' &&
        !session.world.handouts.some((handout) => handout.id === handoutId)
      ) {
        fail('Handout nicht gefunden.');
      }
      session.presentation = {
        mode,
        ...(handoutId === undefined ? {} : { handoutId }),
        ...(message === undefined ? {} : { message: message.slice(0, MAX_TEXT) }),
      };
      return;
    }
    case 'MAP_SET_ACTIVE': {
      if (!session.world.maps.some((map) => map.id === command.mapId))
        fail('Karte nicht gefunden.');
      if (session.activeMapId !== command.mapId) {
        session.activeMapId = command.mapId;
        for (const character of Object.values(session.characters)) delete character.locationId;
      }
      return;
    }
    case 'LOCATION_REVEAL': {
      const map = session.world.maps.find((candidate) => candidate.id === command.mapId);
      if (
        map === undefined ||
        !map.locations.some((location) => location.id === command.locationId)
      ) {
        fail('Ort nicht gefunden.');
      }
      const list = new Set(session.revealed[map.id] ?? []);
      if (command.revealed) list.add(command.locationId);
      else list.delete(command.locationId);
      session.revealed[map.id] = [...list];
      return;
    }
    case 'CHARACTER_MOVE': {
      const map = session.world.maps.find((candidate) => candidate.id === session.activeMapId);
      if (command.locationId !== null) {
        if (
          map === undefined ||
          !map.locations.some((location) => location.id === command.locationId)
        ) {
          fail('Ort nicht gefunden.');
        }
        // Wer an einen Ort geführt wird, entdeckt ihn.
        const list = new Set(session.revealed[map.id] ?? []);
        list.add(command.locationId);
        session.revealed[map.id] = [...list];
      }
      for (const id of command.characterIds) {
        const character = getCharacter(session, id);
        if (command.locationId === null) delete character.locationId;
        else character.locationId = command.locationId;
      }
      return;
    }
    case 'CHARACTER_UPDATE': {
      const character = getCharacter(session, command.characterId);
      const patch = command.patch;
      if (patch.name !== undefined) character.name = cleanText(patch.name, 60);
      if (patch.concept !== undefined) character.concept = String(patch.concept).slice(0, 80);
      if (patch.portrait !== undefined) character.portrait = String(patch.portrait).slice(0, 8);
      if (patch.color !== undefined) character.color = String(patch.color).slice(0, 20);
      if (patch.secret !== undefined) character.secret = String(patch.secret).slice(0, MAX_TEXT);
      if (patch.maxHp !== undefined) character.maxHp = Number(patch.maxHp) || 1;
      if (patch.hp !== undefined) character.hp = Number(patch.hp) || 0;
      if (patch.gold !== undefined)
        character.gold = Math.max(0, Math.round(Number(patch.gold) || 0));
      if (patch.inventorySlots !== undefined) {
        character.inventorySlots = Math.max(0, Math.round(Number(patch.inventorySlots) || 0));
      }
      if (patch.attributes !== undefined) {
        for (const [key, value] of Object.entries(patch.attributes)) {
          if (Number.isFinite(value)) character.attributes[key] = value;
        }
      }
      if (patch.conditions !== undefined) {
        character.conditions = patch.conditions
          .map((condition) => String(condition).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 12);
      }
      clampHp(character);
      return;
    }
    case 'CHARACTER_ADJUST': {
      const character = getCharacter(session, command.characterId);
      if (command.hp !== undefined) character.hp += command.hp;
      if (command.gold !== undefined) character.gold = Math.max(0, character.gold + command.gold);
      clampHp(character);
      return;
    }
    case 'CHARACTER_ADD': {
      const template = session.world.characterTemplates.find(
        (candidate) => candidate.id === command.templateId,
      );
      if (template === undefined) fail('Vorlage nicht gefunden.');
      const character = instantiateCharacter(template, session.world, context.createId);
      const sameName = Object.values(session.characters).filter(
        (other) => other.templateId === template.id,
      );
      if (sameName.length > 0) character.name = `${template.name} ${sameName.length + 1}`;
      session.characters[character.id] = character;
      return;
    }
    case 'CHARACTER_REMOVE': {
      const character = getCharacter(session, command.characterId);
      if (character.playerId !== undefined) {
        const player = session.players[character.playerId];
        if (player !== undefined) delete player.characterId;
      }
      delete session.characters[character.id];
      return;
    }
    case 'CHARACTER_RELEASE': {
      const character = getCharacter(session, command.characterId);
      if (character.playerId !== undefined) {
        const player = session.players[character.playerId];
        if (player !== undefined) delete player.characterId;
        delete character.playerId;
      }
      return;
    }
    case 'PLAYER_KICK': {
      const player = session.players[command.playerId];
      if (player === undefined) fail('Spieler nicht gefunden.');
      if (player.characterId !== undefined) {
        const character = session.characters[player.characterId];
        if (character !== undefined) delete character.playerId;
      }
      delete session.players[command.playerId];
      delete session.playerTokens[command.playerId];
      return;
    }
    case 'ITEM_GIVE': {
      const character = getCharacter(session, command.characterId);
      const item = findItem(session.world, command.itemId);
      if (item === undefined) fail('Gegenstand nicht gefunden.');
      addItem(character, item, command.quantity, context.createId, true);
      if (character.playerId !== undefined) {
        pushMessage(session, context, {
          from: 'system',
          to: character.playerId,
          text: `Du erhältst ${command.quantity}× ${item.icon} ${item.name}.`,
        });
      }
      return;
    }
    case 'ITEM_TAKE': {
      const character = getCharacter(session, command.characterId);
      removeEntry(character, command.uid, command.quantity);
      return;
    }
    case 'EVENT_START': {
      const spec = command.spec;
      const allPlayers = Object.values(session.players)
        .filter((player) => spec.kind !== 'check' || player.characterId !== undefined)
        .map((player) => player.id);
      const targets =
        command.targets === 'all'
          ? allPlayers
          : command.targets.filter((id) => session.players[id] !== undefined);
      if (spec.kind !== 'timer' && targets.length === 0) {
        fail('Keine passenden Spieler für dieses Ereignis verbunden.');
      }
      if (spec.kind === 'poll' && spec.options.filter((option) => option.trim()).length < 2) {
        fail('Eine Abstimmung braucht mindestens zwei Optionen.');
      }
      if (spec.kind === 'check' && rollDice(spec.dice, () => 0) === undefined) {
        fail('Würfelausdruck nicht erkannt.');
      }
      const durationSec = spec.durationSec;
      const event: LiveEvent = {
        id: context.createId('ev'),
        spec: structuredClone(spec),
        startedAt: context.now,
        ...(durationSec > 0 ? { endsAt: context.now + durationSec * 1000 } : {}),
        status: 'open',
        targets: spec.kind === 'timer' ? [] : targets,
        responses: {},
        revealed: false,
      };
      if (spec.kind === 'qte' && spec.mode === 'sequence') {
        const length = Math.min(12, Math.max(2, Math.round(spec.goal)));
        event.sequence = Array.from(
          { length },
          () => SEQUENCE_SYMBOLS[Math.floor(context.random() * SEQUENCE_SYMBOLS.length)] ?? '⬆️',
        );
      }
      if (spec.kind === 'qte' && spec.mode === 'reaction') {
        event.reactionDelayMs = 1500 + Math.floor(context.random() * 3000);
      }
      session.events.push(event);
      if (session.events.length > MAX_EVENTS)
        session.events.splice(0, session.events.length - MAX_EVENTS);
      return;
    }
    case 'EVENT_CLOSE': {
      const event = session.events.find((candidate) => candidate.id === command.eventId);
      if (event === undefined) fail('Ereignis nicht gefunden.');
      closeEvent(event);
      return;
    }
    case 'EVENT_REVEAL': {
      const event = session.events.find((candidate) => candidate.id === command.eventId);
      if (event === undefined) fail('Ereignis nicht gefunden.');
      event.revealed = command.revealed;
      return;
    }
    case 'EVENT_DISMISS': {
      session.events = session.events.filter((candidate) => candidate.id !== command.eventId);
      return;
    }
    case 'NPC_UPDATE': {
      const npc = session.npcs[command.npcId];
      if (npc === undefined) fail('NPC nicht gefunden.');
      const patch = command.patch;
      if (patch.name !== undefined) npc.name = cleanText(patch.name, 60);
      if (patch.visible !== undefined) npc.visible = patch.visible;
      if (patch.autoReply !== undefined) npc.autoReply = patch.autoReply;
      if (patch.attitude !== undefined) {
        npc.attitude = Math.max(-3, Math.min(3, Math.round(Number(patch.attitude) || 0)));
      }
      if (patch.mapId !== undefined) {
        if (patch.mapId === null) delete npc.mapId;
        else if (session.world.maps.some((map) => map.id === patch.mapId)) npc.mapId = patch.mapId;
        else fail('Karte nicht gefunden.');
      }
      if (patch.locationId !== undefined) {
        if (patch.locationId === null) delete npc.locationId;
        else {
          const mapId = npc.mapId ?? session.activeMapId;
          const map = session.world.maps.find((candidate) => candidate.id === mapId);
          if (
            map === undefined ||
            !map.locations.some((location) => location.id === patch.locationId)
          ) {
            fail('Ort nicht gefunden.');
          }
          npc.mapId = map.id;
          npc.locationId = patch.locationId;
        }
      }
      if (patch.memory !== undefined) {
        npc.memory = patch.memory
          .map((line) => String(line).trim().slice(0, 200))
          .filter(Boolean)
          .slice(-20);
      }
      return;
    }
    case 'NPC_ADD': {
      const def = session.world.npcs.find((candidate) => candidate.id === command.npcDefId);
      if (def === undefined) fail('NPC-Vorlage nicht gefunden.');
      const id = session.npcs[def.id] === undefined ? def.id : `${def.id}~${context.createId('n')}`;
      const npc = instantiateNpc(def, id);
      const count = Object.keys(session.npcs).filter(
        (key) => key === def.id || key.startsWith(`${def.id}~`),
      ).length;
      if (count > 0) npc.name = `${def.name} ${count + 1}`;
      session.npcs[id] = npc;
      return;
    }
    case 'NPC_SAY': {
      const npc = session.npcs[command.npcId];
      if (npc === undefined) fail('NPC nicht gefunden.');
      pushNpcMessage(session, context, npc, command.to, command.text);
      return;
    }
    case 'STAGE_START': {
      const stage = session.world.stages.find((candidate) => candidate.id === command.stageId);
      if (stage === undefined) fail('Kapitel nicht gefunden.');
      session.activeStageId = stage.id;
      if (
        stage.mapId &&
        session.world.maps.some((map) => map.id === stage.mapId) &&
        session.activeMapId !== stage.mapId
      ) {
        session.activeMapId = stage.mapId;
        for (const character of Object.values(session.characters)) delete character.locationId;
      }
      for (const questId of stage.questIds) {
        const progress = session.quests[questId];
        const quest = session.world.quests.find((candidate) => candidate.id === questId);
        if (progress && quest && progress.status === 'hidden') {
          progress.status = 'active';
          pushMessage(session, context, {
            from: 'system',
            to: 'all',
            text: `Neue Quest: ${quest.title}`,
          });
        }
      }
      const handoutId = stage.handoutId;
      session.presentation =
        handoutId !== undefined &&
        session.world.handouts.some((handout) => handout.id === handoutId)
          ? { mode: 'handout', handoutId }
          : { mode: 'stage' };
      pushMessage(session, context, {
        from: 'system',
        to: 'all',
        text: `${session.world.theme.stageLabel}: ${stage.title}`,
      });
      return;
    }
    case 'QUEST_SET_STATUS': {
      const quest = session.world.quests.find((candidate) => candidate.id === command.questId);
      if (quest === undefined) fail('Quest nicht gefunden.');
      const progress = (session.quests[quest.id] ??= emptyQuestProgress());
      if (progress.status === command.status) return;
      progress.status = command.status;
      const texts: Partial<Record<typeof command.status, string>> = {
        active: `Neue Quest: ${quest.title}`,
        completed: `Quest erfüllt: ${quest.title}`,
        failed: `Quest gescheitert: ${quest.title}`,
      };
      const text = texts[command.status];
      if (text) pushMessage(session, context, { from: 'system', to: 'all', text });
      return;
    }
    case 'QUEST_OBJECTIVE': {
      const quest = session.world.quests.find((candidate) => candidate.id === command.questId);
      const objective = quest?.objectives.find((candidate) => candidate.id === command.objectiveId);
      if (quest === undefined || objective === undefined) fail('Ziel nicht gefunden.');
      const progress = (session.quests[quest.id] ??= emptyQuestProgress());
      const toggle = (list: string[], on: boolean) =>
        on ? [...new Set([...list, objective.id])] : list.filter((id) => id !== objective.id);
      if (command.done !== undefined) progress.done = toggle(progress.done, command.done);
      if (command.revealed !== undefined)
        progress.revealed = toggle(progress.revealed, command.revealed);
      // Erledigte verborgene Ziele werden automatisch sichtbar.
      if (command.done && objective.hidden) progress.revealed = toggle(progress.revealed, true);
      return;
    }
    case 'QUEST_REWARD': {
      const quest = session.world.quests.find((candidate) => candidate.id === command.questId);
      if (quest === undefined) fail('Quest nicht gefunden.');
      const progress = (session.quests[quest.id] ??= emptyQuestProgress());
      if (progress.rewarded) fail('Belohnung wurde bereits vergeben.');
      const characters = command.characterIds.map((id) => getCharacter(session, id));
      if (characters.length === 0) fail('Niemand ausgewählt.');
      for (const character of characters) {
        for (const stack of quest.rewardItems) {
          const item = findItem(session.world, stack.itemId);
          if (item) addItem(character, item, stack.quantity, context.createId, true);
        }
        character.gold += quest.rewardGold;
        if (character.playerId !== undefined) {
          pushMessage(session, context, {
            from: 'system',
            to: character.playerId,
            text: `Belohnung für „${quest.title}“ erhalten.`,
          });
        }
      }
      progress.rewarded = true;
      return;
    }
    case 'TRACKER_SET': {
      const tracker = session.world.trackers.find(
        (candidate) => candidate.id === command.trackerId,
      );
      if (tracker === undefined) fail('Zähler nicht gefunden.');
      const value = Math.round(Number(command.value));
      if (!Number.isFinite(value)) fail('Ungültiger Wert.');
      session.trackers[tracker.id] = Math.min(tracker.max, Math.max(tracker.min, value));
      return;
    }
    case 'WORLD_UPDATE': {
      const world = normalizeWorld(command.world);
      session.world = world;
      for (const tracker of world.trackers) {
        if (session.trackers[tracker.id] === undefined)
          session.trackers[tracker.id] = tracker.start;
      }
      for (const def of world.npcs) {
        if (session.npcs[def.id] === undefined) session.npcs[def.id] = instantiateNpc(def);
      }
      for (const map of world.maps) {
        if (session.revealed[map.id] === undefined) {
          session.revealed[map.id] = map.locations
            .filter((location) => !location.hiddenAtStart)
            .map((location) => location.id);
        }
      }
      if (
        session.activeMapId !== undefined &&
        !world.maps.some((map) => map.id === session.activeMapId)
      ) {
        delete session.activeMapId;
      }
      return;
    }
    default:
      fail('Unbekanntes Kommando.');
  }
}

export { playerName };
