import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type {
  AckResult,
  AnyView,
  ClientToServerEvents,
  GmMeta,
  GuestView,
  HandshakeAuth,
  PlayerView,
  ServerToClientEvents,
} from '@pnp-engine/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type CreatedApp } from '../src/app.js';

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let app: CreatedApp;
let dataDirectory: string;
let baseUrl: string;
const sockets: ClientSocket[] = [];

beforeEach(async () => {
  dataDirectory = mkdtempSync(join(tmpdir(), 'pnp-engine-test-'));
  app = await createApp({
    config: {
      host: '127.0.0.1',
      port: 0,
      dataDirectory,
      webDirectory: join(dataDirectory, 'web'),
      gameMasterPin: '4711',
    },
    saveDelayMs: 10,
    modelCaller: async (_config, prompt) =>
      JSON.stringify({
        sagt: `Echo: ${prompt.user.includes('Kinder') ? 'Kinder' : '?'}`,
        handlung: 'nickt',
        haltung: 1,
        merken: 'Frage nach Kindern',
      }),
  });
  await app.fastify.listen({ host: '127.0.0.1', port: 0 });
  const address = app.fastify.server.address();
  baseUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
});

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.disconnect();
  await app.fastify.close();
  rmSync(dataDirectory, { recursive: true, force: true });
});

function open(
  auth: HandshakeAuth,
): Promise<{ socket: ClientSocket; views: AnyView[]; metas: GmMeta[] }> {
  return new Promise((resolve, reject) => {
    const socket: ClientSocket = connect(baseUrl, {
      auth,
      transports: ['websocket'],
      forceNew: true,
    });
    sockets.push(socket);
    const views: AnyView[] = [];
    const metas: GmMeta[] = [];
    socket.on('view', (view) => views.push(view));
    socket.on('meta', (meta) => metas.push(meta));
    socket.on('connect', () => resolve({ socket, views, metas }));
    socket.on('connect_error', reject);
  });
}

function call<T>(emit: (ack: (result: AckResult<T>) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    emit((result) => (result.ok ? resolve(result.data) : reject(new Error(result.error))));
  });
}

