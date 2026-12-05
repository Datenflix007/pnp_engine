import type { DiceRollResult } from './dice.js';
import type { Ability, EventSpec, World } from './world.js';

/**
 * Laufende Spielrunde. Der Server hält genau eine aktive Sitzung; sie enthält
 * eine Kopie der Welt, damit Änderungen am Entwurf die Runde nicht stören.
 */

export const SESSION_SCHEMA_VERSION = 1;

export interface Player {
  id: string;
  name: string;
  characterId?: string;
  connected: boolean;
  joinedAt: number;
}

export interface InventoryEntry {
  /** Eindeutige ID dieses Eintrags (ein Stapel bzw. ein Exemplar). */
  uid: string;
  itemId: string;
  quantity: number;
  equipped: boolean;
}

export interface Character {
  id: string;
  templateId?: string;
  name: string;
  concept: string;
  description: string;
  portrait: string;
  imageUrl?: string;
  color: string;
  playerId?: string;
  /** Basiswerte; Boni durch ausgerüstete Items kommen per `effectiveAttributes` dazu. */
  attributes: Record<string, number>;
  hp: number;
  maxHp: number;
  gold: number;
  inventorySlots: number;
  inventory: InventoryEntry[];
  abilities: Ability[];
  secret: string;
  /** Persönliche Notizen des Spielers. */
  notes: string;
  conditions: string[];
  /** Ort auf der aktiven Karte. */
  locationId?: string;
}

/** Live-Zustand eines NPCs (aus einer NpcDef erzeugt). */
export interface NpcState {
  id: string;
  name: string;
  portrait: string;
  imageUrl?: string;
  color: string;
  description: string;
  mapId?: string;
  locationId?: string;
  /** Für Spieler sichtbar (auf Karte und ansprechbar). */
  visible: boolean;
  autoReply: boolean;
  /** Haltung gegenüber der Gruppe, -3 (feindlich) bis +3 (freundlich). */
  attitude: number;
  /** Kurzgedächtnis der Spielleitung bzw. KI („hat der Gruppe den Schlüssel gegeben“). */
  memory: string[];
}

export type EventResponse =
  | { kind: 'vote'; option: number; at: number }
  | { kind: 'qte'; success: boolean; score: number; at: number }
  | {
      kind: 'check';
      roll: number;
      bonus: number;
      total: number;
      /** Zielwert beim Unterwürfeln. */
      target?: number;
      success: boolean;
      manual: boolean;
      at: number;
    };

export interface LiveEvent {
  id: string;
  spec: EventSpec;
  startedAt: number;
  /** Ende in ms seit Epoch; undefined = bis die Spielleitung schließt. */
  endsAt?: number;
  status: 'open' | 'closed';
  /** Betroffene Spieler-IDs (aufgelöst beim Start). */
  targets: string[];
  responses: Record<string, EventResponse>;
  /** Ergebnisse für Spieler und Leinwand sichtbar. */
  revealed: boolean;
  /** Für QTE „Sequenz“: die zu drückenden Symbole. */
  sequence?: string[];
  /** Für QTE „Reaktion“: Verzögerung bis zum Signal. */
  reactionDelayMs?: number;
}

export interface ChatMessage {
  id: string;
  /** 'gm', 'system', 'npc:<id>' oder eine Spieler-ID. */
  from: string;
  /** 'all', 'gm', 'npc:<id>' oder eine Spieler-ID. */
  to: string;
  text: string;
  at: number;
}

export interface RollLogEntry {
  id: string;
  /** 'gm' oder Spieler-ID. */
  by: string;
  label: string;
  result: DiceRollResult;
  /** Nur Spielleitung (und der Würfelnde) sieht den Wurf. */
  secret: boolean;
  at: number;
}

export type PresentationMode =
  'lobby' | 'map' | 'handout' | 'message' | 'event' | 'party' | 'stage' | 'quests' | 'black';

export const PRESENTATION_MODE_LABELS: Record<PresentationMode, string> = {
  lobby: 'Lobby & QR-Code',
  map: 'Karte',
  handout: 'Handout',
  message: 'Großer Text',
  event: 'Aktuelles Ereignis',
  party: 'Heldengruppe',
  stage: 'Kapitel-Titel',
  quests: 'Questbuch',
  black: 'Schwarz',
};

export interface Presentation {
  mode: PresentationMode;
  handoutId?: string;
  message?: string;
}

export interface SessionSettings {
  /** Spieler dürfen ihre Figur zu verbundenen, sichtbaren Orten bewegen. */
  allowPlayerMovement: boolean;
  /** Spieler dürfen untereinander Items und Geld übergeben. */
  allowTrade: boolean;
  /** Spieler sehen die Lebenspunkte der anderen. */
  showPartyHp: boolean;
}

export type QuestStatus = 'hidden' | 'active' | 'completed' | 'failed';

export const QUEST_STATUS_LABELS: Record<QuestStatus, string> = {
  hidden: 'verborgen',
  active: 'aktiv',
  completed: 'erfüllt',
  failed: 'gescheitert',
};

export interface QuestProgress {
  status: QuestStatus;
  /** Erledigte Ziele. */
  done: string[];
  /** Aufgedeckte (ursprünglich verborgene) Ziele. */
  revealed: string[];
  /** Belohnung bereits ausgegeben. */
  rewarded: boolean;
}

export interface Session {
  schemaVersion: number;
  id: string;
  world: World;
  createdAt: number;
  lobbyOpen: boolean;
  players: Record<string, Player>;
  /** Reconnect-Nachweise je Spieler. Werden nie an Clients projiziert. */
  playerTokens: Record<string, string>;
  characters: Record<string, Character>;
  npcs: Record<string, NpcState>;
  activeMapId?: string;
  /** Aufgedeckte Orte je Karte. */
  revealed: Record<string, string[]>;
  activeStageId?: string;
  quests: Record<string, QuestProgress>;
  /** Aktuelle Werte der Zähler/Uhren. */
  trackers: Record<string, number>;
  events: LiveEvent[];
  messages: ChatMessage[];
  rolls: RollLogEntry[];
  presentation: Presentation;
  settings: SessionSettings;
}
