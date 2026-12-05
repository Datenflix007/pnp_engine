import { createDemoWorld, normalizeWorld, type World, type WorldSummary } from '@pnp-engine/shared';
import { request, type GameSocket } from './socket';

/** Speicherort für Welten: Server (im WLAN) oder Browser (offline / GitHub Pages). */
export interface WorldRepository {
  readonly kind: 'server' | 'browser';
  list(): Promise<WorldSummary[]>;
  get(id: string): Promise<World>;
  save(world: World): Promise<World>;
  remove(id: string): Promise<void>;
}

export function summarize(world: World): WorldSummary {
  return {
    id: world.id,
    name: world.name,
    description: world.description,
    updatedAt: world.updatedAt,
    counts: {
      items: world.items.length,
      templates: world.characterTemplates.length,
      maps: world.maps.length,
      npcs: world.npcs.length,
    },
  };
}

const PREFIX = 'pnp-engine:world:';

export class BrowserWorldRepository implements WorldRepository {
  readonly kind = 'browser' as const;

  constructor() {
    if (this.keys().length === 0) {
      const demo = createDemoWorld();
      localStorage.setItem(PREFIX + demo.id, JSON.stringify(demo));
    }
  }

  private keys(): string[] {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    return keys;
  }

  async list(): Promise<WorldSummary[]> {
    return this.keys()
      .map((key) => {
        try {
          return summarize(normalizeWorld(JSON.parse(localStorage.getItem(key) ?? 'null')));
        } catch {
          return undefined;
        }
      })
      .filter((summary): summary is WorldSummary => summary !== undefined)
      .toSorted((left, right) => right.updatedAt - left.updatedAt);
  }

  async get(id: string): Promise<World> {
    const raw = localStorage.getItem(PREFIX + id);
    if (raw === null) throw new Error('Welt nicht gefunden.');
    return normalizeWorld(JSON.parse(raw));
  }

  async save(world: World): Promise<World> {
    const saved = { ...normalizeWorld(world), updatedAt: Date.now() };
    try {
      localStorage.setItem(PREFIX + saved.id, JSON.stringify(saved));
    } catch {
      throw new Error(
        'Browserspeicher voll – große Bilder besser als URL einbinden oder die Welt exportieren.',
      );
    }
    return saved;
  }

  async remove(id: string): Promise<void> {
    localStorage.removeItem(PREFIX + id);
  }
}

export class ServerWorldRepository implements WorldRepository {
  readonly kind = 'server' as const;

  constructor(
    private readonly socket: () => GameSocket | undefined,
    private readonly summaries: () => WorldSummary[],
  ) {}

  async list(): Promise<WorldSummary[]> {
    return this.summaries();
  }

  get(id: string): Promise<World> {
    return request<World>(this.socket(), (socket, ack) => socket.emit('world:get', id, ack));
  }

  save(world: World): Promise<World> {
    return request<World>(
      this.socket(),
      (socket, ack) => socket.emit('world:save', world, ack),
      60_000,
    );
  }

  remove(id: string): Promise<void> {
    return request<undefined>(this.socket(), (socket, ack) => socket.emit('world:delete', id, ack));
  }
}
