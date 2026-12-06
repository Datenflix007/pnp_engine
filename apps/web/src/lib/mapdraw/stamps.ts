/**
 * Stempel für den Kartenzeichner im Stil mittelalterlicher Buchmalerei und Weltkarten
 * (Ebstorfer und Hereforder Mappa mundi, Sachsenspiegel-Bilderhandschriften, Kartenwerke
 * des Spätmittelalters): flache Deckfarben, kräftige Tintenkontur, stilisierte Formen.
 * Alle Motive sind eigene Zeichnungen. Jeder Stempel liegt in einem Feld von -50 bis 50.
 */

export type StampCategory =
  'natur' | 'siedlung' | 'wasser' | 'wesen' | 'dekor' | 'gewoelbe' | 'zeichen';

export const STAMP_CATEGORIES: { id: StampCategory; label: string }[] = [
  { id: 'natur', label: 'Natur' },
  { id: 'siedlung', label: 'Bauten' },
  { id: 'wasser', label: 'Wasser' },
  { id: 'wesen', label: 'Wesen' },
  { id: 'dekor', label: 'Zierrat' },
  { id: 'gewoelbe', label: 'Gewölbe' },
  { id: 'zeichen', label: 'Zeichen' },
];

export interface StampDef {
  id: string;
  name: string;
  category: StampCategory;
  /** Breite in Pixeln bei Maßstab 1. */
  size: number;
  svg: string;
}

/** Farbklassen der Stempel – einmal pro Karte als <style> eingebunden. */
export const STAMP_STYLE = `
.i{stroke:#2b2118;stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}
.t{stroke:#2b2118;stroke-width:1.5;fill:none;stroke-linecap:round;stroke-linejoin:round}
.h{stroke:#f6edd5;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-opacity:.75}
.n{fill:none}.lp{fill:#33508f}.lh{fill:#6f8fc4}.zn{fill:#b5321f}.zh{fill:#d9624a}.ge{fill:#5e7a45}.gh{fill:#8aa266}
.dg{fill:#2f4a2c}.gd{fill:#d4a93a}.ok{fill:#c9952e}.bw{fill:#f3ead2}.br{fill:#7a4b2a}.bh{fill:#a8774a}
.gr{fill:#9a968a}.gl{fill:#c4bfb0}.rs{fill:#e2b49a}.sw{fill:#2b2118}.wa{fill:#7fa3b8}.vi{fill:#6e4b8a}.ro{fill:#c97b6b}
`;

// ---------- Zeichenhilfen ----------
const p = (d: string, c = 'n') => `<path class="i ${c}" d="${d}"/>`;
const t = (d: string) => `<path class="t" d="${d}"/>`;
const hl = (d: string) => `<path class="h" d="${d}"/>`;
const ci = (x: number, y: number, r: number, c = 'n') =>
  `<circle class="i ${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const re = (x: number, y: number, w: number, h: number, c = 'n') =>
  `<rect class="i ${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const el = (x: number, y: number, rx: number, ry: number, c = 'n') =>
  `<ellipse class="i ${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;

/** Rundbogenfenster (dunkel). */
const win = (x: number, y: number, w = 5, h = 9) =>
  p(
    `M${x - w / 2} ${y + h / 2}V${y - h / 2 + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h / 2 + w / 2}V${y + h / 2}Z`,
    'sw',
  );

/** Zinnenkranz über einer Kante. */
function crenels(x: number, y: number, w: number, n: number, c = 'gl'): string {
  const step = w / (n * 2 - 1);
  let d = `M${x} ${y}`;
  for (let i = 0; i < n * 2 - 1; i += 1) {
    const x0 = x + i * step;
    d += i % 2 === 0 ? `V${y - step}H${x0 + step}V${y}` : `H${x0 + step}`;
  }
  return p(`${d}Z`, c);
}

/** Turm mit Dachform. */
function tower(
  x: number,
  base: number,
  w: number,
  h: number,
  roof: 'kegel' | 'zinnen' | 'zwiebel' | 'pult',
  rc = 'zn',
  wc = 'bw',
): string {
  const top = base - h;
  let s = re(x - w / 2, top, w, h, wc);
  if (roof === 'kegel')
    s +=
      p(`M${x - w / 2 - 3} ${top}L${x} ${top - w * 1.25}L${x + w / 2 + 3} ${top}Z`, rc) +
      ci(x, top - w * 1.25 - 2, 1.8, 'gd');
  if (roof === 'zinnen') s += crenels(x - w / 2 - 2, top, w + 4, 3, wc);
  if (roof === 'zwiebel')
    s += p(
      `M${x - w / 2} ${top}C${x - w / 2 - 4} ${top - w * 0.6} ${x - 2} ${top - w * 0.7} ${x} ${top - w * 1.2}C${x + 2} ${top - w * 0.7} ${x + w / 2 + 4} ${top - w * 0.6} ${x + w / 2} ${top}Z`,
      rc,
    );
  if (roof === 'pult')
    s += p(`M${x - w / 2 - 2} ${top}L${x + w / 2 + 2} ${top - w * 0.5}V${top}Z`, rc);
  s += win(x, top + h * 0.35, Math.max(3, w * 0.3), Math.max(5, w * 0.55));
  return s;
}

/** Laubkrone aus Bögen (Buchmalerei-Baum). */
function crown(cx: number, cy: number, r: number, c = 'ge', lobes = 7): string {
  let d = '';
  for (let i = 0; i <= lobes; i += 1) {
    const a = (i / lobes) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.92;
    d +=
      i === 0
        ? `M${x.toFixed(1)} ${y.toFixed(1)}`
        : `A${(r * 0.48).toFixed(1)} ${(r * 0.48).toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  const curls = [0, 1, 2]
    .map((i) => {
      const a = -2.2 + i * 1.3;
      const x = cx + Math.cos(a) * r * 0.45;
      const y = cy + Math.sin(a) * r * 0.45;
      return `M${(x - r * 0.18).toFixed(1)} ${y.toFixed(1)}q${(r * 0.18).toFixed(1)} ${(-r * 0.22).toFixed(1)} ${(r * 0.36).toFixed(1)} 0`;
    })
    .join('');
  return p(`${d}Z`, c) + hl(curls);
}

function trunk(x: number, top: number, base: number, w = 5): string {
  return p(
    `M${x - w / 2} ${base}C${x - w / 2} ${(top + base) / 2} ${x - w / 3} ${top + 4} ${x - 1} ${top}H${x + 1}C${x + w / 3} ${top + 4} ${x + w / 2} ${(top + base) / 2} ${x + w / 2} ${base}Z`,
    'br',
  );
}

function ground(w = 30, y = 44): string {
  return t(`M${-w} ${y}q${w / 2} -3 ${w} 0t${w} 0`);
}

/** Haus mit Satteldach. */
function house(
  x: number,
  base: number,
  w: number,
  h: number,
  rc = 'zn',
  wc = 'bw',
  door = true,
): string {
  const top = base - h;
  let s = re(x - w / 2, top, w, h, wc);
  s += p(`M${x - w / 2 - 3} ${top}L${x} ${top - w * 0.55}L${x + w / 2 + 3} ${top}Z`, rc);
  if (door) s += p(`M${x - 3} ${base}V${base - 7}a3 3 0 0 1 6 0V${base}Z`, 'br');
  return s;
}

function star(cx: number, cy: number, r1: number, r2: number, n: number, c = 'gd'): string {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  });
  return p(`M${pts.join('L')}Z`, c);
}

function mountain(x: number, base: number, w: number, h: number, c = 'ok', shade = 'bh'): string {
  const peak = base - h;
  return (
    p(
      `M${x - w / 2} ${base}C${x - w / 3} ${base - h * 0.5} ${x - w * 0.12} ${peak + 4} ${x} ${peak}C${x + w * 0.12} ${peak + 4} ${x + w / 3} ${base - h * 0.5} ${x + w / 2} ${base}Z`,
      c,
    ) +
    p(
      `M${x} ${peak}C${x + w * 0.12} ${peak + 4} ${x + w / 3} ${base - h * 0.5} ${x + w / 2} ${base}H${x + w * 0.08}C${x + w * 0.12} ${base - h * 0.4} ${x + w * 0.06} ${peak + h * 0.3} ${x} ${peak}Z`,
      shade,
    ) +
    t(
      `M${x - w * 0.2} ${base - h * 0.3}q${w * 0.06} -${h * 0.1} ${w * 0.12} -${h * 0.05}M${x - w * 0.3} ${base - h * 0.1}q${w * 0.08} -${h * 0.1} ${w * 0.16} -${h * 0.04}`,
    )
  );
}