async function until<T>(read: () => T | undefined, timeoutMs = 2000): Promise<T> {
  const start = Date.now();
  for (;;) {
    const value = read();
    if (value !== undefined) return value;
    if (Date.now() - start > timeoutMs) throw new Error('Timeout');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('Server', () => {
  it('liefert Info und legt die Demo-Welt an', async () => {
    const info = (await (await fetch(`${baseUrl}/api/info`)).json()) as {
      app: string;
      hasSession: boolean;
    };
    expect(info).toMatchObject({ app: 'pnp_engine', hasSession: false });
    expect(app.storage.listWorlds().map((world) => world.name)).toContain(
      'Das Geheimnis von Ravenhill',
    );
  });

  it('lehnt eine falsche PIN ab', async () => {
    await expect(open({ role: 'gm', pin: '0000' })).rejects.toThrow(/PIN/);
  });

  it('spielt eine komplette Runde durch: Start, Beitritt, Inventar, Abstimmung, NPC-KI, Reconnect', async () => {
    const gm = await open({ role: 'gm', pin: '4711' });
    const meta = await until(() => gm.metas[0]);
    const worldId = meta.worlds[0]!.id;
    await call((ack) => gm.socket.emit('session:start', worldId, ack));

    const guest = await open({ role: 'player' });
    const lobby = (await until(() =>
      guest.views.findLast((view) => view.role === 'guest'),
    )) as GuestView;
    const characterId = lobby.availableCharacters[0]!.id;
    const { token } = await call<{ token: string }>((ack) =>
      guest.socket.emit('join', { name: 'Anna', characterId }, ack),
    );
    const playerView = (await until(() =>
      guest.views.findLast((view) => view.role === 'player'),
    )) as PlayerView;
    expect(playerView.character?.id).toBe(characterId);

    // Spielleitung gibt ein Item, Spieler benutzt es.
    await call((ack) =>
      gm.socket.emit('command', { type: 'CHARACTER_ADJUST', characterId, hp: -3 }, ack),
    );
    await call((ack) =>
      gm.socket.emit(
        'command',
        { type: 'ITEM_GIVE', characterId, itemId: 'heiltrank', quantity: 1 },
        ack,
      ),
    );
    const withPotion = (await until(() =>
      guest.views.findLast(
        (view) =>
          view.role === 'player' &&
          view.character?.inventory.some((entry) => entry.itemId === 'heiltrank'),
      ),
    )) as PlayerView;
    const uid = withPotion.character!.inventory.find((entry) => entry.itemId === 'heiltrank')!.uid;
    await call((ack) => guest.socket.emit('command', { type: 'ITEM_USE', uid }, ack));
    expect(app.game.session!.characters[characterId]!.hp).toBe(
      app.game.session!.characters[characterId]!.maxHp,
    );

    // Spieler darf keine Spielleiter-Kommandos.
    await expect(
      call((ack) => guest.socket.emit('command', { type: 'LOBBY_SET', open: false }, ack)),
    ).rejects.toThrow();

    // Abstimmung
    await call((ack) =>
      gm.socket.emit(
        'command',
        {
          type: 'EVENT_START',
          targets: 'all',
          spec: {
            kind: 'poll',
            question: 'Wohin?',
            options: ['Wald', 'Dorf'],
            anonymous: false,
            durationSec: 0,
          },
        },
        ack,
      ),
    );
    const eventId = app.game.session!.events[0]!.id;
    await call((ack) =>
      guest.socket.emit(
        'command',
        { type: 'EVENT_RESPOND', eventId, response: { kind: 'vote', option: 0 } },
        ack,
      ),
    );
    expect(app.game.session!.events[0]!.status).toBe('closed');

    // NPC mit automatischer KI-Antwort
    await call((ack) =>
      gm.socket.emit('ai:config', { provider: 'ollama', model: 'test', baseUrl: '' }, ack),
    );
    expect(JSON.stringify(gm.metas.at(-1))).not.toContain('apiKey"');
    await call((ack) =>
      guest.socket.emit(
        'command',
        { type: 'MESSAGE_SEND', to: 'npc:npc_marga', text: 'Wo sind die Kinder?' },
        ack,
      ),
    );
    const npcAnswer = await until(() =>
      (
        guest.views.findLast((view) => view.role === 'player') as PlayerView | undefined
      )?.messages.find((message) => message.from === 'npc:npc_marga'),
    );
    expect(npcAnswer.text).toBe('Echo: Kinder');
    expect(app.game.session!.npcs.npc_marga!.attitude).toBe(1);
    const suggestion = await call<{ speech: string }>((ack) =>
      gm.socket.emit(
        'npc:suggest',
        { npcId: 'npc_anselm', situation: 'Die Gruppe fragt nach dem Friedhof.' },
        ack,
      ),
    );
    expect(suggestion.speech).toContain('Echo');

    // Reconnect mit Token
    guest.socket.disconnect();
    await until(() =>
      app.game.session!.players[Object.keys(app.game.session!.players)[0]!]!.connected
        ? undefined
        : true,
    );
    const again = await open({ role: 'player', token });
    const restored = (await until(() =>
      again.views.findLast((view) => view.role === 'player'),
    )) as PlayerView;
    expect(restored.you.name).toBe('Anna');
    expect(JSON.stringify(restored)).not.toContain(token);

    // Sitzung bleibt nach Neustart erhalten
    app.game.flushSave();
    expect(app.storage.loadSession()?.players).toBeDefined();
  });

  it('Leinwand erhält keine privaten Daten', async () => {
    const gm = await open({ role: 'gm', pin: '4711' });
    const meta = await until(() => gm.metas[0]);
    await call((ack) => gm.socket.emit('session:start', meta.worlds[0]!.id, ack));
    const screen = await open({ role: 'screen' });
    const view = await until(() =>
      screen.views.findLast((candidate) => candidate.role === 'screen'),
    );
    const json = JSON.stringify(view);
    expect(json).not.toContain('secret');
    expect(json).not.toContain('gmNotes');
    expect(json).not.toContain('playerTokens');
  });
});
