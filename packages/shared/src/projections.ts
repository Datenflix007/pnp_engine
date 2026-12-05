import { findItem, playerName } from './reducer.js';
import type {
  Character,
  ChatMessage,
  LiveEvent,
  Player,
  Presentation,
  RollLogEntry,
  Session,
  SessionSettings,
} from './session.js';
import type { AttributeDef, EventSpec, GameMap, Handout, ItemDef, WorldTheme } from './world.js';

/**
 * Projektionen: Der Server schickt nie den vollständigen Zustand an alle.
 * Jede Rolle erhält nur, was sie sehen darf.
 */

export type GmSession = Omit<Session, 'playerTokens'>;

export interface GmView {
  role: 'gm';
  session: GmSession;
}

export interface PartyMember {
  id: string;
  name: string;
  concept: string;
  portrait: string;
  imageUrl?: string;
  color: string;
  playerName?: string;
  connected: boolean;
  hp?: number;
  maxHp?: number;
  conditions: string[];
  locationId?: string;
}

export interface AvailableCharacter {
  id: string;
  name: string;
  concept: string;
  description: string;
  portrait: string;
  imageUrl?: string;
  color: string;
}

export interface PublicQuest {
  id: string;
  title: string;
  description: string;
  main: boolean;
  status: 'active' | 'completed' | 'failed';
  giver?: { name: string; portrait: string };
  objectives: { id: string; text: string; optional: boolean; done: boolean }[];
  rewardText: string;
}

export interface PublicStage {
  label: string;
  title: string;
  intro: string;
  /** 1-basierte Nummer des Kapitels. */
  number: number;
}

export interface PublicTracker {
  id: string;
  name: string;
  icon: string;
  min: number;
  max: number;
  value: number;
  clock: boolean;
  description: string;
}

export interface PublicNpc {
  id: string;
  name: string;
  portrait: string;
  imageUrl?: string;
  color: string;
  description: string;
  locationId?: string;
  /** Auf der aktiven Karte platziert. */
  onActiveMap: boolean;
}

export interface PublicLocation {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  icon: string;
  color: string;
  connections: string[];
}

export interface PublicMap {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  aspect: number;
  locations: PublicLocation[];
}

export interface EventResultEntry {
  name: string;
  text: string;
  success?: boolean;
}

export interface PublicEvent {
  id: string;
  spec: EventSpec;
  startedAt: number;
  endsAt?: number;
  status: LiveEvent['status'];
  isTarget: boolean;
  targetCount: number;
  responseCount: number;
  myResponse?: LiveEvent['responses'][string];
  revealed: boolean;
  pollCounts?: number[];
  entries?: EventResultEntry[];
  sequence?: string[];
  reactionDelayMs?: number;
}

export interface PlayerView {
  theme: WorldTheme;
  role: 'player';
  sessionId: string;
  worldName: string;
  worldDescription: string;
  currencyName: string;
  useHitPoints: boolean;
  rulesSummary: string;
  attributes: AttributeDef[];
  trackers: PublicTracker[];
  quests: PublicQuest[];
  stage?: PublicStage;
  lobbyOpen: boolean;
  settings: SessionSettings;
  you: Player;
  character?: Character;
  itemDefs: ItemDef[];
  party: PartyMember[];
  npcs: PublicNpc[];
  availableCharacters: AvailableCharacter[];
  map?: PublicMap;
  events: PublicEvent[];
  messages: ChatMessage[];
  rolls: RollLogEntry[];
  names: Record<string, string>;
}

export interface ScreenView {
  theme: WorldTheme;
  role: 'screen';
  sessionId: string;
  worldName: string;
  worldDescription: string;
  coverImageUrl?: string;
  lobbyOpen: boolean;
  useHitPoints: boolean;
  trackers: PublicTracker[];
  quests: PublicQuest[];
  stage?: PublicStage;
  presentation: Presentation;
  handout?: Handout;
  map?: PublicMap;
  party: PartyMember[];
  npcs: PublicNpc[];
  waitingPlayers: string[];
  event?: PublicEvent;
  rolls: RollLogEntry[];
  names: Record<string, string>;
}

