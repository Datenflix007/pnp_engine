import { randomBytes } from 'node:crypto';
import {
  applyCommand,
  buildNpcPrompt,
  createId,
  createSession,
  parseNpcReply,
  projectForGm,
  projectForGuest,
  projectForPlayer,
  projectForScreen,
  type AckResult,
  type Actor,
  type AnyView,
  type ClientToServerEvents,
  type Command,
  type GmMeta,
  type HandshakeAuth,
  type NpcAiReply,
  type NpcAiRequest,
  type ServerToClientEvents,
  type Session,
} from '@pnp-engine/shared';
import type { Server, Socket } from 'socket.io';
import { aiStatus, callModel, type ModelCaller } from './ai.js';
import { AssetStore } from './assets.js';
import type { AiConfig, Storage } from './storage.js';

type ClientRole = 'gm' | 'player' | 'guest' | 'screen';

interface SocketData {
  role: ClientRole;
  playerId?: string;
}

type GameSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;
export type GameIo = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export interface GameServerOptions {
  storage: Storage;
  gameMasterPin: string;
  joinUrls: () => string[];
  modelCaller?: ModelCaller;
  /** Speicher-Verzögerung in ms (gebündeltes Schreiben). */
  saveDelayMs?: number;
}

function ok<T>(data: T): AckResult<T> {
  return { ok: true, data };
}
function err(error: unknown): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : String(error) };
}

/**
 * Hält die eine aktive Sitzung, wendet Kommandos über den reinen Reducer an,
 * speichert gebündelt und verteilt danach rollenabhängige Projektionen.
 */
export class GameServer {
  session: Session | undefined;
  private io: GameIo | undefined;
  private saveTimer: NodeJS.Timeout | undefined;
  private tickTimer: NodeJS.Timeout | undefined;
  private aiConfig: AiConfig;
  private readonly modelCaller: ModelCaller;
  readonly assets = new AssetStore();

  constructor(private readonly options: GameServerOptions) {
    this.session = options.storage.loadSession();
    this.aiConfig = options.storage.loadAiConfig();
    this.modelCaller = options.modelCaller ?? callModel;
  }

  attach(io: GameIo): void {
    this.io = io;
    io.use((socket, next) => {
      const auth = (socket.handshake.auth ?? {}) as Partial<HandshakeAuth>;
      if (auth.role === 'gm') {
        if (typeof auth.pin !== 'string' || auth.pin !== this.options.gameMasterPin) {
          next(new Error('Falsche Spielleiter-PIN.'));
          return;
        }
        socket.data.role = 'gm';
      } else if (auth.role === 'screen') {
        socket.data.role = 'screen';
      } else {
        const token = auth.role === 'player' && typeof auth.token === 'string' ? auth.token : '';
        const playerId = token ? this.playerIdForToken(token) : undefined;
        if (playerId === undefined) {
          socket.data.role = 'guest';
        } else {
          socket.data.role = 'player';
          socket.data.playerId = playerId;
        }
      }
      next();
    });
    io.on('connection', (socket) => this.onConnection(socket));
    this.tickTimer = setInterval(() => this.tick(), 500);
  }

  stop(): void {
    if (this.tickTimer) clearInterval(this.tickTimer);
    this.flushSave();
  }

  // -------------------------------------------------------------------------

