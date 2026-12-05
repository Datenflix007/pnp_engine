import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const DEFAULT_SERVER_HOST = '0.0.0.0';
export const DEFAULT_SERVER_PORT = 3000;

const PROJECT_ROOT = resolve(import.meta.dirname, '../../..');

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
  /** Laufzeitdaten: Welten, aktive Sitzung, KI-Einstellungen, Spielleiter-PIN. */
  readonly dataDirectory: string;
  /** Gebaute Web-App (apps/web/dist). */
  readonly webDirectory: string;
  /** Feste PIN aus der Umgebung; sonst wird eine PIN erzeugt und gespeichert. */
  readonly gameMasterPin?: string;
  /** Mitgelieferte Welten (*.pnpworld.json), die beim Start ergänzt werden. */
  readonly bundledWorldsDirectory?: string;
}

export function loadServerConfig(
  environment: NodeJS.ProcessEnv = process.env,
  projectRoot: string = PROJECT_ROOT,
): ServerConfig {
  const host = environment.PNP_ENGINE_HOST?.trim() || DEFAULT_SERVER_HOST;
  const port = readPort(environment.PNP_ENGINE_PORT);
  const dataDirectory = resolve(projectRoot, environment.PNP_ENGINE_DATA_DIR?.trim() || 'data');
  const webDirectory = resolve(
    projectRoot,
    environment.PNP_ENGINE_WEB_DIR?.trim() || 'apps/web/dist',
  );
  const pin = environment.PNP_ENGINE_GM_PIN?.trim();
  return {
    host,
    port,
    dataDirectory,
    webDirectory,
    bundledWorldsDirectory: resolve(projectRoot, 'worlds'),
    ...(pin ? { gameMasterPin: pin } : {}),
  };
}

export function webAppAvailable(config: ServerConfig): boolean {
  return existsSync(resolve(config.webDirectory, 'index.html'));
}

function readPort(value: string | undefined): number {
  if (value === undefined || value.trim() === '') return DEFAULT_SERVER_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    throw new Error('PNP_ENGINE_PORT muss eine ganze Zahl zwischen 0 und 65535 sein.');
  }
  return port;
}