/** Gestufter Fels der byzantinisch-romanischen Buchmalerei. */
function terraced(x: number, base: number, w: number, h: number, c = 'gl'): string {
  const steps = 4;
  let s = '';
  for (let i = 0; i < steps; i += 1) {
    const ww = w * (1 - i * 0.22);
    const y = base - (h / steps) * i;
    const hh = h / steps + 4;
    s += p(
      `M${x - ww / 2} ${y}L${x - ww / 2 + 4} ${y - hh}H${x + ww / 2 - 6}L${x + ww / 2} ${y}Z`,
      i % 2 ? 'gr' : c,
    );
  }
  return s;
}

function shield(x: number, y: number, s: number, field: string, charge: string): string {
  return (
    p(
      `M${x - s} ${y - s}H${x + s}V${y}C${x + s} ${y + s * 0.7} ${x + s * 0.3} ${y + s * 1.05} ${x} ${y + s * 1.25}C${x - s * 0.3} ${y + s * 1.05} ${x - s} ${y + s * 0.7} ${x - s} ${y}Z`,
      field,
    ) + charge
  );
}

// ---------- Die Stempel ----------
const S: StampDef[] = [];
const add = (id: string, name: string, category: StampCategory, size: number, svg: string) =>
  S.push({
    id,
    name,
    category,
    size: Math.round(size * (category === 'gewoelbe' ? 1.9 : 1.35)),
    svg,
  });

// Natur
add('baum-rund', 'Laubbaum', 'natur', 46, trunk(0, 6, 44, 7) + crown(0, -12, 26) + ground(16));
add(
  'baum-pilz',
  'Schirmbaum',
  'natur',
  46,
  trunk(0, -2, 44, 6) +
    p('M-34 -4C-34 -30 34 -30 34 -4C20 4 -20 4 -34 -4Z', 'ge') +
    hl('M-20 -12q8 -8 16 -4M4 -16q8 -4 14 2') +
    ground(14),
);
add(
  'baum-tanne',
  'Tanne',
  'natur',
  40,
  trunk(0, 30, 44, 6) +
    p('M0 -46L18 -14H9L24 10H11L28 34H-28L-11 10H-24L-9 -14H-18Z', 'dg') +
    hl('M-6 -20l6 -6M-10 4l8 -8M-12 26l10 -10') +
    ground(12),
);
add(
  'baum-zypresse',
  'Zypresse',
  'natur',
  30,
  trunk(0, 32, 44, 5) +
    p('M0 -48C14 -30 14 10 6 34H-6C-14 10 -14 -30 0 -48Z', 'dg') +
    hl('M-3 -28q4 10 0 20M2 0q4 10 0 20'),
);
add(
  'baum-eiche',
  'Alte Eiche',
  'natur',
  62,
  trunk(0, 0, 44, 12) +
    p('M-6 10L-18 -2M6 8L16 -6', 'n') +
    crown(-14, -14, 20, 'ge') +
    crown(14, -12, 20, 'gh') +
    crown(0, -28, 22, 'ge') +
    ground(22),
);
add(
  'baum-palme',
  'Palme',
  'natur',
  46,
  p('M-2 44C0 20 2 0 6 -20H10C6 0 6 20 6 44Z', 'br') +
    p(
      'M8 -22C-10 -34 -30 -26 -36 -14C-20 -24 -6 -22 8 -22ZM8 -22C26 -36 40 -26 42 -12C30 -24 18 -24 8 -22ZM8 -22C2 -40 -14 -46 -22 -44C-8 -38 2 -30 8 -22ZM8 -22C16 -42 32 -46 38 -40C24 -38 14 -30 8 -22Z',
      'ge',
    ) +
    ci(4, -18, 3, 'br') +
    ci(11, -17, 3, 'br'),
);
add(
  'baumgruppe',
  'Baumgruppe',
  'natur',
  70,
  trunk(-20, 10, 44, 5) +
    crown(-20, -6, 18, 'gh') +
    trunk(18, 8, 44, 5) +
    crown(18, -8, 18, 'ge') +
    trunk(0, 14, 46, 6) +
    crown(0, -2, 20, 'dg') +
    ground(34, 46),
);
add(
  'wald-tannen',
  'Tannenwald',
  'natur',
  80,
  [-26, 0, 26]
    .map(
      (x, i) =>
        p(
          `M${x} ${-34 + (i % 2) * 8}L${x + 14} ${-6 + (i % 2) * 8}H${x + 7}L${x + 18} ${16 + (i % 2) * 8}H${x - 18}L${x - 7} ${-6 + (i % 2) * 8}H${x - 14}Z`,
          'dg',
        ) + re(x - 2, 16 + (i % 2) * 8, 4, 10, 'br'),
    )
    .join('') + ground(36, 38),
);
add(
  'busch',
  'Busch',
  'natur',
  34,
  crown(0, 10, 22, 'gh', 6) + crown(-10, 18, 14, 'ge', 5) + ground(18, 36),
);
add(
  'berg',
  'Berg',
  'natur',
  70,
  mountain(0, 40, 90, 80) + p('M-8 -26L0 -40L8 -26L3 -22L0 -26L-4 -21Z', 'bw'),
);
add('berg-fels', 'Gestufter Fels', 'natur', 64, terraced(0, 40, 86, 70));
add(
  'bergkette',
  'Bergkette',
  'natur',
  110,
  mountain(-28, 40, 60, 56, 'ok') +
    mountain(28, 40, 64, 62, 'ok') +
    mountain(0, 42, 70, 78, 'ok') +
    p('M-6 -28L0 -36L6 -28L2 -25L0 -28L-3 -24Z', 'bw'),
);
add(
  'huegel',
  'Hügel',
  'natur',
  64,
  p('M-46 34C-30 0 30 0 46 34Z', 'gh') +
    t('M-26 22q6 -6 12 -4M4 14q6 -6 12 -2M14 26q5 -4 10 -2') +
    p('M-46 34C-30 0 30 0 46 34Z', 'n'),
);
add(
  'huegelland',
  'Hügelland',
  'natur',
  90,
  p('M-48 34C-36 4 -6 4 4 34Z', 'gh') +
    p('M-12 34C0 -4 36 -4 48 34Z', 'ge') +
    t('M18 18q6 -6 12 -2M-34 24q6 -6 12 -2'),
);
add(
  'vulkan',
  'Vulkan',
  'natur',
  70,
  p('M-44 40L-12 -20H12L44 40Z', 'gr') +
    p('M-12 -20H12L6 -10L0 -16L-6 -8Z', 'zn') +
    p('M-6 -24C-14 -36 -4 -42 -8 -50M4 -24C10 -34 2 -40 8 -48', 'n') +
    p('M-4 -12C-2 4 -8 14 -4 30L2 30C0 14 6 2 4 -12Z', 'zh'),
);
add(
  'felsen',
  'Felsen',
  'natur',
  40,
  p('M-28 30L-22 6L-8 -6L6 -2L20 -14L30 6L28 30Z', 'gr') +
    p('M6 -2L10 30M-8 -6L-12 30', 'n') +
    hl('M-18 8l8 -6M14 -6l6 6'),
);
add(
  'schilf',
  'Schilf',
  'natur',
  34,
  t(
    'M-10 40C-12 10 -8 -10 -6 -30M0 40C0 6 2 -14 6 -36M10 40C12 16 16 0 20 -18M-18 40C-20 20 -24 4 -28 -8',
  ) +
    el(-6, -32, 3, 8, 'br') +
    el(6, -38, 3, 8, 'br') +
    el(20, -20, 2.6, 7, 'br'),
);
add(
  'blumen',
  'Blumenwiese',
  'natur',
  40,
  t('M-16 30V8M0 30V0M16 30V10M-8 30V16M8 30V18') +
    [
      [-16, 6, 'zn'],
      [0, -2, 'gd'],
      [16, 8, 'lp'],
      [-8, 14, 'bw'],
      [8, 16, 'ro'],
    ]
      .map(
        ([x, y, c]) =>
          ci(x as number, y as number, 5, c as string) + ci(x as number, y as number, 1.6, 'gd'),
      )
      .join(''),
);
add(
  'baumstumpf',
  'Baumstumpf',
  'natur',
  30,
  p('M-14 30V0H14V30Z', 'br') + el(0, 0, 14, 5, 'bh') + t('M-6 0a6 2 0 1 0 12 0') + ground(18, 30),
);
add(
  'acker',
  'Acker',
  'natur',
  70,
  p('M-46 30L-30 -20H40L46 30Z', 'ok') +
    t(
      'M-38 20L-22 -14M-26 24L-12 -16M-14 26L-2 -18M-2 28L8 -18M10 28L18 -18M22 28L28 -18M34 28L38 -18',
    ),
);
add(
  'kornfeld',
  'Kornfeld',
  'natur',
  64,
  p('M-44 30L-32 -12H36L44 30Z', 'gd') +
    t(
      'M-30 18v-10M-18 18v-12M-6 18v-12M6 18v-12M18 18v-12M30 18v-10M-24 2v-8M-12 2v-8M0 2v-8M12 2v-8M24 2v-8',
    ),
);
add(
  'quelle',
  'Quelle',
  'natur',
  36,
  p('M-28 24C-28 8 28 8 28 24C28 34 -28 34 -28 24Z', 'wa') +
    terraced(0, 14, 34, 22) +
    t('M-4 12q0 8 -4 12M4 12q0 8 4 12'),
);