  private onConnection(socket: GameSocket): void {
    if (socket.data.role === 'player' && socket.data.playerId) {
      this.dispatch(
        { role: 'system' },
        { type: 'PLAYER_CONNECTION', playerId: socket.data.playerId, connected: true },
      );
    }
    this.sendView(socket);
    if (socket.data.role === 'gm') socket.emit('meta', this.meta());

    socket.on('disconnect', () => {
      const playerId = socket.data.playerId;
      if (socket.data.role !== 'player' || !playerId || !this.io) return;
      const stillConnected = [...this.io.sockets.sockets.values()].some(
        (other) => other.id !== socket.id && other.data.playerId === playerId,
      );
      if (!stillConnected) {
        this.dispatch(
          { role: 'system' },
          { type: 'PLAYER_CONNECTION', playerId, connected: false },
        );
      }
    });

    socket.on('command', (command, ack) => {
      const reply = typeof ack === 'function' ? ack : () => undefined;
      const actor = this.actorFor(socket);
      if (actor === undefined) {
        reply(err('Nicht angemeldet.'));
        return;
      }
      if (command === null || typeof command !== 'object' || typeof command.type !== 'string') {
        reply(err('Ungültiges Kommando.'));
        return;
      }
      if (
        ['PLAYER_JOIN', 'PLAYER_CONNECTION', 'TICK', 'NPC_AUTO_SAY', 'SYSTEM_NOTE'].includes(
          command.type,
        )
      ) {
        reply(err('Keine Berechtigung.'));
        return;
      }
      const result = this.dispatch(actor, command);
      reply(result.ok ? ok(undefined) : result);
      if (
        result.ok &&
        actor.role === 'player' &&
        command.type === 'MESSAGE_SEND' &&
        command.to.startsWith('npc:')
      ) {
        void this.autoReply(command.to.slice(4), actor.playerId, command.text);
      }
    });

    socket.on('join', (input, ack) => {
      if (typeof ack !== 'function') return;
      if (!this.session) return ack(err('Es läuft gerade keine Runde.'));
      if (socket.data.role !== 'guest') return ack(err('Bereits angemeldet.'));
      const playerId = createId('player');
      const token = randomBytes(24).toString('base64url');
      const result = this.dispatch(
        { role: 'system' },
        {
          type: 'PLAYER_JOIN',
          playerId,
          token,
          name: String(input?.name ?? ''),
          ...(typeof input?.characterId === 'string' ? { characterId: input.characterId } : {}),
        },
      );
      if (!result.ok) return ack(result);
      socket.data.role = 'player';
      socket.data.playerId = playerId;
      ack(ok({ token }));
      this.broadcast();
    });

    if (socket.data.role !== 'gm') return;

    // ----- Nur Spielleitung ---------------------------------------------------
    socket.on('world:get', (id, ack) => {
      try {
        const world = this.options.storage.getWorld(String(id));
        ack(world ? ok(world) : err('Welt nicht gefunden.'));
      } catch (error) {
        ack(err(error));
      }
    });
    socket.on('world:save', (world, ack) => {
      try {
        const saved = this.options.storage.saveWorld(world);
        ack(ok(saved));
        this.broadcastMeta();
      } catch (error) {
        ack(err(error));
      }
    });
    socket.on('world:delete', (id, ack) => {
      try {
        this.options.storage.deleteWorld(String(id));
        ack(ok(undefined));
        this.broadcastMeta();
      } catch (error) {
        ack(err(error));
      }
    });
    socket.on('session:start', (worldId, ack) => {
      try {
        const world = this.options.storage.getWorld(String(worldId));
        if (!world) return ack(err('Welt nicht gefunden.'));
        if (this.session) this.options.storage.clearSession(this.session);
        this.session = createSession(world, { now: Date.now(), createId });
        this.resetSockets();
        this.saveNow();
        ack(ok(undefined));
        this.broadcast();
        this.broadcastMeta();
      } catch (error) {
        ack(err(error));
      }
    });
    socket.on('session:end', (ack) => {
      if (this.session) this.options.storage.clearSession(this.session);
      this.session = undefined;
      this.resetSockets();
      ack(ok(undefined));
      this.broadcast();
      this.broadcastMeta();
    });
    socket.on('session:export', (ack) => {
      if (!this.session) return ack(err('Keine Runde aktiv.'));
      ack(ok(projectForGm(this.session).session));
    });
    socket.on('ai:config', (config, ack) => {
      const provider = ['off', 'ollama', 'openai', 'anthropic'].includes(config?.provider)
        ? config.provider
        : 'off';
      this.aiConfig = {
        provider,
        model: String(config?.model ?? '').trim(),
        baseUrl: String(config?.baseUrl ?? '').trim(),
        apiKey: config?.apiKey === undefined ? this.aiConfig.apiKey : String(config.apiKey).trim(),
      };
      this.options.storage.saveAiConfig(this.aiConfig);
      ack(ok(undefined));
      this.broadcastMeta();
    });
    socket.on('ai:test', async (ack) => {
      try {
        const answer = await this.modelCaller(this.aiConfig, {
          system: 'Antworte mit einem einzigen kurzen deutschen Satz.',
          user: 'Begrüße die Spielleitung einer Pen-&-Paper-Runde.',
        });
        ack(ok(answer.trim().slice(0, 300)));
      } catch (error) {
        ack(err(error));
      }
    });
    socket.on('npc:suggest', async (request, ack) => {
      try {
        ack(ok(await this.suggest(request)));
      } catch (error) {
        ack(err(error));
      }
    });
  }

  private actorFor(socket: GameSocket): Actor | undefined {
    if (socket.data.role === 'gm') return { role: 'gm' };
    if (socket.data.role === 'player' && socket.data.playerId) {
      return { role: 'player', playerId: socket.data.playerId };
    }
    return undefined;
  }

  private playerIdForToken(token: string): string | undefined {
    if (!this.session) return undefined;
    return Object.entries(this.session.playerTokens).find(([, value]) => value === token)?.[0];
  }

