import { createDrawing, normalizeDrawing } from '@pnp-engine/shared';
import { describe, expect, it } from 'vitest';
import { MAP_PRESETS } from '../src/lib/mapdraw/presets';
import { hitTest, renderDrawing, simplify, smoothPath } from '../src/lib/mapdraw/render';
import { STAMPS } from '../src/lib/mapdraw/stamps';

/** Grobe Wohlgeformtheitsprüfung: jedes geöffnete Element wird wieder geschlossen. */
function balanced(markup: string): boolean {
  const stack: string[] = [];
  const tag = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  for (let match = tag.exec(markup); match; match = tag.exec(markup)) {
    const [, closing, name, , selfClosing] = match;
    if (selfClosing) continue;
    if (closing) {
      if (stack.pop() !== name) return false;
    } else stack.push(name!);
  }
  return stack.length === 0;
}

function duplicateAttribute(markup: string): boolean {
  for (const element of markup.match(/<[a-zA-Z][^>]*>/g) ?? []) {
    const names = [...element.matchAll(/\s([\w:-]+)="/g)].map((match) => match[1]);
    if (new Set(names).size !== names.length) return true;
  }
  return false;
}

describe('Kartenzeichner', () => {
  it('hat über 120 Stempel mit eindeutigen IDs', () => {
    expect(STAMPS.length).toBeGreaterThan(120);
    expect(new Set(STAMPS.map((stamp) => stamp.id)).size).toBe(STAMPS.length);
    for (const stamp of STAMPS) expect(balanced(stamp.svg), stamp.id).toBe(true);
  });

  for (const preset of MAP_PRESETS) {
    it(`Vorlage „${preset.name}“ ergibt wohlgeformtes SVG`, () => {
      const drawing = preset.build();
      const markup = renderDrawing(drawing, { prefix: preset.id });
      expect(markup.startsWith('<svg')).toBe(true);
      expect(balanced(markup)).toBe(true);
      expect(duplicateAttribute(markup)).toBe(false);
      // Übersteht den Weg durch die Normalisierung (Speichern/Laden).
      expect(normalizeDrawing(JSON.parse(JSON.stringify(drawing)))?.shapes.length).toBe(
        drawing.shapes.length,
      );
    });
  }

  it('findet Formen unter dem Zeiger, Beschriftung vor Stempel', () => {
    const drawing = createDrawing({
      shapes: [
        {
          id: 'a',
          kind: 'terrain',
          terrain: 'land',
          width: 40,
          closed: true,
          points: [0, 0, 400, 0, 400, 400, 0, 400],
        },
        {
          id: 'b',
          kind: 'stamp',
          stamp: 'burg',
          x: 200,
          y: 200,
          scale: 1,
          rotation: 0,
          flip: false,
        },
        {
          id: 'c',
          kind: 'text',
          text: 'Burg',
          x: 200,
          y: 210,
          size: 30,
          rotation: 0,
          font: 'grenze',
          color: '#000000',
          curve: 0,
        },
      ],
    });
    expect(hitTest(drawing, 200, 200)?.id).toBe('c');
    expect(hitTest(drawing, 200, 160)?.id).toBe('b');
    expect(hitTest(drawing, 20, 380)?.id).toBe('a');
    expect(hitTest(drawing, 900, 900)).toBeUndefined();
  });

  it('vereinfacht Freihandstriche und zeichnet Räume mit geraden Kanten', () => {
    const points = Array.from({ length: 200 }, (_, i) => [
      i,
      Math.round(Math.sin(i / 10) * 20),
    ]).flat();
    const simple = simplify(points, 10);
    expect(simple.length).toBeLessThan(points.length / 4);
    expect(simple.slice(0, 2)).toEqual([0, 0]);
    expect(smoothPath([0, 0, 100, 0, 100, 100, 0, 100], true)).toBe('M0 0L100 0L100 100L0 100Z');
  });
});
