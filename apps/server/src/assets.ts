import { createHash } from 'node:crypto';

interface Asset {
  mime: string;
  data: Buffer;
}

/**
 * Lagert eingebettete Bilder (Data-URLs) aus Projektionen aus. Statt einige
 * hundert Kilobyte bei jeder Zustandsänderung an jedes Handy zu senden,
 * erhalten Clients eine kurze URL, die der Browser einmal lädt und cacht.
 */
export class AssetStore {
  private readonly assets = new Map<string, Asset>();
  private readonly ids = new Map<string, string>();

  constructor(private readonly urlPrefix = 'api/assets/') {}

  get(id: string): Asset | undefined {
    return this.assets.get(id);
  }

  /** Ersetzt rekursiv alle größeren Data-URLs durch Asset-URLs (ohne das Original zu verändern). */
  externalize<T>(value: T): T {
    return this.walk(value) as T;
  }

  private walk(value: unknown): unknown {
    if (typeof value === 'string') return this.replace(value);
    if (Array.isArray(value)) return value.map((entry) => this.walk(entry));
    if (value !== null && typeof value === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(value)) result[key] = this.walk(entry);
      return result;
    }
    return value;
  }

  private replace(value: string): string {
    if (value.length < 2048 || !value.startsWith('data:')) return value;
    const known = this.ids.get(value);
    if (known) return this.urlPrefix + known;
    const match = /^data:([^;,]+);base64,(.*)$/s.exec(value);
    if (!match) return value;
    const id = createHash('sha1').update(value).digest('hex').slice(0, 20);
    this.assets.set(id, {
      mime: match[1] ?? 'application/octet-stream',
      data: Buffer.from(match[2] ?? '', 'base64'),
    });
    this.ids.set(value, id);
    return this.urlPrefix + id;
  }
}