// Siedlung
add(
  'haus',
  'Haus',
  'siedlung',
  40,
  house(0, 34, 40, 30) + win(-10, 16) + win(10, 16) + ground(22, 36),
);
add(
  'haus-blau',
  'Haus (Schiefer)',
  'siedlung',
  40,
  house(0, 34, 40, 30, 'lp') + win(-10, 16) + win(10, 16),
);
add(
  'fachwerk',
  'Fachwerkhaus',
  'siedlung',
  42,
  house(0, 34, 40, 34, 'br') +
    t('M-20 16H20M-20 0H20M-10 0V34M10 0V34M-20 0L-10 16M10 16L20 0M-10 0L-20 16') +
    ground(22, 36),
);
add(
  'hof',
  'Bauernhof',
  'siedlung',
  70,
  house(-14, 30, 40, 26, 'ok') +
    house(22, 32, 26, 18, 'zn') +
    p('M-46 34H48', 'n') +
    t('M-46 26V38M-36 26V38M38 26V38M48 26V38M-46 30H-36M38 30H48'),
);
add(
  'dorf',
  'Dorf',
  'siedlung',
  80,
  house(-22, 26, 26, 20, 'zn') +
    house(20, 24, 26, 20, 'lp') +
    tower(0, 34, 12, 30, 'kegel', 'zn') +
    house(-6, 40, 22, 14, 'ok', 'bw', false) +
    house(26, 40, 20, 12, 'zn', 'bw', false) +
    ground(40, 42),
);
add(
  'stadt',
  'Ummauerte Stadt',
  'siedlung',
  90,
  p('M-44 40V0H44V40Z', 'gl') +
    crenels(-44, 0, 88, 9) +
    tower(-36, 40, 14, 52, 'kegel', 'lp', 'gl') +
    tower(36, 40, 14, 52, 'kegel', 'lp', 'gl') +
    house(-12, -2, 18, 16, 'zn') +
    house(14, -2, 18, 18, 'zn') +
    tower(0, 0, 10, 34, 'kegel', 'zn') +
    p('M-8 40V24a8 8 0 0 1 16 0V40Z', 'sw') +
    t('M-8 30H8M-4 24V40M0 22V40M4 24V40'),
);
add(
  'stadt-rund',
  'Stadt im Mauerring',
  'siedlung',
  90,
  el(0, 16, 46, 26, 'gl') +
    el(0, 14, 38, 20, 'gh') +
    house(-16, 16, 16, 12, 'zn') +
    house(16, 18, 16, 12, 'lp') +
    house(0, 26, 14, 10, 'ok') +
    tower(0, 10, 10, 34, 'kegel', 'zn') +
    tower(-44, 22, 10, 22, 'kegel', 'lp', 'gl') +
    tower(44, 22, 10, 22, 'kegel', 'lp', 'gl'),
);
add(
  'burg',
  'Burg',
  'siedlung',
  80,
  p('M-38 40V4H38V40Z', 'gl') +
    crenels(-38, 4, 76, 7) +
    tower(-30, 40, 18, 58, 'zinnen', 'zn', 'gl') +
    tower(30, 40, 18, 58, 'zinnen', 'zn', 'gl') +
    tower(0, 6, 20, 40, 'kegel', 'zn', 'gl') +
    p('M-8 40V26a8 8 0 0 1 16 0V40Z', 'sw') +
    p('M10 -42V-56L22 -52L10 -48', 'zn'),
);
add(
  'burg-fels',
  'Felsenburg',
  'siedlung',
  80,
  terraced(0, 44, 84, 34) +
    p('M-24 14V-10H24V14Z', 'gl') +
    crenels(-24, -10, 48, 5) +
    tower(-18, 14, 12, 46, 'kegel', 'lp', 'gl') +
    tower(12, 14, 14, 54, 'kegel', 'zn', 'gl'),
);
add(
  'turm',
  'Wehrturm',
  'siedlung',
  30,
  tower(0, 42, 26, 70, 'zinnen', 'zn', 'gl') + win(0, 10, 5, 9) + ground(16, 44),
);
add(
  'turm-magier',
  'Spitzturm',
  'siedlung',
  30,
  tower(0, 42, 22, 64, 'kegel', 'vi', 'gl') + star(0, -52, 6, 2.5, 5) + ground(16, 44),
);
add(
  'bergfried',
  'Bergfried',
  'siedlung',
  36,
  re(-14, -26, 28, 68, 'gl') +
    crenels(-18, -26, 36, 4) +
    p('M-18 -26H18', 'n') +
    win(0, -8) +
    win(0, 16) +
    p('M-4 -42V-60L10 -54L-4 -48', 'zn'),
);
add(
  'kirche',
  'Kirche',
  'siedlung',
  60,
  house(10, 40, 40, 30, 'zn') +
    tower(-20, 40, 18, 56, 'kegel', 'lp') +
    t('M-20 -50V-60M-24 -56H-16') +
    win(4, 24) +
    win(18, 24),
);
add(
  'kapelle',
  'Kapelle',
  'siedlung',
  40,
  house(0, 38, 34, 28, 'zn') + t('M0 -12V-24M-4 -20H4') + win(0, 24, 6, 10),
);
add(
  'dom',
  'Dom',
  'siedlung',
  90,
  house(0, 40, 50, 40, 'lp', 'bw', false) +
    tower(-30, 40, 16, 70, 'kegel', 'zn') +
    tower(30, 40, 16, 70, 'kegel', 'zn') +
    p('M-8 40V22a8 8 0 0 1 16 0V40Z', 'br') +
    ci(0, 6, 6, 'zh') +
    t('M0 0V12M-6 6H6'),
);
add(
  'kloster',
  'Kloster',
  'siedlung',
  80,
  re(-40, 10, 80, 30, 'bw') +
    t('M-30 40V24a5 5 0 0 1 10 0V40M-10 40V24a5 5 0 0 1 10 0V40M10 40V24a5 5 0 0 1 10 0V40') +
    p('M-44 10L0 -6L44 10Z', 'zn') +
    tower(26, 10, 14, 40, 'kegel', 'lp') +
    t('M26 -48V-56M22 -52H30'),
);
add(
  'muehle',
  'Wassermühle',
  'siedlung',
  60,
  house(-6, 34, 36, 26, 'br') +
    ci(20, 24, 16, 'bh') +
    t('M20 8V40M4 24H36M9 13L31 35M31 13L9 35') +
    ci(20, 24, 4, 'br') +
    p('M-30 40H46V46H-30Z', 'wa'),
);
add(
  'windmuehle',
  'Windmühle',
  'siedlung',
  56,
  p('M-10 40L-6 -6H6L10 40Z', 'bw') +
    p('M-8 -6L0 -16L8 -6Z', 'zn') +
    p('M0 -10L-30 -40L-24 -46L0 -10L30 -40L36 -34Z', 'bh') +
    p('M0 -10L-26 22L-20 26L0 -10L26 20L20 26Z', 'bh') +
    ci(0, -10, 3, 'br') +
    p('M-3 40V30a3 3 0 0 1 6 0V40Z', 'br'),
);
add(
  'bruecke',
  'Steinbrücke',
  'siedlung',
  80,
  p('M-46 4H46V20H40A16 16 0 0 0 8 20H-8A16 16 0 0 0 -40 20H-46Z', 'gl') +
    p('M-46 4H46', 'n') +
    t('M-46 0H46M-40 -4V4M-24 -4V4M-8 -4V4M8 -4V4M24 -4V4M40 -4V4') +
    p('M-40 24C-30 30 -16 30 -8 24M8 24C16 30 30 30 40 24', 'n'),
);
add(
  'holzbruecke',
  'Holzbrücke',
  'siedlung',
  70,
  p('M-44 0H44V10H-44Z', 'bh') +
    t(
      'M-36 0V10M-24 0V10M-12 0V10M0 0V10M12 0V10M24 0V10M36 0V10M-40 10V28M40 10V28M-40 -6H40M-40 -6V0M40 -6V0M0 -6V0',
    ),
);
add(
  'brunnen',
  'Brunnen',
  'siedlung',
  36,
  el(0, 26, 20, 7, 'gl') +
    p('M-20 26V10H20V26', 'gl') +
    el(0, 10, 20, 6, 'wa') +
    t('M-16 10V-20M16 10V-20') +
    p('M-22 -20L0 -36L22 -20Z', 'zn') +
    t('M0 -20V4'),
);
add(
  'zelt',
  'Zelt',
  'siedlung',
  50,
  p('M-36 36L0 -30L36 36Z', 'zh') +
    p('M0 -30L-8 36H8Z', 'zn') +
    t('M0 -30V-42') +
    p('M0 -42L12 -38L0 -34', 'gd') +
    t('M-36 36L-44 40M36 36L44 40'),
);
add(
  'heerlager',
  'Heerlager',
  'siedlung',
  80,
  p('M-44 30L-24 -6L-4 30Z', 'zh') +
    p('M4 34L24 -10L44 34Z', 'lh') +
    p('M-18 40L0 6L18 40Z', 'bw') +
    t('M-24 -6V-16M24 -10V-22M0 6V-6') +
    p('M24 -22L34 -18L24 -14', 'zn') +
    p('M-24 -16L-16 -13L-24 -10', 'lp'),
);
add(
  'ruine',
  'Ruine',
  'siedlung',
  60,
  p('M-36 40V-10L-28 -6L-24 -18V40Z', 'gl') +
    p('M-10 40V-30A14 14 0 0 1 18 -30V-20L12 -24V40H4V-26A6 6 0 0 0 -2 -26V40Z', 'gl') +
    p('M26 40V0L32 -8L38 4V40Z', 'gl') +
    p('M-44 40H44', 'n') +
    p('M-16 36L-12 30L-4 34Z', 'gr') +
    p('M18 38L22 32L28 38Z', 'gr'),
);
add(
  'leuchtturm',
  'Leuchtturm',
  'siedlung',
  36,
  p('M-12 40L-7 -24H7L12 40Z', 'bw') +
    p('M-10 22H10L11 30H-11Z', 'zn') +
    p('M-8 0H8L9 8H-9Z', 'zn') +
    re(-9, -34, 18, 10, 'gd') +
    p('M-11 -34L0 -46L11 -34Z', 'zn') +
    t('M-22 -32l-8 -4M22 -32l8 -4M-22 -26h-10M22 -26h10'),
);
add(
  'stadttor',
  'Stadttor',
  'siedlung',
  70,
  p('M-40 40V-4H40V40Z', 'gl') +
    crenels(-40, -4, 80, 7) +
    p('M-14 40V8a14 14 0 0 1 28 0V40Z', 'sw') +
    t('M-14 18H14M-14 28H14M-7 8V40M0 6V40M7 8V40') +
    tower(-34, 40, 14, 56, 'kegel', 'zn', 'gl') +
    tower(34, 40, 14, 56, 'kegel', 'zn', 'gl'),
);
add(
  'galgen',
  'Galgen',
  'siedlung',
  36,
  p('M-16 40V-30H18', 'n') +
    t('M-16 -16L-4 -30M14 -30V-14') +
    p('M-24 40H0', 'n') +
    el(14, -8, 3, 5, 'n'),
);
add(
  'wegkreuz',
  'Wegkreuz',
  'siedlung',
  26,
  p('M-3 40V-30H3V40Z', 'br') + p('M-14 -18H14V-12H-14Z', 'br') + p('M-10 40H10L6 34H-6Z', 'gl'),
);
add(
  'meilenstein',
  'Meilenstein',
  'siedlung',
  24,
  p('M-10 36V-6C-10 -22 10 -22 10 -6V36Z', 'gl') + t('M-4 -4H4M0 -8V8'),
);
add(
  'markt',
  'Marktstände',
  'siedlung',
  70,
  [-24, 6, 32]
    .map(
      (x, i) =>
        re(x - 12, 12, 24, 22, 'bw') +
        p(`M${x - 16} 12L${x - 12} -2H${x + 12}L${x + 16} 12Z`, ['zn', 'lp', 'gd'][i]) +
        t(`M${x - 12} 22H${x + 12}`),
    )
    .join(''),
);
add(
  'hafen',
  'Hafenmole',
  'siedlung',
  90,
  p('M-46 6H30V20H-46Z', 'gl') +
    t('M-36 6V20M-20 6V20M-4 6V20M12 6V20') +
    p('M30 6C40 6 44 10 44 13C44 16 40 20 30 20Z', 'gl') +
    tower(36, 8, 8, 20, 'kegel', 'zn', 'gl') +
    t('M-40 26q6 -3 12 0t12 0t12 0t12 0'),
);