/** Lobby-Ansicht für Geräte, die noch keinem Spieler zugeordnet sind. */
export interface GuestView {
  theme: WorldTheme;
  role: 'guest';
  sessionId: string;
  worldName: string;
  worldDescription: string;
  coverImageUrl?: string;
  lobbyOpen: boolean;
  availableCharacters: AvailableCharacter[];
}

export type ClientView = GmView | PlayerView | ScreenView | GuestView;

// ---------------------------------------------------------------------------

export function projectForGm(session: Session): GmView {
  const { playerTokens: _tokens, ...rest } = session;
  void _tokens;
  return { role: 'gm', session: rest };
}

function names(session: Session, messages: ChatMessage[] = []): Record<string, string> {
  const result: Record<string, string> = { gm: 'Spielleitung', system: 'System' };
  for (const id of Object.keys(session.players)) result[id] = playerName(session, id);
  for (const npc of Object.values(session.npcs)) {
    if (npc.visible) result[`npc:${npc.id}`] = npc.name;
  }
  for (const message of messages) {
    for (const id of [message.from, message.to]) {
      if (id.startsWith('npc:') && result[id] === undefined) result[id] = playerName(session, id);
    }
  }
  return result;
}

export function publicQuests(session: Session): PublicQuest[] {
  const result: PublicQuest[] = [];
  for (const quest of session.world.quests) {
    const progress = session.quests[quest.id];
    if (!progress || progress.status === 'hidden') continue;
    const giver = quest.giverNpcId
      ? session.world.npcs.find((npc) => npc.id === quest.giverNpcId)
      : undefined;
    result.push({
      id: quest.id,
      title: quest.title,
      description: quest.description,
      main: quest.main,
      status: progress.status,
      ...(giver ? { giver: { name: giver.name, portrait: giver.portrait } } : {}),
      objectives: quest.objectives
        .filter(
          (objective) =>
            !objective.hidden ||
            progress.revealed.includes(objective.id) ||
            progress.done.includes(objective.id),
        )
        .map((objective) => ({
          id: objective.id,
          text: objective.text,
          optional: objective.optional,
          done: progress.done.includes(objective.id),
        })),
      rewardText: quest.rewardText,
    });
  }
  // Hauptquests zuerst, aktive vor abgeschlossenen.
  const order = { active: 0, completed: 1, failed: 2 } as const;
  return result.sort(
    (a, b) => order[a.status] - order[b.status] || Number(b.main) - Number(a.main),
  );
}

export function publicStage(session: Session): PublicStage | undefined {
  const index = session.world.stages.findIndex((stage) => stage.id === session.activeStageId);
  const stage = session.world.stages[index];
  if (!stage) return undefined;
  return {
    label: session.world.theme.stageLabel,
    title: stage.title,
    intro: stage.intro,
    number: index + 1,
  };
}

export function publicTrackers(session: Session): PublicTracker[] {
  return session.world.trackers
    .filter((tracker) => tracker.public)
    .map((tracker) => ({
      id: tracker.id,
      name: tracker.name,
      icon: tracker.icon,
      min: tracker.min,
      max: tracker.max,
      value: session.trackers[tracker.id] ?? tracker.start,
      clock: tracker.clock,
      description: tracker.description,
    }));
}

export function publicNpcs(session: Session): PublicNpc[] {
  const revealed = new Set(session.revealed[session.activeMapId ?? ''] ?? []);
  return Object.values(session.npcs)
    .filter((npc) => npc.visible)
    .map((npc) => {
      const onActiveMap =
        npc.mapId === session.activeMapId &&
        npc.locationId !== undefined &&
        revealed.has(npc.locationId);
      return {
        id: npc.id,
        name: npc.name,
        portrait: npc.portrait,
        ...(npc.imageUrl === undefined ? {} : { imageUrl: npc.imageUrl }),
        color: npc.color,
        description: npc.description,
        ...(onActiveMap && npc.locationId !== undefined ? { locationId: npc.locationId } : {}),
        onActiveMap,
      };
    });
}

function availableCharacters(session: Session): AvailableCharacter[] {
  return Object.values(session.characters)
    .filter((character) => character.playerId === undefined)
    .map((character) => ({
      id: character.id,
      name: character.name,
      concept: character.concept,
      description: character.description,
      portrait: character.portrait,
      ...(character.imageUrl === undefined ? {} : { imageUrl: character.imageUrl }),
      color: character.color,
    }));
}

