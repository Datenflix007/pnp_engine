import { randomInt } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import {
  normalizeWorld,
  type AiProvider,
  type Session,
  type World,
  type WorldSummary,
} from '@pnp-engine/shared';

export interface AiConfig {
  provider: AiProvider;
  model: string;
  baseUrl: string;
  apiKey: string;
}

export const DEFAULT_AI_CONFIG: AiConfig = { provider: 'off', model: '', baseUrl: '', apiKey: '' };

/**
 * Einfache, robuste Ablage als JSON-Dateien im Datenordner. Keine nativen
 * Abhängigkeiten – läuft auf Windows, macOS und Linux ohne Build-Tools.
 */
export class Storage {
  private readonly worldsDirectory: string;

  constructor(readonly dataDirectory: string) {
    this.worldsDirectory = join(dataDirectory, 'worlds');
    mkdirSync(this.worldsDirectory, { recursive: true });
  }

  listWorlds(): WorldSummary[] {
    const summaries: WorldSummary[] = [];
    for (const file of readdirSync(this.worldsDirectory)) {
      if (!file.endsWith('.json')) continue;
      try {
        const world = this.readWorldFile(join(this.worldsDirectory, file));
        summaries.push({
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
        });
      } catch {
        // Defekte Dateien werden übersprungen.
      }
    }
    return summaries.toSorted((left, right) => right.updatedAt - left.updatedAt);
  }

  getWorld(id: string): World | undefined {
    const path = this.worldPath(id);
    return existsSync(path) ? this.readWorldFile(path) : undefined;
  }

  saveWorld(input: unknown): World {
    const world = normalizeWorld(input);
    world.updatedAt = Date.now();
    writeJsonAtomic(this.worldPath(world.id), world);
    return world;
  }

  deleteWorld(id: string): void {
    rmSync(this.worldPath(id), { force: true });
  }

  loadSession(): Session | undefined {
    const path = join(this.dataDirectory, 'session.json');
    if (!existsSync(path)) return undefined;
    try {
      const session = JSON.parse(readFileSync(path, 'utf8')) as Session;
      session.world = normalizeWorld(session.world);
      session.npcs ??= {};
      session.trackers ??= {};
      session.quests ??= {};
      for (const player of Object.values(session.players)) player.connected = false;
      return session;
    } catch (error) {
      console.warn('Gespeicherte Sitzung konnte nicht geladen werden:', error);
      return undefined;
    }
  }

  saveSession(session: Session): void {
    writeJsonAtomic(join(this.dataDirectory, 'session.json'), session);
  }

  clearSession(session?: Session): void {
    const path = join(this.dataDirectory, 'session.json');
    if (session !== undefined) {
      // Abgeschlossene Runden werden archiviert, nicht gelöscht.
      const archive = join(this.dataDirectory, 'archive');
      mkdirSync(archive, { recursive: true });
      writeJsonAtomic(
        join(
          archive,
          `${new Date().toISOString().replaceAll(':', '-')}-${safeId(session.id)}.json`,
        ),
        session,
      );
    }
    rmSync(path, { force: true });
  }

  loadAiConfig(): AiConfig {
    const path = join(this.dataDirectory, 'ai.json');
    if (!existsSync(path)) return { ...DEFAULT_AI_CONFIG };
    try {
      return {
        ...DEFAULT_AI_CONFIG,
        ...(JSON.parse(readFileSync(path, 'utf8')) as Partial<AiConfig>),
      };
    } catch {
      return { ...DEFAULT_AI_CONFIG };
    }
  }

  saveAiConfig(config: AiConfig): void {
    writeJsonAtomic(join(this.dataDirectory, 'ai.json'), config);
  }

  /** PIN aus der Umgebung oder eine einmal erzeugte, gespeicherte vierstellige PIN. */
  gameMasterPin(fixed?: string): string {
    if (fixed) return fixed;
    const path = join(this.dataDirectory, 'gm-pin.txt');
    if (existsSync(path)) {
      const stored = readFileSync(path, 'utf8').trim();
      if (stored) return stored;
    }
    const pin = String(randomInt(1000, 10_000));
    writeFileSync(path, `${pin}\n`, 'utf8');
    return pin;
  }

  private worldPath(id: string): string {
    return join(this.worldsDirectory, `${safeId(id)}.json`);
  }

  private readWorldFile(path: string): World {
    return normalizeWorld(JSON.parse(readFileSync(path, 'utf8')));
  }
}

function safeId(id: string): string {
  const cleaned = id.replaceAll(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  if (!cleaned) throw new Error('Ungültige ID.');
  return cleaned;
}

function writeJsonAtomic(path: string, value: unknown): void {
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, JSON.stringify(value, null, 2), 'utf8');
  renameSync(temporary, path);
}