// Wasser
add(
  'kogge',
  'Kogge',
  'wasser',
  70,
  p('M-40 6H40C36 22 22 30 0 30C-22 30 -36 22 -40 6Z', 'br') +
    t('M-36 14H36') +
    p('M-40 6L-44 -6H-30V6M40 6L44 -6H30V6', 'bh') +
    t('M0 6V-46') +
    p('M-2 -40C-24 -34 -24 -6 -2 0Z', 'bw') +
    p('M2 -40C22 -34 22 -6 2 0Z', 'zh') +
    p('M0 -46L14 -42L0 -38', 'zn') +
    t('M-46 32q8 -4 16 0t16 0t16 0t16 0t16 0'),
);
add(
  'ruderboot',
  'Ruderboot',
  'wasser',
  50,
  p('M-30 4H30C26 16 16 20 0 20C-16 20 -26 16 -30 4Z', 'bh') +
    t('M-20 4L-34 -10M20 4L34 -10M-26 26q6 -3 12 0t12 0t12 0t12 0'),
);
add(
  'galeere',
  'Galeere',
  'wasser',
  90,
  p('M-46 0H40C34 14 20 18 0 18C-24 18 -40 12 -46 0Z', 'zn') +
    p('M40 0C46 -4 48 -10 46 -14', 'n') +
    t('M-30 12L-36 28M-18 14L-22 30M-6 16L-8 32M6 16L6 32M18 14L22 30M30 10L36 26M0 0V-40') +
    p('M-20 -36H20L16 -6H-16Z', 'bw') +
    t('M-20 -21H20'),
);
add(
  'seeungeheuer',
  'Seeungeheuer',
  'wasser',
  80,
  p('M-44 20C-40 0 -26 -4 -20 10C-14 24 -2 24 2 8C6 -8 18 -10 24 4', 'n').replace(
    'class="i n"',
    'class="i n" style="stroke-width:12;stroke:#2b2118"',
  ) +
    p('M-44 20C-40 0 -26 -4 -20 10C-14 24 -2 24 2 8C6 -8 18 -10 24 4', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke-width:7;stroke:#5e7a45"',
    ) +
    p('M22 6C24 -14 36 -22 46 -14C44 -6 38 -2 30 0C34 4 30 10 24 8Z', 'ge') +
    ci(36, -12, 2, 'zn') +
    p('M42 -10L48 -8L42 -6', 'bw') +
    p('M24 -12L28 -26L32 -16M30 -18L36 -30L38 -18', 'zn') +
    t('M-46 30q8 -4 16 0t16 0t16 0t16 0t16 0t16 0'),
);
add(
  'wal',
  'Wal',
  'wasser',
  80,
  p('M-40 6C-40 -16 10 -22 32 -6C40 0 40 10 30 12C10 18 -30 20 -40 6Z', 'lp') +
    p('M-40 6C-46 -2 -48 -10 -46 -16L-38 -4Z', 'lp') +
    ci(22, -4, 2.4, 'bw') +
    t('M8 10q10 4 20 0') +
    p('M0 -18C-2 -30 -8 -36 -14 -38M0 -18C2 -30 8 -36 14 -38', 'n') +
    t('M-46 22q8 -4 16 0t16 0t16 0t16 0t16 0'),
);
add(
  'fische',
  'Fischschwarm',
  'wasser',
  50,
  (
    [
      [-14, -10],
      [10, 0],
      [-6, 14],
    ] as [number, number][]
  )
    .map(
      ([x, y]) =>
        p(
          `M${x - 12} ${y}C${x - 4} ${y - 8} ${x + 8} ${y - 6} ${x + 12} ${y}C${x + 8} ${y + 6} ${x - 4} ${y + 8} ${x - 12} ${y}ZM${x - 12} ${y}L${x - 18} ${y - 6}V${y + 6}Z`,
          'gl',
        ) + ci(x + 6, y - 1, 1.2, 'sw'),
    )
    .join(''),
);
add(
  'wellen',
  'Wellen',
  'wasser',
  60,
  t(
    'M-40 -10q10 -10 20 0t20 0t20 0t20 0M-30 6q10 -10 20 0t20 0t20 0M-40 22q10 -10 20 0t20 0t20 0t20 0',
  ),
);
add(
  'wellen-gross',
  'Brandung',
  'wasser',
  70,
  p('M-44 10C-30 -20 -10 -20 -6 0C-10 -10 -24 -6 -24 6C-18 0 -10 4 -12 10Z', 'wa') +
    p('M0 14C14 -16 34 -16 38 4C34 -6 20 -2 20 10C26 4 34 8 32 14Z', 'wa') +
    t('M-46 22q12 -6 24 0t24 0t24 0t24 0'),
);
add(
  'strudel',
  'Strudel',
  'wasser',
  50,
  t('M0 0m-4 0a4 4 0 1 1 8 0a8 8 0 1 1 -16 0a12 12 0 1 1 24 0a16 16 0 1 1 -32 0a20 20 0 1 1 40 0'),
);
add(
  'anker',
  'Anker',
  'wasser',
  36,
  ci(0, -30, 6, 'n') +
    p('M0 -24V30M-14 -14H14M-26 14C-24 28 -10 32 0 30C10 32 24 28 26 14', 'n') +
    p('M-26 14L-30 22L-20 20ZM26 14L30 22L20 20Z', 'sw'),
);
add(
  'insel-fels',
  'Felsklippe',
  'wasser',
  50,
  terraced(0, 28, 60, 40) + t('M-40 32q8 -4 16 0t16 0t16 0t16 0t16 0'),
);
add(
  'meerjungfrau',
  'Meerweib',
  'wasser',
  60,
  p('M-4 0C-4 20 10 30 26 26C34 24 40 30 44 22C36 22 34 16 28 18C16 20 8 14 8 0Z', 'ge') +
    p('M-6 0C-10 -10 -8 -20 0 -20C8 -20 10 -10 6 0Z', 'rs') +
    ci(0, -26, 7, 'rs') +
    p('M-7 -28C-12 -18 -14 -6 -10 4M7 -28C10 -20 10 -14 8 -10', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke:#c9952e;stroke-width:3"',
    ) +
    t('M-46 36q8 -4 16 0t16 0t16 0t16 0t16 0t16 0'),
);

