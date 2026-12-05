import type {
  Character,
  EventResponse,
  Presentation,
  QuestStatus,
  SessionSettings,
} from './session.js';
import type { EventSpec, EventTargets, World } from './world.js';

export type Actor =
  | { role: 'gm' }
  | { role: 'player'; playerId: string }
  /** Server-intern: Beitritt, Verbindungsstatus, Zeitablauf. */
  | { role: 'system' };

export type CharacterPatch = Partial<
  Pick<
    Character,
    | 'name'
    | 'concept'
    | 'portrait'
    | 'color'
    | 'hp'
    | 'maxHp'
    | 'gold'
    | 'attributes'
    | 'conditions'
    | 'secret'
    | 'inventorySlots'
  >
>;

/** Kommandos der Spielleitung. */
export type GmCommand =
  | { type: 'LOBBY_SET'; open: boolean }
  | { type: 'SETTINGS_SET'; settings: Partial<SessionSettings> }
  | { type: 'PRESENTATION_SET'; presentation: Presentation }
  | { type: 'MAP_SET_ACTIVE'; mapId: string }
  | { type: 'LOCATION_REVEAL'; mapId: string; locationId: string; revealed: boolean }
  | { type: 'CHARACTER_MOVE'; characterIds: string[]; locationId: string | null }
  | { type: 'CHARACTER_UPDATE'; characterId: string; patch: CharacterPatch }
  | { type: 'CHARACTER_ADJUST'; characterId: string; hp?: number; gold?: number }
  | { type: 'CHARACTER_ADD'; templateId: string }
  | { type: 'CHARACTER_REMOVE'; characterId: string }
  | { type: 'CHARACTER_RELEASE'; characterId: string }
  | { type: 'PLAYER_KICK'; playerId: string }
  | { type: 'ITEM_GIVE'; characterId: string; itemId: string; quantity: number }
  | { type: 'ITEM_TAKE'; characterId: string; uid: string; quantity: number }
  | { type: 'EVENT_START'; spec: EventSpec; targets: EventTargets }
  | { type: 'EVENT_CLOSE'; eventId: string }
  | { type: 'EVENT_REVEAL'; eventId: string; revealed: boolean }
  | { type: 'EVENT_DISMISS'; eventId: string }
  | { type: 'WORLD_UPDATE'; world: World }
  | { type: 'TRACKER_SET'; trackerId: string; value: number }
  | { type: 'STAGE_START'; stageId: string }
  | { type: 'QUEST_SET_STATUS'; questId: string; status: QuestStatus }
  | {
      type: 'QUEST_OBJECTIVE';
      questId: string;
      objectiveId: string;
      done?: boolean;
      revealed?: boolean;
    }
  | { type: 'QUEST_REWARD'; questId: string; characterIds: string[] }
  | { type: 'NPC_UPDATE'; npcId: string; patch: NpcPatch }
  | { type: 'NPC_ADD'; npcDefId: string }
  | { type: 'NPC_SAY'; npcId: string; to: string; text: string };

export interface NpcPatch {
  name?: string;
  visible?: boolean;
  autoReply?: boolean;
  attitude?: number;
  mapId?: string | null;
  locationId?: string | null;
  memory?: string[];
}

/** Kommandos der Spieler. */
export type PlayerCommand =
  | { type: 'CHARACTER_CLAIM'; characterId: string }
  | { type: 'ITEM_USE'; uid: string }
  | { type: 'ITEM_EQUIP'; uid: string; equipped: boolean }
  | { type: 'ITEM_DROP'; uid: string; quantity: number }
  | { type: 'ITEM_TRANSFER'; uid: string; quantity: number; toCharacterId: string }
  | { type: 'GOLD_TRANSFER'; amount: number; toCharacterId: string }
  | { type: 'NOTES_SET'; notes: string }
  | { type: 'EVENT_RESPOND'; eventId: string; response: PlayerEventResponse }
  | { type: 'PLAYER_MOVE'; locationId: string };

export type PlayerEventResponse =
  | { kind: 'vote'; option: number }
  | { kind: 'qte'; success: boolean; score: number }
  /** roll weglassen = Server würfelt digital; mit roll = physischer Würfel. */
  | { kind: 'check'; roll?: number };

/** Kommandos, die beide Seiten nutzen. */
export type SharedCommand =
  | { type: 'MESSAGE_SEND'; to: string; text: string }
  | { type: 'DICE_ROLL'; expression: string; label?: string; secret?: boolean };

/** Server-interne Kommandos. */
export type SystemCommand =
  | { type: 'PLAYER_JOIN'; playerId: string; token: string; name: string; characterId?: string }
  | { type: 'PLAYER_CONNECTION'; playerId: string; connected: boolean }
  | { type: 'TICK' }
  /** Hinweis nur für die Spielleitung im Protokoll. */
  | { type: 'SYSTEM_NOTE'; text: string }
  /** KI-Antwort eines NPCs (vom Server nach einem Modellaufruf). */
  | { type: 'NPC_AUTO_SAY'; npcId: string; to: string; text: string; memory?: string };

export type Command = GmCommand | PlayerCommand | SharedCommand | SystemCommand;

export type { EventResponse };
