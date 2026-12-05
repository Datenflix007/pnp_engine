import { describe, expect, it } from 'vitest';
import { AssetStore } from '../src/assets.js';

describe('AssetStore', () => {
  it('ersetzt große Data-URLs durch kurze Asset-URLs und liefert die Bytes aus', () => {
    const store = new AssetStore();
    const data = Buffer.alloc(4000, 7).toString('base64');
    const view = {
      map: { imageUrl: `data:image/jpeg;base64,${data}` },
      small: 'data:x',
      list: [{ url: `data:image/jpeg;base64,${data}` }],
    };
    const out = store.externalize(view);
    expect(out.map.imageUrl).toMatch(/^api\/assets\/[0-9a-f]{20}$/);
    expect(out.list[0]!.url).toBe(out.map.imageUrl);
    expect(out.small).toBe('data:x');
    expect(view.map.imageUrl.startsWith('data:')).toBe(true);
    const asset = store.get(out.map.imageUrl.split('/').pop()!);
    expect(asset?.mime).toBe('image/jpeg');
    expect(asset?.data.length).toBe(4000);
  });
});