// Wesen
add(
  'drache',
  'Drache',
  'wesen',
  90,
  p(
    'M-40 18C-30 10 -18 14 -10 8C-4 -6 14 -8 22 0C28 6 30 16 22 20C10 26 -4 22 -14 24C-24 26 -34 28 -46 22C-40 22 -36 20 -40 18Z',
    'ge',
  ) +
    p('M22 0C26 -10 34 -16 44 -14L40 -8L46 -4L36 -2C34 2 30 4 26 4Z', 'ge') +
    ci(36, -10, 1.8, 'zn') +
    p(
      'M-6 6C-14 -14 -8 -34 6 -42C2 -30 10 -22 6 -14C14 -22 22 -20 24 -16C16 -14 12 -8 10 0Z',
      'zh',
    ) +
    t('M0 -36L4 -14M6 -30L8 -10') +
    p('M-4 22L-8 34L-2 34M10 22L8 34L14 34', 'n') +
    p('M-46 22L-50 14L-42 18Z', 'zn') +
    p('M44 -8C48 -10 50 -6 48 -2', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke:#d9624a;stroke-width:3"',
    ),
);
add(
  'greif',
  'Greif',
  'wesen',
  80,
  p('M-30 26C-34 10 -26 -2 -10 -4C4 -6 14 0 18 10C20 20 12 28 0 28H-20Z', 'gd') +
    p('M18 10C22 0 22 -10 18 -18C28 -24 38 -18 36 -10L44 -8L36 -4C34 2 28 6 24 8Z', 'gd') +
    ci(28, -14, 1.8, 'sw') +
    p(
      'M-10 -4C-20 -24 -10 -42 4 -44C0 -32 8 -26 4 -16C12 -24 20 -22 22 -16C14 -14 8 -8 6 -4Z',
      'bw',
    ) +
    p('M-30 26C-38 24 -44 16 -42 6C-38 14 -34 16 -30 14Z', 'gd') +
    t('M-20 28V40M-6 28V40M10 26L14 40'),
);
add(
  'loewe',
  'Löwe',
  'wesen',
  70,
  p('M-30 20C-34 0 -20 -8 0 -6C14 -6 20 0 22 8V22H-30Z', 'gd') +
    ci(24, -4, 13, 'ok') +
    ci(26, -2, 8, 'gd') +
    ci(29, -4, 1.4, 'sw') +
    t('M-26 22V38M-14 22V38M6 22V38M16 22V38') +
    p('M-30 6C-42 2 -44 -12 -36 -16C-38 -8 -34 -4 -30 -2Z', 'n'),
);
add(
  'hirsch',
  'Hirsch',
  'wesen',
  64,
  p('M-24 10C-24 -2 -10 -6 6 -4C14 -4 18 0 18 8V18H-24Z', 'bh') +
    p('M14 -2L20 -20C24 -22 30 -20 30 -16L22 -2Z', 'bh') +
    ci(26, -16, 1.4, 'sw') +
    t(
      'M-20 18V38M-12 18V38M8 18V38M14 18V38M22 -22C18 -34 12 -40 6 -44M20 -28L12 -30M24 -24C30 -36 34 -42 40 -44M30 -34L38 -30',
    ),
);
add(
  'wolf',
  'Wolf',
  'wesen',
  64,
  p('M-28 12C-28 0 -14 -4 4 -4C14 -4 18 2 20 6L34 -2L32 8L22 12V20H-28Z', 'gr') +
    p('M24 -2L28 -10L30 -2', 'gr') +
    ci(28, 2, 1.3, 'sw') +
    p('M-28 6C-40 8 -46 0 -46 -6C-40 0 -34 0 -28 2Z', 'gr') +
    t('M-24 20V36M-16 20V36M6 20V36M14 20V36'),
);
add(
  'baer',
  'Bär',
  'wesen',
  70,
  p('M-34 22C-38 0 -20 -12 4 -10C20 -8 28 2 28 14V24H-34Z', 'br') +
    ci(28, 0, 11, 'br') +
    ci(24, -10, 4, 'br') +
    ci(32, 2, 1.4, 'sw') +
    p('M36 4h4', 'n') +
    t('M-28 24V38M-16 24V38M8 24V38M20 24V38'),
);
add(
  'einhorn',
  'Einhorn',
  'wesen',
  70,
  p('M-28 12C-28 0 -14 -6 4 -4C14 -4 18 0 18 8V18H-28Z', 'bw') +
    p('M14 -2L22 -20C28 -22 34 -18 32 -12L22 0Z', 'bw') +
    p('M28 -20L42 -36L32 -16Z', 'gd') +
    ci(28, -14, 1.3, 'sw') +
    p('M16 -8C12 -16 10 -22 14 -24', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke:#c9952e;stroke-width:3"',
    ) +
    t('M-24 18V38M-16 18V38M6 18V38M12 18V38M-28 6C-36 6 -40 12 -42 20'),
);
add(
  'schlange',
  'Lindwurm',
  'wesen',
  70,
  p('M-40 30C-40 10 -10 20 -10 0C-10 -20 20 -14 20 -30', 'n').replace(
    'class="i n"',
    'class="i n" style="stroke-width:11"',
  ) +
    p('M-40 30C-40 10 -10 20 -10 0C-10 -20 20 -14 20 -30', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke-width:6;stroke:#8aa266"',
    ) +
    p('M16 -30C16 -42 34 -44 36 -34C36 -28 28 -24 20 -26Z', 'gh') +
    ci(28, -36, 1.6, 'zn') +
    t('M36 -32l8 2l-6 2'),
);
add(
  'adler',
  'Adler',
  'wesen',
  60,
  p('M0 -10C-4 -14 -4 -22 0 -24C4 -22 4 -14 0 -10Z', 'sw') +
    p(
      'M-2 -10C-20 -20 -36 -16 -44 -4C-30 -10 -18 -4 -4 2ZM2 -10C20 -20 36 -16 44 -4C30 -10 18 -4 4 2Z',
      'sw',
    ) +
    p('M-6 0C-6 16 6 16 6 0Z', 'sw') +
    p('M-6 14L-10 26L0 18L10 26L6 14Z', 'sw') +
    p('M2 -22L8 -20L2 -18', 'gd'),
);
add(
  'reiter',
  'Reiter',
  'wesen',
  70,
  p('M-26 12C-26 -2 -10 -6 8 -4C16 -4 20 2 20 8V16H-26Z', 'bw') +
    p('M16 -2L24 -16C30 -18 34 -14 32 -10L22 2Z', 'bw') +
    t('M-22 16V36M-14 16V36M8 16V36M14 16V36M-26 6C-34 8 -36 16 -36 22') +
    p('M-10 -6V-26H2V-6Z', 'lp') +
    ci(-4, -32, 6, 'gl') +
    p('M-10 -36H2', 'n') +
    t('M4 -18L24 -44') +
    p('M24 -44L30 -40L24 -38', 'zn') +
    shield(-14, -16, 6, 'zn', ''),
);
add(
  'ritter',
  'Ritter',
  'wesen',
  40,
  p('M-10 40L-8 10H8L10 40Z', 'gl') +
    p('M-12 10V-14H12V10Z', 'bw') +
    ci(0, -22, 8, 'gl') +
    p('M-8 -22H8', 'n') +
    shield(-12, -2, 9, 'lp', star(-12, 0, 5, 2, 5)) +
    t('M12 -10L14 30M8 -2H18'),
);
add(
  'moench',
  'Mönch',
  'wesen',
  34,
  p('M-14 40L-10 -10C-8 -16 8 -16 10 -10L14 40Z', 'br') +
    ci(0, -20, 7, 'rs') +
    p('M-7 -22C-6 -30 6 -30 7 -22', 'br') +
    t('M-6 4L6 4M0 -2V12'),
);
add(
  'pilger',
  'Pilger',
  'wesen',
  34,
  p('M-12 40L-8 -8H8L12 40Z', 'lh') +
    ci(0, -16, 6, 'rs') +
    p('M-12 -18C-10 -28 10 -28 12 -18Z', 'br') +
    t('M14 40V-30') +
    p('M14 -30C10 -32 10 -36 14 -38', 'n'),
);
add(
  'engel',
  'Engel',
  'wesen',
  54,
  p(
    'M-4 -8C-20 -20 -36 -14 -40 4C-30 -2 -18 0 -6 6ZM4 -8C20 -20 36 -14 40 4C30 -2 18 0 6 6Z',
    'gd',
  ) +
    p('M-10 40L-6 -8H6L10 40Z', 'bw') +
    ci(0, -16, 7, 'rs') +
    ci(0, -16, 11, 'n').replace('class="i n"', 'class="i n" style="stroke:#d4a93a;stroke-width:3"'),
);
add(
  'windkopf',
  'Windkopf',
  'wesen',
  60,
  ci(-16, 0, 18, 'rs') +
    p('M-32 -6C-36 -18 -24 -28 -12 -20C-6 -26 4 -20 2 -12', 'n') +
    ci(-18, -4, 1.6, 'sw') +
    p('M-2 4C0 2 2 4 0 6Z', 'sw') +
    p('M0 4C14 -2 26 2 44 -4M0 6C14 6 28 10 46 6M0 8C12 14 24 18 40 18', 'n').replace(
      /class="i n"/g,
      'class="t"',
    ),
);
add(
  'teufel',
  'Teufel',
  'wesen',
  40,
  p('M-12 40L-10 0H10L12 40Z', 'zn') +
    ci(0, -12, 10, 'zh') +
    p('M-8 -18L-12 -30L-4 -20ZM8 -18L12 -30L4 -20Z', 'sw') +
    ci(-4, -12, 1.4, 'sw') +
    ci(4, -12, 1.4, 'sw') +
    t('M10 20C24 20 26 36 34 30'),
);
add(
  'totengerippe',
  'Gerippe',
  'wesen',
  36,
  ci(0, -26, 8, 'bw') +
    ci(-3, -27, 2, 'sw') +
    ci(3, -27, 2, 'sw') +
    t('M0 -18V14M-12 -10H12M-10 -4H10M-8 2H8M0 14L-8 40M0 14L8 40M-12 -10L-16 10M12 -10L16 10'),
);

