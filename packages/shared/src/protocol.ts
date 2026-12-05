import type { Command } from './commands.js';
import type { AiProvider, AiStatus, NpcAiReply, NpcAiRequest } from './npc-ai.js';
import type { ClientView } from './projections.js';
import type { World } from './world.js';

/** Socket.IO-Vertrag zwischen Server und Web-App. */

export type HandshakeAuth =
  { role: 'gm'; pin: string } | { role: 'player'; token?: string } | { role: 'screen' };

/** Für alle außer der Spielleitung, solange keine Runde läuft. */
export interface IdleView {
  role: 'idle';
}

export type AnyView = ClientView | IdleView | { role: 'gm'; session: null };

export interface WorldSummary {
  id: string;
  name: string;
  description: string;
  updatedAt: number;
  counts: { items: number; templates: number; maps: number; npcs: number };
}

export interface GmMeta {
  worlds: WorldSummary[];
  ai: AiStatus;
  /** Adressen, unter denen Spieler im WLAN beitreten können. */
  joinUrls: string[];
}

export type Ack<T = undefined> = (
  result: { ok: true; data: T } | { ok: false; error: string },
) => void;
export type AckResult<T = undefined> = Parameters<Ack<T>>[0];

export interface AiConfigInput {
  provider: AiProvider;
  model: string;
  baseUrl: string;
  /** undefined = gespeicherten Schlüssel behalten, '' = löschen. */
  apiKey?: string;
}

export interface ServerToClientEvents {
  view: (view: AnyView) => void;
  meta: (meta: GmMeta) => void;
}

export interface ClientToServerEvents {
  command: (command: Command, ack: Ack) => void;
  join: (input: { name: string; characterId?: string }, ack: Ack<{ token: string }>) => void;
  'world:get': (id: string, ack: Ack<World>) => void;
  'world:save': (world: World, ack: Ack<World>) => void;
  'world:delete': (id: string, ack: Ack) => void;
  'session:start': (worldId: string, ack: Ack) => void;
  'session:end': (ack: Ack) => void;
  'session:export': (ack: Ack<unknown>) => void;
  'ai:config': (config: AiConfigInput, ack: Ack) => void;
  'ai:test': (ack: Ack<string>) => void;
  'npc:suggest': (request: NpcAiRequest, ack: Ack<NpcAiReply>) => void;
}

export interface ServerInfo {
  app: 'pnp_engine';
  hasSession: boolean;
  worldName?: string;
  joinUrls: string[];
}
