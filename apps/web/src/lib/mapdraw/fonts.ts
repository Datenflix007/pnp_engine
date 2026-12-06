import alegreya from '@fontsource/alegreya/files/alegreya-latin-400-normal.woff2?url';
import cinzel from '@fontsource/cinzel/files/cinzel-latin-400-normal.woff2?url';
import garamond from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2?url';
import grenze from '@fontsource/grenze-gotisch/files/grenze-gotisch-latin-400-normal.woff2?url';
import macondo from '@fontsource/macondo/files/macondo-latin-400-normal.woff2?url';
import uncial from '@fontsource/uncial-antiqua/files/uncial-antiqua-latin-400-normal.woff2?url';
import unifraktur from '@fontsource/unifrakturmaguntia/files/unifrakturmaguntia-latin-400-normal.woff2?url';
import type { MapDrawing } from '@pnp-engine/shared';
import { FONT_BY_ID } from './render';

const FILES: Record<string, string> = {
  alegreya,
  cinzel,
  garamond,
  grenze,
  macondo,
  uncial,
  unifraktur,
};
const cache = new Map<string, string>();

async function asDataUrl(url: string): Promise<string> {
  const cached = cache.get(url);
  if (cached) return cached;
  const blob = await (await fetch(url)).blob();
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  cache.set(url, data);
  return data;
}

/**
 * @font-face-Regeln mit eingebetteten Schriften für alle Beschriftungen der Karte.
 * Ein Kartenbild wird als <img> angezeigt und kann keine Schriften nachladen.
 */
export async function embeddedFontCss(drawing: MapDrawing): Promise<string> {
  const used = new Set(
    drawing.shapes.flatMap((shape) => (shape.kind === 'text' ? [shape.font] : [])),
  );
  const rules: string[] = [];
  for (const id of used) {
    const file = FILES[id];
    const family = FONT_BY_ID[id]?.family;
    if (!file || !family) continue;
    try {
      rules.push(
        `@font-face{font-family:'${family}';src:url(${await asDataUrl(file)}) format('woff2');}`,
      );
    } catch {
      // Ohne eingebettete Schrift fällt das Bild auf eine Serifenschrift zurück.
    }
  }
  return rules.join('');
}