// Zierrat
add(
  'kompass',
  'Windrose',
  'dekor',
  90,
  ci(0, 0, 34, 'n') +
    ci(0, 0, 28, 'n') +
    star(0, 0, 46, 8, 8, 'bw') +
    star(0, 0, 44, 10, 4, 'lp') +
    p('M0 -44L6 -10L0 -6L-6 -10Z', 'zn') +
    ci(0, 0, 5, 'gd') +
    p('M-6 -54C-2 -50 2 -50 6 -54C4 -46 0 -44 0 -44C0 -44 -4 -46 -6 -54Z', 'gd'),
);
add(
  'kompass-schlicht',
  'Nordpfeil',
  'dekor',
  50,
  ci(0, 0, 20, 'n') +
    p('M0 -36L8 4L0 0L-8 4Z', 'zn') +
    p('M0 36L8 -4L0 0L-8 -4Z', 'bw') +
    `<text x="0" y="-38" text-anchor="middle" font-family="serif" font-size="12" fill="#2b2118">N</text>`,
);
add(
  'kartusche',
  'Kartusche',
  'dekor',
  160,
  p(
    'M-44 -18C-50 -24 -50 -30 -44 -30H44C50 -30 50 -24 44 -18V18C50 24 50 30 44 30H-44C-50 30 -50 24 -44 18Z',
    'bw',
  ) +
    p('M-40 -24H40V24H-40Z', 'n') +
    p(
      'M-50 0C-56 -4 -56 -10 -50 -12M50 0C56 -4 56 -10 50 -12M-50 0C-56 4 -56 10 -50 12M50 0C56 4 56 10 50 12',
      'n',
    ),
);
add(
  'spruchband',
  'Spruchband',
  'dekor',
  160,
  p(
    'M-40 -10H40C44 -10 46 -6 46 0C46 6 44 10 40 10H-40C-44 10 -46 6 -46 0C-46 -6 -44 -10 -40 -10Z',
    'bw',
  ) +
    p('M-40 10C-44 10 -46 14 -48 18L-40 14ZM40 10C44 10 46 14 48 18L40 14Z', 'gl') +
    p('M-46 0C-48 4 -50 6 -50 12L-46 8Z', 'n'),
);
add(
  'wappen-rot',
  'Wappen (Löwe)',
  'dekor',
  40,
  shield(
    0,
    -12,
    28,
    'zn',
    p('M-10 6C-12 -8 -2 -14 6 -10C14 -6 12 6 6 10C10 14 8 22 0 22C-6 22 -8 16 -10 6Z', 'gd'),
  ),
);
add(
  'wappen-blau',
  'Wappen (Sterne)',
  'dekor',
  40,
  shield(0, -12, 28, 'lp', star(-10, -14, 7, 3, 5) + star(10, -14, 7, 3, 5) + star(0, 6, 7, 3, 5)),
);
add(
  'wappen-geteilt',
  'Wappen (geteilt)',
  'dekor',
  40,
  shield(
    0,
    -12,
    28,
    'bw',
    p('M0 -40V22C-8 18 -28 6 -28 -12V-40Z', 'zn') + p('M0 -40H28V-12C28 6 8 18 0 22Z', 'n'),
  ),
);
add(
  'wappen-adler',
  'Wappen (Adler)',
  'dekor',
  40,
  shield(
    0,
    -12,
    28,
    'gd',
    p(
      'M0 -24C-4 -28 -4 -32 0 -34C4 -32 4 -28 0 -24ZM-2 -24C-14 -30 -22 -26 -24 -18C-16 -22 -10 -18 -4 -14ZM2 -24C14 -30 22 -26 24 -18C16 -22 10 -18 4 -14ZM-5 -16C-5 -2 5 -2 5 -16ZM-5 -4L-8 6L0 0L8 6L5 -4Z',
      'sw',
    ),
  ),
);
add(
  'fahne',
  'Banner',
  'dekor',
  40,
  t('M-14 40V-40') + p('M-14 -38H24L16 -26L24 -14H-14Z', 'zn') + ci(-14, -42, 3, 'gd'),
);
add(
  'sonne',
  'Sonne',
  'dekor',
  60,
  star(0, 0, 44, 26, 16, 'gd') +
    ci(0, 0, 22, 'gd') +
    ci(-7, -4, 2, 'sw') +
    ci(7, -4, 2, 'sw') +
    t('M-8 8q8 6 16 0'),
);
add(
  'mond',
  'Mond',
  'dekor',
  50,
  p(
    'M10 -32C-14 -34 -30 -14 -26 8C-22 28 0 38 18 30C0 26 -12 12 -10 -6C-8 -20 0 -30 10 -32Z',
    'gl',
  ) + ci(-12, -2, 1.4, 'sw'),
);
add('stern', 'Stern', 'dekor', 30, star(0, 0, 40, 16, 8));
add(
  'sterne',
  'Sternhaufen',
  'dekor',
  60,
  star(-18, -12, 14, 5, 6) +
    star(16, -18, 10, 4, 6) +
    star(6, 14, 16, 6, 8) +
    star(-22, 22, 8, 3, 5),
);
add(
  'masstab',
  'Maßstab',
  'dekor',
  150,
  re(-46, -4, 23, 8, 'sw') +
    re(-23, -4, 23, 8, 'bw') +
    re(0, -4, 23, 8, 'sw') +
    re(23, -4, 23, 8, 'bw') +
    `<text x="-46" y="-10" font-family="serif" font-size="9" fill="#2b2118">0</text><text x="46" y="-10" text-anchor="end" font-family="serif" font-size="9" fill="#2b2118">Meilen</text>`,
);
add(
  'zeigehand',
  'Zeigehand',
  'dekor',
  50,
  p(
    'M-40 -6H6C12 -6 14 0 8 2H-2C4 4 4 10 -2 10C4 12 4 18 -4 18C2 20 0 26 -8 26H-24C-36 26 -40 18 -40 10Z',
    'bw',
  ) +
    t('M-40 -6V26') +
    p('M-46 -10H-40V30H-46Z', 'zn'),
);
add(
  'initiale',
  'Zierranke',
  'dekor',
  80,
  t('M-40 10C-30 -20 0 -20 0 0C0 20 30 20 40 -10') +
    ci(-26, -10, 5, 'zn') +
    ci(26, 10, 5, 'lp') +
    p('M0 0C-6 -8 -6 -14 0 -18C6 -14 6 -8 0 0Z', 'gd') +
    p('M-14 -12C-20 -20 -16 -26 -10 -24Z', 'ge') +
    p('M14 12C20 20 16 26 10 24Z', 'ge'),
);
add(
  'paradies',
  'Paradies',
  'dekor',
  80,
  ci(0, 0, 36, 'gh') +
    trunk(0, -6, 22, 5) +
    crown(0, -16, 14, 'ge', 6) +
    ci(-6, -18, 2.4, 'zn') +
    ci(6, -12, 2.4, 'zn') +
    p('M-36 0C-30 -10 -20 -6 -14 6M36 0C30 -10 20 -6 14 6', 'n').replace(
      /class="i n"/g,
      'class="t"',
    ) +
    p('M-12 30C-4 24 4 24 12 30', 'wa'),
);
add(
  'jerusalem',
  'Heilige Stadt',
  'dekor',
  70,
  ci(0, 0, 32, 'gd') +
    ci(0, 0, 26, 'gl') +
    crenels(-22, -2, 44, 5) +
    tower(0, 8, 12, 30, 'zwiebel', 'gd', 'bw') +
    tower(-16, 14, 8, 18, 'kegel', 'zn') +
    tower(16, 14, 8, 18, 'kegel', 'zn'),
);

