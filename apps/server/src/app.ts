import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { createDemoWorld, type ServerInfo } from '@pnp-engine/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import type { ModelCaller } from './ai.js';
import type { ServerConfig } from './config.js';
import { GameServer, type GameIo } from './game-server.js';
import { detectLocalIpv4 } from './network.js';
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
  const gameMasterPin = storage.gameMasterPin(config.gameMasterPin);

  const fastify = Fastify({ logger: options.logger ?? false, bodyLimit: 30 * 1024 * 1024 });
  const joinUrls = () => {
    const address = fastify.server.address();
    const port = typeof address === 'object' && address !== null ? address.port : config.port;
    const lan = detectLocalIpv4().candidates.map(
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
    game.stop();
    io.close();
  });

  return { fastify, game, storage, gameMasterPin, joinUrls };
}
