import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { createDemoWorld, type ServerInfo } from '@pnp-engine/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import type { ModelCaller } from './ai.js';
import type { ServerConfig } from './config.js';
import { GameServer, type GameIo } from './game-server.js';
import { detectLocalIpv4, detectPrimaryIpv4 } from './network.js';
import { Storage } from './storage.js';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Ergänzt mitgelieferte Welten, die im Datenordner noch fehlen (überschreibt nichts). */
function seedBundledWorlds(storage: Storage, directory: string | undefined): void {
  if (!directory || !existsSync(directory)) return;
  const known = new Set(storage.listWorlds().map((world) => world.id));
  for (const file of readdirSync(directory)) {
    if (!file.endsWith('.json')) continue;
    try {
      const raw = JSON.parse(readFileSync(join(directory, file), 'utf8')) as { id?: unknown };
      if (typeof raw.id === 'string' && known.has(raw.id)) continue;
      storage.saveWorld(raw);
    } catch (error) {
      console.warn(`Mitgelieferte Welt ${file} konnte nicht geladen werden:`, error);
    }
  }
}

export interface CreatedApp {
  fastify: FastifyInstance;
  game: GameServer;
  storage: Storage;
  gameMasterPin: string;
  joinUrls: () => string[];
}

export interface CreateAppOptions {
  config: ServerConfig;
  modelCaller?: ModelCaller;
  saveDelayMs?: number;
  logger?: boolean;
}

export async function createApp(options: CreateAppOptions): Promise<CreatedApp> {
  const { config } = options;
  const storage = new Storage(config.dataDirectory);
  if (storage.listWorlds().length === 0) storage.saveWorld(createDemoWorld());
  seedBundledWorlds(storage, config.bundledWorldsDirectory);
  const gameMasterPin = storage.gameMasterPin(config.gameMasterPin);

  const fastify = Fastify({ logger: options.logger ?? false, bodyLimit: 30 * 1024 * 1024 });
  // Die Adresse der Standardroute wird beim Start und danach regelmäßig bestimmt.
  let primaryAddress = await detectPrimaryIpv4();
  const refresh = setInterval(() => {
    void detectPrimaryIpv4().then((address) => {
      primaryAddress = address;
    });
  }, 30_000);
  refresh.unref();
  const joinUrls = () => {
    const address = fastify.server.address();
    const port = typeof address === 'object' && address !== null ? address.port : config.port;
    const lan = detectLocalIpv4(undefined, primaryAddress).candidates.map(
      (candidate) => `http://${candidate.address}:${port}`,
    );
    return lan.length > 0 ? lan : [`http://localhost:${port}`];
  };

  const game = new GameServer({
    storage,
    gameMasterPin,
    joinUrls,
    ...(options.modelCaller ? { modelCaller: options.modelCaller } : {}),
    ...(options.saveDelayMs === undefined ? {} : { saveDelayMs: options.saveDelayMs }),
  });

  const io: GameIo = new Server(fastify.server, {
    // Karten- und Porträtbilder können als Data-URL mitgeschickt werden.
    maxHttpBufferSize: 30 * 1024 * 1024,
    // Erlaubt die Entwicklung mit Vite (anderer Port) und lokale Werkzeuge.
    cors: { origin: true },
  });
  game.attach(io);

  fastify.get('/health', async () => ({ status: 'ok' }));
  fastify.get('/api/info', async (): Promise<ServerInfo> => ({
    app: 'pnp_engine',
    hasSession: game.session !== undefined,
    ...(game.session ? { worldName: game.session.world.name } : {}),
    joinUrls: joinUrls(),
  }));

  fastify.get<{ Params: { id: string } }>('/api/assets/:id', async (request, reply) => {
    const asset = game.assets.get(request.params.id);
    if (!asset) return reply.code(404).send({ error: 'Nicht gefunden.' });
    return reply
      .type(asset.mime)
      .header('cache-control', 'public, max-age=31536000, immutable')
      .send(asset.data);
  });

  const webRoot = resolve(config.webDirectory);
  fastify.get('/*', async (request, reply) => {
    const indexPath = join(webRoot, 'index.html');
    if (!existsSync(indexPath)) {
      return reply
        .type('text/html; charset=utf-8')
        .send(
          '<h1>pnp_engine</h1><p>Die Web-App ist noch nicht gebaut. Bitte <code>pnpm run build</code> ausführen und den Server neu starten.</p>',
        );
    }
    const urlPath = decodeURIComponent((request.raw.url ?? '/').split('?')[0] ?? '/');
    const candidate = normalize(join(webRoot, urlPath));
    if (
      candidate.startsWith(webRoot + sep) &&
      existsSync(candidate) &&
      statSync(candidate).isFile()
    ) {
      const type = MIME[extname(candidate).toLowerCase()] ?? 'application/octet-stream';
      const cache = candidate.includes(`${sep}assets${sep}`)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache';
      return reply.type(type).header('cache-control', cache).send(readFileSync(candidate));
    }
    return reply
      .type(MIME['.html'] ?? 'text/html')
      .header('cache-control', 'no-cache')
      .send(readFileSync(indexPath));
  });

  fastify.addHook('onClose', async () => {
    clearInterval(refresh);
    game.stop();
    io.close();
  });

  return { fastify, game, storage, gameMasterPin, joinUrls };
}