// Gewölbe (Dungeon, Draufsicht)
add(
  'tuer',
  'Tür',
  'gewoelbe',
  40,
  re(-24, -6, 48, 12, 'bh') +
    t('M-12 -6V6M0 -6V6M12 -6V6') +
    re(-30, -8, 6, 16, 'gr') +
    re(24, -8, 6, 16, 'gr'),
);
add(
  'tuer-offen',
  'Offene Tür',
  'gewoelbe',
  40,
  re(-30, -8, 6, 16, 'gr') +
    re(24, -8, 6, 16, 'gr') +
    p('M-24 -4L-2 -30L2 -26L-20 0Z', 'bh') +
    t('M-24 0A24 24 0 0 1 0 -24'),
);
add(
  'gitter',
  'Fallgitter',
  'gewoelbe',
  40,
  re(-30, -8, 6, 16, 'gr') +
    re(24, -8, 6, 16, 'gr') +
    t('M-24 -3H24M-24 3H24M-18 -6V6M-9 -6V6M0 -6V6M9 -6V6M18 -6V6'),
);
add(
  'treppe',
  'Treppe',
  'gewoelbe',
  50,
  re(-20, -36, 40, 72, 'gl') +
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => t(`M-20 ${-36 + i * 9}H20`)).join('') +
    p('M0 20L-8 8H8Z', 'sw'),
);
add(
  'wendeltreppe',
  'Wendeltreppe',
  'gewoelbe',
  50,
  ci(0, 0, 34, 'gl') +
    ci(0, 0, 8, 'gr') +
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return t(
          `M${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 8).toFixed(1)}L${(Math.cos(a + 0.4) * 34).toFixed(1)} ${(Math.sin(a + 0.4) * 34).toFixed(1)}`,
        );
      })
      .join(''),
);
add(
  'truhe',
  'Truhe',
  'gewoelbe',
  34,
  re(-24, -14, 48, 28, 'bh') + t('M-24 -4H24M-12 -14V14M12 -14V14') + re(-4, -8, 8, 8, 'gd'),
);
add(
  'fass',
  'Fass',
  'gewoelbe',
  30,
  ci(0, 0, 22, 'bh') + ci(0, 0, 16, 'n') + ci(0, 0, 4, 'br') + t('M-22 0H-16M16 0H22'),
);
add(
  'kisten',
  'Kisten',
  'gewoelbe',
  40,
  re(-28, -10, 26, 26, 'bh') +
    t('M-28 -10L-2 16M-2 -10L-28 16') +
    re(-6, -24, 30, 30, 'bh') +
    t('M-6 -24L24 6M24 -24L-6 6'),
);
add(
  'saeule',
  'Säule',
  'gewoelbe',
  30,
  ci(0, 0, 22, 'gl') + ci(0, 0, 14, 'gr') + hl('M-8 -6a10 10 0 0 1 10 -6'),
);
add(
  'tisch',
  'Tafel',
  'gewoelbe',
  70,
  re(-36, -16, 72, 32, 'bh') +
    t('M-36 -6H36M-36 6H36') +
    [-26, -8, 10, 28].map((x) => ci(x, -26, 6, 'br') + ci(x, 26, 6, 'br')).join(''),
);
add(
  'bett',
  'Bett',
  'gewoelbe',
  40,
  re(-18, -30, 36, 60, 'bh') +
    re(-14, -26, 28, 12, 'bw') +
    p('M-16 -8H16V26H-16Z', 'zn') +
    t('M-16 0H16'),
);
add(
  'thron',
  'Thron',
  'gewoelbe',
  46,
  p('M-22 -30H22V20H-22Z', 'gd') +
    re(-16, -10, 32, 26, 'zn') +
    t('M-22 -30L-26 -38M22 -30L26 -38') +
    p('M-30 20H30V30H-30Z', 'gl'),
);
add(
  'altar',
  'Altar',
  'gewoelbe',
  50,
  re(-30, -14, 60, 28, 'gl') +
    re(-26, -10, 52, 20, 'bw') +
    t('M0 -6V6M-6 0H6') +
    ci(-20, 0, 3, 'gd') +
    ci(20, 0, 3, 'gd'),
);
add(
  'falle',
  'Falltür',
  'gewoelbe',
  40,
  re(-20, -20, 40, 40, 'bh') +
    t('M-20 -10H20M-20 0H20M-20 10H20') +
    p('M-14 -14L14 14M14 -14L-14 14', 'n').replace(
      'class="i n"',
      'class="i n" style="stroke:#b5321f;stroke-width:4"',
    ),
);
add(
  'grube',
  'Grube',
  'gewoelbe',
  40,
  ci(0, 0, 26, 'gr') + ci(0, 0, 20, 'sw') + t('M-12 -4l4 6l3 -5l4 6l3 -5l4 6'),
);
add(
  'schaedel',
  'Schädel und Knochen',
  'gewoelbe',
  30,
  t('M-20 14L20 -6M-20 -6L20 14') +
    ci(0, -4, 12, 'bw') +
    ci(-4, -6, 3, 'sw') +
    ci(4, -6, 3, 'sw') +
    p('M-5 6H5V10H-5Z', 'bw'),
);
add(
  'feuerstelle',
  'Feuerstelle',
  'gewoelbe',
  40,
  ci(0, 0, 22, 'gr') +
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) =>
        ci(Math.cos((i / 8) * Math.PI * 2) * 22, Math.sin((i / 8) * Math.PI * 2) * 22, 5, 'gl'),
      )
      .join('') +
    p('M0 -14C10 -4 10 10 0 12C-10 10 -10 -4 0 -14Z', 'zh') +
    p('M0 -4C4 2 4 8 0 9C-4 8 -4 2 0 -4Z', 'gd'),
);
add(
  'fackel',
  'Fackel',
  'gewoelbe',
  24,
  re(-4, -6, 8, 30, 'br') +
    p('M0 -30C10 -20 8 -6 0 -6C-8 -6 -10 -20 0 -30Z', 'zh') +
    p('M0 -22C4 -16 3 -9 0 -9C-3 -9 -4 -16 0 -22Z', 'gd'),
);
add(
  'statue',
  'Statue',
  'gewoelbe',
  40,
  re(-20, -20, 40, 40, 'gl') + ci(0, 0, 12, 'gr') + ci(0, -2, 6, 'gl'),
);
add(
  'kessel',
  'Kessel',
  'gewoelbe',
  36,
  ci(0, 0, 22, 'sw') + ci(0, 0, 17, 'ge') + ci(-6, -4, 3, 'gh') + ci(6, 4, 2, 'gh'),
);
add(
  'regal',
  'Bücherregal',
  'gewoelbe',
  70,
  re(-40, -10, 80, 20, 'br') +
    [-34, -26, -18, -10, -2, 6, 14, 22, 30]
      .map((x, i) => re(x, -8, 6, 16, ['zn', 'lp', 'ge', 'gd', 'vi'][i % 5]))
      .join(''),
);