  dispatch(actor: Actor, command: Command): { ok: true } | { ok: false; error: string } {
    if (!this.session) return { ok: false, error: 'Es läuft gerade keine Runde.' };
    const result = applyCommand(this.session, actor, command, {
      now: Date.now(),
      random: Math.random,
      createId,
    });
    if (!result.ok) return result;
    if (
      command.type === 'TICK' &&
      result.session.events.every(
        (event, index) => event.status === this.session?.events[index]?.status,
      )
    ) {
      return { ok: true }; // nichts geändert
    }
    this.session = result.session;
    this.scheduleSave();
    this.broadcast();
    return { ok: true };
  }

  private tick(): void {
    if (!this.session) return;
    const now = Date.now();
    if (
      this.session.events.some(
        (event) => event.status === 'open' && event.endsAt !== undefined && now >= event.endsAt,
      )
    ) {
      this.dispatch({ role: 'system' }, { type: 'TICK' });
    }
  }

  // ----- KI-NPCs -------------------------------------------------------------

  async suggest(request: NpcAiRequest): Promise<NpcAiReply> {
    if (!this.session) throw new Error('Keine Runde aktiv.');
    const prompt = buildNpcPrompt(this.session, request);
    if (!prompt) throw new Error('NPC nicht gefunden.');
    if (this.aiConfig.provider === 'off') {
      throw new Error('Keine KI eingerichtet – siehe Spielleitung › Einstellungen.');
    }
    return parseNpcReply(await this.modelCaller(this.aiConfig, prompt));
  }

  private async autoReply(npcId: string, playerId: string, text: string): Promise<void> {
    const npc = this.session?.npcs[npcId];
    if (!npc?.autoReply || this.aiConfig.provider === 'off') return;
    try {
      const reply = await this.suggest({ npcId, incoming: { from: playerId, text } });
      if (reply.speech) {
        this.dispatch(
          { role: 'system' },
          {
            type: 'NPC_AUTO_SAY',
            npcId,
            to: playerId,
            text: reply.speech,
            ...(reply.memory ? { memory: reply.memory } : {}),
          },
        );
      }
      if (reply.attitudeChange !== 0 && this.session?.npcs[npcId]) {
        this.dispatch(
          { role: 'gm' },
          {
            type: 'NPC_UPDATE',
            npcId,
            patch: { attitude: (this.session.npcs[npcId]?.attitude ?? 0) + reply.attitudeChange },
          },
        );
      }
      if (reply.action) {
        this.dispatch(
          { role: 'system' },
          { type: 'SYSTEM_NOTE', text: `🤖 ${npc.name}: ${reply.action}` },
        );
      }
    } catch (error) {
      console.warn(
        `KI-Antwort für ${npcId} fehlgeschlagen:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  // ----- Verteilung ----------------------------------------------------------

  private viewFor(socket: GameSocket): AnyView {
    const session = this.session;
    if (socket.data.role === 'gm')
      return session ? projectForGm(session) : { role: 'gm', session: null };
    if (!session) return { role: 'idle' };
    if (socket.data.role === 'screen') return projectForScreen(session);
    if (socket.data.role === 'player' && socket.data.playerId) {
      const view = projectForPlayer(session, socket.data.playerId);
      if (view) return view;
      // Spieler wurde entfernt → zurück in die Lobby.
      socket.data.role = 'guest';
      delete socket.data.playerId;
    }
    return projectForGuest(session);
  }

  private sendView(socket: GameSocket): void {
    socket.emit('view', this.assets.externalize(this.viewFor(socket)));
  }

  broadcast(): void {
    if (!this.io) return;
    for (const socket of this.io.sockets.sockets.values()) this.sendView(socket);
  }

  meta(): GmMeta {
    return {
      worlds: this.options.storage.listWorlds(),
      ai: aiStatus(this.aiConfig),
      joinUrls: this.options.joinUrls(),
    };
  }

  private broadcastMeta(): void {
    if (!this.io) return;
    const meta = this.meta();
    for (const socket of this.io.sockets.sockets.values()) {
      if (socket.data.role === 'gm') socket.emit('meta', meta);
    }
  }

  /** Nach Start/Ende einer Runde sind alle Spieler-Anmeldungen ungültig. */
  private resetSockets(): void {
    if (!this.io) return;
    for (const socket of this.io.sockets.sockets.values()) {
      if (socket.data.role === 'player') {
        socket.data.role = 'guest';
        delete socket.data.playerId;
      }
    }
  }

  // ----- Speichern -----------------------------------------------------------

  private scheduleSave(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => this.saveNow(), this.options.saveDelayMs ?? 1000);
  }

  private saveNow(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    if (this.session) this.options.storage.saveSession(this.session);
  }

  flushSave(): void {
    if (this.saveTimer) this.saveNow();
  }
}