function party(session: Session, showHp: boolean): PartyMember[] {
  return Object.values(session.characters)
    .filter((character) => character.playerId !== undefined)
    .map((character) => {
      const player =
        character.playerId === undefined ? undefined : session.players[character.playerId];
      return {
        id: character.id,
        name: character.name,
        concept: character.concept,
        portrait: character.portrait,
        ...(character.imageUrl === undefined ? {} : { imageUrl: character.imageUrl }),
        color: character.color,
        ...(player === undefined ? {} : { playerName: player.name }),
        connected: player?.connected ?? false,
        ...(showHp && session.world.useHitPoints
          ? { hp: character.hp, maxHp: character.maxHp }
          : {}),
        conditions: [...character.conditions],
        ...(character.locationId === undefined ? {} : { locationId: character.locationId }),
      };
    });
}

export function publicMap(session: Session, map: GameMap | undefined): PublicMap | undefined {
  if (map === undefined) return undefined;
  const revealed = new Set(session.revealed[map.id] ?? []);
  return {
    id: map.id,
    name: map.name,
    description: map.description,
    ...(map.imageUrl === undefined ? {} : { imageUrl: map.imageUrl }),
    aspect: map.aspect,
    locations: map.locations
      .filter((location) => revealed.has(location.id))
      .map((location) => ({
        id: location.id,
        name: location.name,
        description: location.description,
        x: location.x,
        y: location.y,
        icon: location.icon,
        color: location.color,
        connections: location.connections.filter((id) => revealed.has(id)),
      })),
  };
}

function sanitizeSpec(spec: EventSpec): EventSpec {
  if (spec.kind === 'check' && spec.hideDifficulty) {
    return { ...spec, difficulty: 0 };
  }
  return spec;
}

export function describeResponse(
  response: LiveEvent['responses'][string],
  spec: EventSpec,
): EventResultEntry['text'] {
  switch (response.kind) {
    case 'vote':
      return spec.kind === 'poll' ? (spec.options[response.option] ?? '?') : '?';
    case 'qte':
      return `${response.success ? 'Geschafft' : 'Verfehlt'} (${response.score})`;
    case 'check':
      if (response.target !== undefined) {
        return `Wurf ${response.roll} gegen ${response.target}${response.manual ? ' 🎲' : ''}`;
      }
      return `${response.roll}${response.bonus ? ` ${response.bonus > 0 ? '+' : '−'} ${Math.abs(response.bonus)}` : ''} = ${response.total}${response.manual ? ' 🎲' : ''}`;
  }
}

export function publicEvent(
  session: Session,
  event: LiveEvent,
  viewerId: string | undefined,
): PublicEvent {
  const responses = Object.entries(event.responses);
  const myResponse = viewerId === undefined ? undefined : event.responses[viewerId];
  const base: PublicEvent = {
    id: event.id,
    spec: sanitizeSpec(event.spec),
    startedAt: event.startedAt,
    ...(event.endsAt === undefined ? {} : { endsAt: event.endsAt }),
    status: event.status,
    isTarget: viewerId !== undefined && event.targets.includes(viewerId),
    targetCount: event.targets.length,
    responseCount: responses.length,
    ...(myResponse === undefined ? {} : { myResponse }),
    revealed: event.revealed,
    ...(event.sequence === undefined ? {} : { sequence: event.sequence }),
    ...(event.reactionDelayMs === undefined ? {} : { reactionDelayMs: event.reactionDelayMs }),
  };
  if (!event.revealed) return base;
  if (event.spec.kind === 'poll') {
    const counts = event.spec.options.map(() => 0);
    for (const [, response] of responses) {
      if (response.kind === 'vote' && counts[response.option] !== undefined) {
        counts[response.option] = (counts[response.option] ?? 0) + 1;
      }
    }
    base.pollCounts = counts;
    if (event.spec.anonymous) return base;
  }
  if (event.spec.kind === 'check' && event.spec.hideDifficulty) {
    base.spec = event.spec;
  }
  base.entries = responses.map(([playerId, response]) => ({
    name: playerName(session, playerId),
    text: describeResponse(response, event.spec),
    ...(response.kind === 'vote' ? {} : { success: response.success }),
  }));
  return base;
}