// Zeichen
add(
  'schatz',
  'Schatzkreuz',
  'zeichen',
  40,
  p('M-20 -20L20 20M20 -20L-20 20', 'n').replace(
    'class="i n"',
    'class="i n" style="stroke:#b5321f;stroke-width:8"',
  ),
);
add(
  'lager',
  'Lagerfeuer',
  'zeichen',
  40,
  t('M-18 18L18 6M-18 6L18 18') +
    p('M0 -20C12 -8 12 10 0 12C-12 10 -12 -8 0 -20Z', 'zh') +
    p('M0 -8C5 -2 5 6 0 7C-5 6 -5 -2 0 -8Z', 'gd'),
);
add(
  'schlacht',
  'Schlachtfeld',
  'zeichen',
  44,
  t('M-24 24L22 -22M-22 -22L24 24') +
    p('M18 -26L26 -18L22 -14L14 -22ZM-18 -26L-26 -18L-22 -14L-14 -22Z', 'gl') +
    p('M-28 28L-24 20L-20 24ZM28 28L24 20L20 24Z', 'br'),
);
add(
  'totenkopf',
  'Gefahr',
  'zeichen',
  36,
  ci(0, -4, 18, 'bw') +
    ci(-7, -6, 5, 'sw') +
    ci(7, -6, 5, 'sw') +
    p('M-8 12H8V20H-8Z', 'bw') +
    t('M-4 12V20M0 12V20M4 12V20'),
);
add(
  'fragezeichen',
  'Unbekannt',
  'zeichen',
  30,
  ci(0, 0, 22, 'gd') +
    `<text x="0" y="10" text-anchor="middle" font-family="serif" font-weight="bold" font-size="30" fill="#2b2118">?</text>`,
);
add(
  'nadel',
  'Markierung',
  'zeichen',
  30,
  p(
    'M0 40C-6 20 -20 10 -20 -10C-20 -24 -10 -34 0 -34C10 -34 20 -24 20 -10C20 10 6 20 0 40Z',
    'zn',
  ) + ci(0, -10, 7, 'bw'),
);
add(
  'fussspuren',
  'Spuren',
  'zeichen',
  40,
  [
    [-10, 20, -10],
    [8, 4, 10],
    [-8, -12, -10],
    [10, -28, 10],
  ]
    .map(
      ([x, y, r]) =>
        `<g transform="translate(${x} ${y}) rotate(${r})">${el(0, 0, 4, 7, 'sw')}${ci(0, -10, 2, 'sw')}</g>`,
    )
    .join(''),
);
add(
  'hoehle',
  'Höhleneingang',
  'zeichen',
  50,
  p('M-40 30C-36 -10 -16 -30 0 -30C16 -30 36 -10 40 30Z', 'gr') +
    p('M-18 30C-16 6 -8 -8 0 -8C8 -8 16 6 18 30Z', 'sw') +
    hl('M-28 6l6 -8M24 0l6 8'),
);
add(
  'portal',
  'Portal',
  'zeichen',
  50,
  el(0, 0, 22, 34, 'vi') +
    el(0, 0, 14, 26, 'lh') +
    el(0, 0, 6, 16, 'bw') +
    star(-26, -26, 6, 2, 4) +
    star(24, 22, 5, 2, 4),
);
add(
  'wegweiser',
  'Wegweiser',
  'zeichen',
  40,
  re(-3, -30, 6, 70, 'br') +
    p('M-2 -28H26L32 -22L26 -16H-2Z', 'bh') +
    p('M2 -10H-26L-32 -4L-26 2H2Z', 'bh'),
);

export const STAMPS: StampDef[] = S;
export const STAMP_BY_ID: Record<string, StampDef> = Object.fromEntries(
  S.map((stamp) => [stamp.id, stamp]),
);

/** Kleines SVG für die Stempel-Auswahl. */
export function stampPreview(stamp: StampDef): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -56 112 112"><style>${STAMP_STYLE}</style>${stamp.svg}</svg>`;
}