export function projectForPlayer(session: Session, playerId: string): PlayerView | undefined {
  const player = session.players[playerId];
  if (player === undefined) return undefined;
  const character =
    player.characterId === undefined ? undefined : session.characters[player.characterId];
  const itemIds = new Set(character?.inventory.map((entry) => entry.itemId) ?? []);
  const itemDefs = [...itemIds]
    .map((id) => findItem(session.world, id))
    .filter((item): item is ItemDef => item !== undefined)
    .map((item) => ({ ...item, gmNotes: '' }));
  const map = session.world.maps.find((candidate) => candidate.id === session.activeMapId);
  const messages = session.messages
    .filter(
      (message) => message.to === 'all' || message.to === playerId || message.from === playerId,
    )
    .slice(-150);

  return {
    role: 'player',
    theme: session.world.theme,
    sessionId: session.id,
    worldName: session.world.name,
    worldDescription: session.world.description,
    currencyName: session.world.currencyName,
    useHitPoints: session.world.useHitPoints,
    rulesSummary: session.world.rulesSummary,
    attributes: session.world.attributes,
    trackers: publicTrackers(session),
    quests: publicQuests(session),
    ...(publicStage(session) ? { stage: publicStage(session) as PublicStage } : {}),
    lobbyOpen: session.lobbyOpen,
    settings: session.settings,
    you: { ...player },
    ...(character === undefined ? {} : { character }),
    itemDefs,
    party: party(session, session.settings.showPartyHp),
    npcs: publicNpcs(session),
    availableCharacters: availableCharacters(session),
    ...(map === undefined ? {} : { map: publicMap(session, map) as PublicMap }),
    events: session.events
      .filter(
        (event) =>
          event.targets.includes(playerId) || event.spec.kind === 'timer' || event.revealed,
      )
      .slice(-8)
      .map((event) => publicEvent(session, event, playerId)),
    messages,
    rolls: session.rolls.filter((roll) => !roll.secret || roll.by === playerId).slice(-40),
    names: names(session, messages),
  };
}

export function projectForScreen(session: Session): ScreenView {
  const map = session.world.maps.find((candidate) => candidate.id === session.activeMapId);
  const handout =
    session.presentation.handoutId === undefined
      ? undefined
      : session.world.handouts.find((candidate) => candidate.id === session.presentation.handoutId);
  const latest = [...session.events]
    .reverse()
    .find((event) => event.status === 'open' || event.revealed);
  const waitingPlayers = Object.values(session.players)
    .filter((player) => player.characterId === undefined)
    .map((player) => player.name);
  return {
    role: 'screen',
    theme: session.world.theme,
    sessionId: session.id,
    worldName: session.world.name,
    worldDescription: session.world.description,
    ...(session.world.coverImageUrl ? { coverImageUrl: session.world.coverImageUrl } : {}),
    lobbyOpen: session.lobbyOpen,
    useHitPoints: session.world.useHitPoints,
    trackers: publicTrackers(session),
    quests: publicQuests(session),
    ...(publicStage(session) ? { stage: publicStage(session) as PublicStage } : {}),
    presentation: session.presentation,
    ...(handout === undefined ? {} : { handout }),
    ...(map === undefined ? {} : { map: publicMap(session, map) as PublicMap }),
    party: party(session, session.settings.showPartyHp),
    npcs: publicNpcs(session),
    waitingPlayers,
    ...(latest === undefined ? {} : { event: publicEvent(session, latest, undefined) }),
    rolls: session.rolls.filter((roll) => !roll.secret).slice(-8),
    names: names(session),
  };
}

export function projectForGuest(session: Session): GuestView {
  return {
    role: 'guest',
    theme: session.world.theme,
    sessionId: session.id,
    worldName: session.world.name,
    worldDescription: session.world.description,
    ...(session.world.coverImageUrl ? { coverImageUrl: session.world.coverImageUrl } : {}),
    lobbyOpen: session.lobbyOpen,
    availableCharacters: availableCharacters(session),
  };
}
