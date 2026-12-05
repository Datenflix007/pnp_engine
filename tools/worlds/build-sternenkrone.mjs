/* global console */
// Erzeugt die Beispielwelt „Das Siegel der Sternenkrone“ (eigene Fantasy-Welt, frei verwendbar).
// Aufruf: pnpm --filter @pnp-engine/shared run build && node tools/worlds/build-sternenkrone.mjs
// Ergebnis: worlds/siegel-der-sternenkrone.pnpworld.json
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { graphEntities, layoutGraph, normalizeWorld } from '../../packages/shared/dist/index.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const svg = (body, w = 1500, h = 1000) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`,
  ).toString('base64')}`;

// Reproduzierbarer Zufall für Bäume, Häuser und Sterne.
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const DEFS = `<defs>
<filter id="papier"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.35 0 0 0 0 0.27 0 0 0 0 0.17 0 0 0 0.22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="rau"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter>
<radialGradient id="vignette" cx="50%" cy="50%" r="70%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#1a0f05" stop-opacity="0.55"/></radialGradient>
<pattern id="wellen" width="60" height="24" patternUnits="userSpaceOnUse"><path d="M0 12 q15 -10 30 0 t30 0" fill="none" stroke="#c9d6d8" stroke-opacity="0.35" stroke-width="2"/></pattern>
</defs>`;

const frame = (w = 1500, h = 1000) =>
  `<rect width="${w}" height="${h}" fill="url(#vignette)"/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="#4a3418" stroke-width="6"/><rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="#4a3418" stroke-width="1.5"/>`;

const compass = (x, y) =>
  `<g transform="translate(${x} ${y})" stroke="#4a3418" fill="#4a3418"><circle r="46" fill="none" stroke-width="2"/><path d="M0 -62 L9 0 L0 62 L-9 0 Z" fill="#8a2a1a" fill-opacity="0.8"/><path d="M-62 0 L0 -9 L62 0 L0 9 Z" fill-opacity="0.6"/><text y="-70" text-anchor="middle" font-family="serif" font-size="26" stroke="none">N</text></g>`;

const house = (x, y, w, h, roof = '#8a3b22') =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d9c49a" stroke="#4a3418" stroke-width="2"/><path d="M${x - 3} ${y} L${x + w / 2} ${y - h * 0.7} L${x + w + 3} ${y} Z" fill="${roof}" stroke="#4a3418" stroke-width="2"/></g>`;

const tree = (x, y, s = 1, dark = false) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="6" width="6" height="14" fill="#3b2a18"/><path d="M0 -26 L16 2 L8 2 L20 16 L-20 16 L-8 2 L-16 2 Z" fill="${dark ? '#1f3324' : '#2f4a2c'}" stroke="#14220f" stroke-width="1.5"/></g>`;

// ---------- Karte 1: Morhaven ----------
function morhavenMap() {
  let houses = '';
  const districts = [
    [520, 380, 300, 200],
    [260, 380, 180, 200],
    [480, 130, 330, 140],
    [640, 590, 260, 170],
    [300, 620, 230, 150],
  ];
  for (const [dx, dy, dw, dh] of districts)
    for (let i = 0; i < 14; i += 1) {
      const x = dx + rnd() * dw;
      const y = dy + rnd() * dh;
      houses += house(x, y, 22 + rnd() * 16, 16 + rnd() * 10, rnd() > 0.5 ? '#8a3b22' : '#5a4632');
    }
  return svg(`${DEFS}
<rect width="1500" height="1000" fill="#e7d6ae"/><rect width="1500" height="1000" filter="url(#papier)"/>
<path d="M1120 1000 C1110 860 1190 760 1180 620 C1170 520 1260 450 1500 420 L1500 1000 Z" fill="#7d9aa0" filter="url(#rau)"/>
<path d="M1120 1000 C1110 860 1190 760 1180 620 C1170 520 1260 450 1500 420 L1500 1000 Z" fill="url(#wellen)"/>
<path d="M830 0 C810 140 870 260 840 380 C810 500 900 560 1000 600 C1080 630 1140 640 1185 640" fill="none" stroke="#7d9aa0" stroke-width="34" stroke-linecap="round" filter="url(#rau)"/>
<path d="M200 500 C190 300 330 150 560 120 C760 95 930 160 1000 300 C1060 420 1060 620 980 760 C880 900 600 930 420 880 C260 830 205 700 200 500 Z" fill="none" stroke="#5b4a36" stroke-width="16" stroke-dasharray="36 10"/>
<g stroke="#a88a5c" stroke-width="12" fill="none" stroke-linecap="round"><path d="M40 550 L150 550 L630 500 L900 680 L1230 620"/><path d="M630 500 L570 240 L340 300"/><path d="M630 500 L780 320"/><path d="M630 500 L750 820"/></g>
${houses}
<g transform="translate(570 240)"><rect x="-55" y="-40" width="110" height="80" fill="#efe3c4" stroke="#4a3418" stroke-width="3"/><path d="M-60 -40 L0 -105 L60 -40 Z" fill="#c9a24a" stroke="#4a3418" stroke-width="3"/><circle cy="-5" r="16" fill="#f4d47a" stroke="#4a3418" stroke-width="2"/></g>
<g transform="translate(330 300)"><rect x="-22" y="-120" width="44" height="160" fill="#6e6a78" stroke="#2a2630" stroke-width="3"/><path d="M-30 -120 L0 -175 L30 -120 Z" fill="#3f3a52" stroke="#2a2630" stroke-width="3"/><circle cy="-80" r="6" fill="#f4d47a"/></g>
<g transform="translate(780 320)"><rect x="-60" y="-35" width="120" height="70" fill="#d9c49a" stroke="#4a3418" stroke-width="3"/><path d="M-66 -35 L0 -80 L66 -35 Z" fill="#1f3a6e" stroke="#4a3418" stroke-width="3"/></g>
<g transform="translate(150 550)"><rect x="-34" y="-50" width="68" height="100" fill="#8d7a5a" stroke="#3b2a18" stroke-width="3"/><path d="M-14 50 L-14 5 A14 14 0 0 1 14 5 L14 50 Z" fill="#2a1d10"/></g>
<g transform="translate(1230 620)" stroke="#3b2a18" stroke-width="3"><path d="M-80 0 L80 0" stroke-width="8"/><path d="M-40 -10 L-40 -90 M30 -10 L30 -70" /><path d="M-40 -90 L-5 -40 L-40 -40 Z M30 -70 L60 -30 L30 -30 Z" fill="#efe3c4"/><path d="M-70 -10 Q0 30 70 -10 Z" fill="#5a3a1e"/></g>
<circle cx="900" cy="680" r="26" fill="#5a3a1e" stroke="#3b2a18" stroke-width="3"/><circle cx="750" cy="820" r="16" fill="#2a1d10" stroke="#3b2a18" stroke-width="3"/>
<text x="1310" y="880" font-family="serif" font-style="italic" font-size="40" fill="#2f4a56" text-anchor="middle">Graue See</text>
<text x="750" y="975" font-family="serif" font-size="46" fill="#4a3418" text-anchor="middle" letter-spacing="8">MORHAVEN</text>
${compass(1380, 140)}${frame()}`);
}

// ---------- Karte 2: Nebelwald ----------
function forestMap() {
  let trees = '';
  for (let i = 0; i < 420; i += 1) {
    const x = 40 + rnd() * 1420;
    const y = 40 + rnd() * 920;
    const nearRavine = Math.abs(x - (760 + (y - 500) * 0.25)) < 70;
    const clearing = [
      [375, 400, 120],
      [675, 700, 130],
      [1275, 220, 150],
      [120, 800, 110],
      [870, 450, 80],
      [1125, 780, 90],
    ].some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r);
    const label = (y > 900 && x > 40 && x < 640) || (x > 1290 && y > 740);
    if (!nearRavine && !clearing && !label) trees += tree(x, y, 0.8 + rnd() * 0.7, rnd() > 0.6);
  }
  let mist = '';
  for (let i = 0; i < 9; i += 1)
    mist += `<ellipse cx="${rnd() * 1500}" cy="${rnd() * 1000}" rx="${180 + rnd() * 220}" ry="${30 + rnd() * 30}" fill="#eef0ea" fill-opacity="0.28"/>`;
  return svg(`${DEFS}
<rect width="1500" height="1000" fill="#c9cfa8"/><rect width="1500" height="1000" filter="url(#papier)"/>
<path d="M640 0 C700 200 650 330 760 500 C860 650 800 820 900 1000" fill="none" stroke="#1c1814" stroke-width="58" filter="url(#rau)"/>
<path d="M640 0 C700 200 650 330 760 500 C860 650 800 820 900 1000" fill="none" stroke="#3a3128" stroke-width="22" filter="url(#rau)"/>
<g transform="translate(870 450) rotate(-12)"><rect x="-130" y="-14" width="260" height="28" fill="#7a5a36" stroke="#3b2a18" stroke-width="3"/><path d="M-120 -14 V14 M-80 -14 V14 M-40 -14 V14 M0 -14 V14 M40 -14 V14 M80 -14 V14 M120 -14 V14" stroke="#3b2a18" stroke-width="2"/><path d="M-130 -18 Q0 -40 130 -18" fill="none" stroke="#3b2a18" stroke-width="2"/></g>
<path d="M120 1000 C160 860 300 720 375 400 M375 400 C520 520 600 620 675 700 M675 700 C760 560 800 500 870 450 M870 450 C1000 380 1150 300 1275 220" fill="none" stroke="#a88a5c" stroke-width="9" stroke-dasharray="18 10" stroke-linecap="round"/>
${trees}
<g transform="translate(375 400)"><rect x="-40" y="-20" width="80" height="48" fill="#6b5640" stroke="#2a1d10" stroke-width="3"/><path d="M-50 -20 L0 -70 L50 -20 Z" fill="#4f5a2a" stroke="#2a1d10" stroke-width="3"/><path d="M22 -55 V-85" stroke="#2a1d10" stroke-width="8"/><ellipse cx="34" cy="-104" rx="18" ry="10" fill="#b6c6a0" fill-opacity="0.7"/></g>
<g transform="translate(675 700)" fill="#9a9a90" stroke="#3a3a34" stroke-width="3">${Array.from(
    { length: 9 },
    (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return `<rect x="${Math.cos(a) * 80 - 9}" y="${Math.sin(a) * 50 - 28}" width="18" height="38" rx="4"/>`;
    },
  ).join('')}<circle r="14" fill="#d8e6b0"/></g>
<g transform="translate(1275 220)" fill="#a7a28f" stroke="#3a3a34" stroke-width="3"><path d="M-110 60 V-40 L-80 -40 V60 Z"/><path d="M-40 60 V-90 A40 40 0 0 1 40 -90 V60 L20 60 V-70 A20 20 0 0 0 -20 -70 V60 Z"/><path d="M80 60 V-10 L110 -30 V60 Z"/><circle cy="-112" r="10" fill="#cfe0ff" stroke="#7f9be0"/><path d="M-140 70 H140" stroke-width="5"/></g>
<g transform="translate(1125 780)"><path d="M-70 40 Q-60 -40 0 -50 Q60 -40 70 40 Z" fill="#3b3a36" stroke="#1c1b18" stroke-width="3"/><path d="M-30 40 Q-25 0 0 -8 Q25 0 30 40 Z" fill="#0d0c0a"/></g>
<g transform="translate(120 800)" stroke="#3b2a18" stroke-width="3"><path d="M-20 40 V-30" stroke-width="7"/><rect x="-60" y="-50" width="80" height="34" fill="#d9c49a"/></g>
${mist}
<text x="340" y="975" font-family="serif" font-size="46" fill="#26301c" text-anchor="middle" letter-spacing="8">DER NEBELWALD</text>
<text x="780" y="300" font-family="serif" font-style="italic" font-size="28" fill="#1c1814" transform="rotate(68 780 300)">Schwarzklamm</text>
${compass(1380, 860)}${frame()}`);
}

// ---------- Karte 3: Sternenfeste ----------
function fortressMap() {
  const star = (cx, cy, r1, r2, n = 8) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? r2 : r1;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    }).join(' ');
  let stars = '';
  for (let i = 0; i < 160; i += 1)
    stars += `<circle cx="${rnd() * 1500}" cy="${rnd() * 1000}" r="${0.6 + rnd() * 1.8}" fill="#e8d9a8" fill-opacity="${0.4 + rnd() * 0.6}"/>`;
  return svg(`${DEFS}
<rect width="1500" height="1000" fill="#1b1a28"/>${stars}
<polygon points="${star(750, 520, 470, 360)}" fill="#3a3648" stroke="#c9a24a" stroke-width="5"/>
<polygon points="${star(750, 520, 430, 330)}" fill="#2a2736" stroke="#6b6380" stroke-width="2"/>
<g fill="#4a4560" stroke="#c9a24a" stroke-width="3">
<rect x="650" y="580" width="200" height="140" rx="6"/>
<rect x="290" y="420" width="180" height="160" rx="6"/>
<rect x="1030" y="420" width="180" height="160" rx="6"/>
<circle cx="750" cy="350" r="85"/>
<circle cx="750" cy="120" r="55"/>
</g>
<g stroke="#c9a24a" stroke-width="10" stroke-linecap="round"><path d="M750 900 V720 M650 650 H470 M850 650 H1030 M750 580 V435 M750 265 V175"/></g>
<g fill="none" stroke="#e8d9a8" stroke-width="2" stroke-opacity="0.8"><circle cx="750" cy="350" r="60"/><polygon points="${star(750, 350, 55, 22, 6)}"/></g>
<path d="M715 330 L740 352 L728 372 L760 395" stroke="#ff8a5a" stroke-width="3" fill="none"/>
<g fill="#e8d9a8" fill-opacity="0.55"><rect x="680" y="610" width="10" height="80"/><rect x="810" y="610" width="10" height="80"/><rect x="745" y="600" width="10" height="100"/></g>
<g stroke="#e8d9a8" stroke-opacity="0.6" stroke-width="3">${Array.from({ length: 6 }, (_, i) => `<path d="M${310 + i * 26} 440 V560"/>`).join('')}</g>
<g fill="#e8d9a8" fill-opacity="0.5">${Array.from({ length: 8 }, (_, i) => `<rect x="${1050 + (i % 4) * 38}" y="${445 + Math.floor(i / 4) * 60}" width="26" height="40"/>`).join('')}</g>
<g transform="translate(750 905)"><rect x="-70" y="-30" width="140" height="60" fill="#4a4560" stroke="#c9a24a" stroke-width="4"/><path d="M-25 30 V0 A25 25 0 0 1 25 0 V30 Z" fill="#0e0d14"/></g>
<text x="70" y="90" font-family="serif" font-size="40" fill="#c9a24a" letter-spacing="8">DIE STERNENFESTE</text>
${frame().replaceAll('#4a3418', '#c9a24a')}`);
}

function coverImage() {
  let stars = '';
  for (let i = 0; i < 220; i += 1)
    stars += `<circle cx="${rnd() * 900}" cy="${rnd() * 700}" r="${0.5 + rnd() * 1.6}" fill="#f1e2b0" fill-opacity="${0.3 + rnd() * 0.7}"/>`;
  const crown = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI + (i / 6) * Math.PI;
    const x = 450 + Math.cos(a) * 170;
    const y = 330 + Math.sin(a) * 120;
    return `<path d="M${x} ${y - 22} L${x + 7} ${y - 4} L${x + 24} ${y} L${x + 7} ${y + 6} L${x} ${y + 24} L${x - 7} ${y + 6} L${x - 24} ${y} L${x - 7} ${y - 4} Z" fill="#f4d47a"/>`;
  }).join('');
  return svg(
    `<defs><linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0c1a"/><stop offset="0.65" stop-color="#2a2648"/><stop offset="1" stop-color="#5a3a4a"/></linearGradient><radialGradient id="glimmen" cx="50%" cy="45%" r="35%"><stop offset="0" stop-color="#f4d47a" stop-opacity="0.45"/><stop offset="1" stop-color="#f4d47a" stop-opacity="0"/></radialGradient></defs>
<rect width="900" height="1200" fill="url(#himmel)"/>${stars}<rect width="900" height="900" fill="url(#glimmen)"/>
${crown}
<circle cx="450" cy="470" r="120" fill="none" stroke="#f4d47a" stroke-width="5"/><circle cx="450" cy="470" r="96" fill="none" stroke="#f4d47a" stroke-width="2"/>
<path d="M450 370 L470 450 L550 470 L470 490 L450 570 L430 490 L350 470 L430 450 Z" fill="#f4d47a" fill-opacity="0.85"/>
<path d="M400 400 L440 460 L420 500 L480 560 L470 600" stroke="#c43a1f" stroke-width="5" fill="none"/>
<path d="M0 1200 V880 L120 800 L220 860 L330 720 L420 800 L450 640 L480 800 L570 720 L680 860 L780 790 L900 870 V1200 Z" fill="#14121c"/>
<path d="M410 800 V700 L430 680 V640 L450 610 L470 640 V680 L490 700 V800 Z" fill="#1f1c2c" stroke="#c9a24a" stroke-width="2"/>
<circle cx="450" cy="650" r="5" fill="#f4d47a"/>
<path d="M0 1010 C200 960 300 1060 450 1010 C600 960 700 1050 900 1000 V1200 H0 Z" fill="#0b0a10"/>`,
    900,
    1200,
  );
}

// ---------- Welt ----------
const A = { str: 'staerke', ges: 'geschick', ver: 'verstand', cha: 'ausstrahlung' };

const items = [
  [
    'schwert',
    'Langschwert',
    'Solide geschmiedete Klinge aus Morhavener Stahl.',
    'weapon',
    '🗡️',
    'common',
    3,
    15,
    {
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: A.str, amount: 1 }],
    },
  ],
  [
    'bogen',
    'Eibenbogen',
    'Leicht, leise und tödlich im Nebel.',
    'weapon',
    '🏹',
    'common',
    2,
    12,
    {
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: A.ges, amount: 1 }],
    },
  ],
  [
    'stab',
    'Stab des Grauen Turms',
    'Ein Eschenstab mit eingelassenem Mondstein. Bündelt Gedanken.',
    'weapon',
    '🪄',
    'uncommon',
    2,
    30,
    {
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: A.ver, amount: 1 }],
    },
  ],
  [
    'dolche',
    'Paar Wurfdolche',
    'Ausbalanciert. Kommen meistens zurück.',
    'weapon',
    '🔪',
    'common',
    1,
    8,
    { equippable: true, slot: 'hand' },
  ],
  [
    'streitkolben',
    'Sonnenkolben',
    'Geweihter Streitkolben des Ordens der Lichter.',
    'weapon',
    '🔨',
    'uncommon',
    3,
    25,
    {
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: A.cha, amount: 1 }],
    },
  ],
  [
    'kette',
    'Kettenhemd',
    'Schwer, laut, verlässlich.',
    'armor',
    '🛡️',
    'common',
    6,
    30,
    { equippable: true, slot: 'body' },
  ],
  [
    'leder',
    'Lederwams',
    'Geöltes Leder, beweglich.',
    'armor',
    '🧥',
    'common',
    2,
    10,
    { equippable: true, slot: 'body' },
  ],
  [
    'robe',
    'Sternenrobe',
    'Mit Silberfäden bestickt. Schimmert bei Gefahr.',
    'armor',
    '👘',
    'rare',
    1,
    60,
    {
      equippable: true,
      slot: 'body',
      effects: [{ kind: 'attribute', attributeId: A.ver, amount: 1 }],
    },
  ],
  [
    'helm',
    'Visierhelm',
    'Schützt den Kopf, nicht den Verstand.',
    'armor',
    '⛑️',
    'common',
    2,
    12,
    { equippable: true, slot: 'head' },
  ],
  [
    'amulett',
    'Mondamulett',
    'Wer es trägt, wird lieber angehört.',
    'treasure',
    '🌙',
    'rare',
    0,
    80,
    {
      equippable: true,
      slot: 'accessory',
      effects: [{ kind: 'attribute', attributeId: A.cha, amount: 1 }],
    },
  ],
  [
    'ring',
    'Ring der Füchsin',
    'Die Finger werden leicht und flink.',
    'treasure',
    '💍',
    'epic',
    0,
    120,
    {
      equippable: true,
      slot: 'accessory',
      effects: [{ kind: 'attribute', attributeId: A.ges, amount: 2 }],
    },
  ],
  [
    'heiltrank',
    'Heiltrank',
    'Rot, süß, prickelnd. Heilt 5 LP.',
    'consumable',
    '🧪',
    'common',
    0.5,
    10,
    { stackable: true, usable: true, consumeOnUse: true, effects: [{ kind: 'heal', amount: 5 }] },
  ],
  [
    'grosser-heiltrank',
    'Großer Heiltrank',
    'Goldener Trank aus dem Tempel. Heilt 12 LP.',
    'consumable',
    '⚗️',
    'uncommon',
    0.5,
    30,
    { stackable: true, usable: true, consumeOnUse: true, effects: [{ kind: 'heal', amount: 12 }] },
  ],
  [
    'nachtschatten',
    'Nachtschattenwein',
    'Macht kühn – und kostet 3 LP.',
    'consumable',
    '🍷',
    'uncommon',
    1,
    15,
    {
      stackable: true,
      usable: true,
      consumeOnUse: true,
      effects: [
        { kind: 'damage', amount: 3 },
        { kind: 'attribute', attributeId: A.cha, amount: 1 },
      ],
    },
  ],
  [
    'eulenelixier',
    'Eulenelixier',
    'Ein Schluck, und die Welt wird klar. Dauerhaft +1 Verstand.',
    'consumable',
    '🦉',
    'epic',
    0.2,
    200,
    {
      usable: true,
      consumeOnUse: true,
      effects: [{ kind: 'attribute', attributeId: A.ver, amount: 1 }],
    },
  ],
  [
    'goldbeutel',
    'Prall gefüllter Beutel',
    'Klimpert. Beim Öffnen: 25 Kronen.',
    'treasure',
    '💰',
    'uncommon',
    0.5,
    25,
    { usable: true, consumeOnUse: true, effects: [{ kind: 'gold', amount: 25 }] },
  ],
  [
    'fackel',
    'Fackel',
    'Brennt etwa eine Stunde.',
    'tool',
    '🔥',
    'common',
    0.5,
    1,
    { stackable: true },
  ],
  [
    'seil',
    'Hanfseil (15 m)',
    'Unverzichtbar an der Schwarzklamm.',
    'tool',
    '🪢',
    'common',
    2,
    3,
    {},
  ],
  [
    'dietrich',
    'Dietrichset',
    'Für Schlösser, die nicht gefragt werden wollen.',
    'tool',
    '🗝️',
    'common',
    0.2,
    20,
    {},
  ],
  [
    'kreide',
    'Runenkreide',
    'Zeichnet leuchtende Linien, die nur Zauberkundige lesen.',
    'tool',
    '🖍️',
    'uncommon',
    0.1,
    15,
    { stackable: true },
  ],
  [
    'splitter',
    'Sternensplitter',
    'Ein warmes, pulsierendes Bruchstück des Siegels. Es summt, wenn Lügen fallen.',
    'quest',
    '✴️',
    'legendary',
    0,
    0,
    {},
  ],
  [
    'siegelschluessel',
    'Schlüssel der Feste',
    'Kalter Silberschlüssel mit einem Sternmuster im Bart.',
    'key',
    '🔑',
    'rare',
    0,
    0,
    {},
  ],
  [
    'brief',
    'Versiegelter Brief',
    'Wachssiegel mit einem Turm. Adressiert an „K.“',
    'quest',
    '✉️',
    'uncommon',
    0,
    0,
    {},
  ],
  [
    'wolfsfell',
    'Silberwolfsfell',
    'Wertvoll bei jedem Kürschner.',
    'treasure',
    '🐺',
    'rare',
    4,
    90,
    {},
  ],
  [
    'karte',
    'Wegekarte des Nebelwalds',
    'Von der Hexe gezeichnet, mit Warnungen am Rand.',
    'misc',
    '🗺️',
    'uncommon',
    0,
    0,
    {},
  ],
].map(([id, name, description, category, icon, rarity, weight, value, extra]) => ({
  id,
  name,
  description,
  category,
  icon,
  rarity,
  weight,
  value,
  stackable: false,
  equippable: false,
  usable: false,
  consumeOnUse: false,
  effects: [],
  gmNotes: '',
  ...extra,
}));
items.find((item) => item.id === 'splitter').gmNotes =
  'Summt, wenn in Hörweite gelogen wird – gib dem Träger dann einen Hinweis per Flüsternachricht.';
items.find((item) => item.id === 'brief').gmNotes =
  'Inhalt: „K. – der Splitter muss bis Neumond im Tunnel sein. Niemand darf vom Turm erfahren. – V.“ (V. = Kanzler Varrek)';

const stack = (itemId, quantity = 1) => ({ itemId, quantity });

const characterTemplates = [
  {
    id: 'tpl_brannka',
    name: 'Brannka Eisenfaust',
    concept: 'Söldnerin aus den Nordmarken',
    description:
      'Breite Schultern, geflochtenes Kupferhaar, eine Narbe über dem Kinn. Brannka hat in drei Kriegen gekämpft und will nie wieder in einem verlieren.',
    portrait: '🪓',
    color: '#a8321f',
    attributes: { staerke: 4, geschick: 2, verstand: 1, ausstrahlung: 2 },
    maxHp: 16,
    gold: 15,
    inventorySlots: 10,
    startingItems: [stack('schwert'), stack('kette'), stack('helm'), stack('heiltrank', 2)],
    abilities: [
      {
        name: 'Schildwall',
        description:
          'Einmal pro Akt: Ein Treffer, der eine Gefährtin treffen würde, trifft stattdessen dich – halber Schaden.',
      },
      { name: 'Schlachtruf', description: '+2 auf die nächste Stärke-Probe der ganzen Gruppe.' },
    ],
    secret:
      'Du hast Kanzler Varrek vor Jahren als Leibwächterin gedient – und gesehen, wie er nachts mit Schatten sprach. Du hast geschwiegen, weil er dich gut bezahlte.',
    gmNotes:
      'Ihr Geheimnis ist der Schlüssel für Akt III. Belohne, wenn sie es freiwillig teilt (Ruf +1).',
  },
  {
    id: 'tpl_liriel',
    name: 'Liriel Dornblatt',
    concept: 'Waldläuferin der Kinder des Nebels',
    description: 'Halb-Elfe mit moosgrünem Mantel. Sie spricht wenig, hört alles und hasst Städte.',
    portrait: '🏹',
    color: '#4f7a3a',
    attributes: { staerke: 2, geschick: 4, verstand: 2, ausstrahlung: 1 },
    maxHp: 12,
    gold: 8,
    inventorySlots: 9,
    startingItems: [stack('bogen'), stack('leder'), stack('seil'), stack('fackel', 3)],
    abilities: [
      {
        name: 'Spurenleserin',
        description:
          'Im Nebelwald findest du immer den Weg zurück. Ein verborgener Ort pro Akt wird dir sofort gezeigt.',
      },
      {
        name: 'Tierzunge',
        description: 'Du kannst einfache Botschaften mit Wildtieren austauschen.',
      },
    ],
    secret:
      'Die Druidin Aelwen ist deine Mutter. Sie hat dich als Kind fortgeschickt – du weißt nicht, warum.',
    gmNotes:
      'Begegnung mit Aelwen in Akt II emotional ausspielen. Aelwen schickte sie weg, um sie vor dem Dämmerhof zu verstecken.',
  },
  {
    id: 'tpl_ostwin',
    name: 'Ostwin vom Grauen Turm',
    concept: 'Junger Magier, durchgefallen in der Prüfung',
    description:
      'Tintenfinger, zu große Robe, zu viele Bücher. Ostwin ist klüger als alle im Raum und weiß es leider.',
    portrait: '🔮',
    color: '#5a4fa0',
    attributes: { staerke: 1, geschick: 1, verstand: 4, ausstrahlung: 2 },
    maxHp: 9,
    gold: 20,
    inventorySlots: 8,
    startingItems: [stack('stab'), stack('kreide', 3), stack('heiltrank')],
    abilities: [
      {
        name: 'Funkenschlag',
        description:
          'Verstand-Probe: Ein greller Blitz blendet alle Gegner in der Nähe für eine Runde.',
      },
      {
        name: 'Runenkunde',
        description: 'Du kannst alte Inschriften entziffern – auch die in Ael’Dur.',
      },
    ],
    secret:
      'Ysoldes verschwundene Lehrlingin Pim ist deine Schwester. Du hast ihr den verbotenen Folianten zugesteckt, der sie in die Kanalisation lockte.',
    gmNotes:
      'Schuldgefühl gegenüber Pim – Nebenquest „Die verschwundene Lehrlingin“ wird persönlich.',
  },
  {
    id: 'tpl_mira',
    name: 'Mira „Elster“ Fennick',
    concept: 'Diebin mit Prinzipien',
    description:
      'Schnelle Hände, schnelleres Mundwerk. Mira stiehlt nur von denen, die es verdienen – sagt sie.',
    portrait: '🃏',
    color: '#2c4f73',
    attributes: { staerke: 1, geschick: 3, verstand: 2, ausstrahlung: 3 },
    maxHp: 10,
    gold: 30,
    inventorySlots: 10,
    startingItems: [stack('dolche'), stack('leder'), stack('dietrich'), stack('nachtschatten')],
    abilities: [
      {
        name: 'Schatten',
        description:
          'Solange du dich nicht bewegst, bemerkt dich niemand, der nicht gezielt sucht.',
      },
      {
        name: 'Hehlerkontakte',
        description: 'In jeder Stadt kennst du jemanden, der jemanden kennt.',
      },
    ],
    secret: 'Kesk, der Dieb des Splitters, war dein Lehrmeister. Du schuldest ihm dein Leben.',
    gmNotes:
      'Konflikt in Akt I: Kesk ausliefern oder laufen lassen? Abstimmung „Kesks Schicksal“ verwenden.',
  },
  {
    id: 'tpl_halvard',
    name: 'Bruder Halvard',
    concept: 'Wanderpriester des Ordens der Lichter',
    description:
      'Ein freundlicher Bär von einem Mann mit Laterne am Gürtel. Glaubt an das Gute in jedem – bis zum Beweis des Gegenteils.',
    portrait: '☀️',
    color: '#c08a2a',
    attributes: { staerke: 3, geschick: 1, verstand: 2, ausstrahlung: 3 },
    maxHp: 13,
    gold: 5,
    inventorySlots: 9,
    startingItems: [
      stack('streitkolben'),
      stack('kette'),
      stack('grosser-heiltrank'),
      stack('fackel', 2),
    ],
    abilities: [
      {
        name: 'Handauflegen',
        description:
          'Einmal pro Szene: Heile eine Gefährtin um 4 LP (die Spielleitung trägt es ein).',
      },
      {
        name: 'Licht der Wahrheit',
        description:
          'Ausstrahlung-Probe: Ein NPC muss eine direkte Frage wahrheitsgemäß beantworten.',
      },
    ],
    secret:
      'Die Hohepriesterin hat dir befohlen, den Splitter heimlich in den Tempel zu bringen, nicht zum Rat. Sie traut dem Kanzler nicht.',
    gmNotes:
      'Treibt Spannung zwischen Rat und Tempel. Licht der Wahrheit + Splitter enttarnt Varrek in Akt III.',
  },
];

const npcs = [
  {
    id: 'npc_gunda',
    name: 'Gunda Rostanker',
    portrait: '🍺',
    color: '#8a5a2a',
    description: 'Wirtin des „Rostigen Ankers“, ehemalige Schmugglerin, Arme wie Fässer.',
    personality:
      'Laut, herzlich, misstrauisch gegenüber Uniformen. Spricht in Seemannsflüchen und nennt jeden „Kleines“.',
    goals: 'Ihre Taverne halten, die Ratten im Keller loswerden, ihre Stammgäste schützen.',
    secrets:
      'Sie hat Kesk in der Nacht des Diebstahls durch den Keller in die Kanalisation gelassen – gegen eine Flasche Elfenbrand.',
    mapId: 'map_morhaven',
    locationId: 'loc_anker',
    hiddenAtStart: false,
    autoReply: true,
    gmNotes:
      'Gibt die Nebenquest „Ratten im Keller“. Verrät Kesk nur bei Ausstrahlung-Probe gegen 14 oder für Gold.',
  },
  {
    id: 'npc_selveth',
    name: 'Hohepriesterin Selveth',
    portrait: '🕯️',
    color: '#c9a24a',
    description:
      'Hüterin des Tempels der Lichter. Grau, aufrecht, mit Augen, die zu viel gesehen haben.',
    personality:
      'Ruhig, förmlich, spricht in Gleichnissen. Duldet keine Respektlosigkeit gegenüber dem Licht.',
    goals: 'Den Splitter in den Tempel holen; den Rat und besonders den Kanzler kontrollieren.',
    secrets: 'Sie weiß, dass das Siegel bricht, und hat es dem Rat seit einem Jahr verschwiegen.',
    mapId: 'map_morhaven',
    locationId: 'loc_tempel',
    hiddenAtStart: false,
    autoReply: false,
    gmNotes: 'Auftraggeberin der Hauptquest in Akt I (gemeinsam mit dem Rat).',
  },
  {
    id: 'npc_ysolde',
    name: 'Magistra Ysolde',
    portrait: '🧙‍♀️',
    color: '#5a4fa0',
    description: 'Herrin des Grauen Turms, scharfzüngig und ungeduldig.',
    personality:
      'Sarkastisch, brillant, hält Nicht-Magier für niedliche Haustiere. Sorgt sich insgeheim sehr um ihre Lehrlinge.',
    goals: 'Ihre Lehrlingin Pim wiederfinden; die Runen von Ael’Dur studieren.',
    secrets: 'Sie hat Ostwin absichtlich durchfallen lassen, weil sie seine Neugier fürchtet.',
    mapId: 'map_morhaven',
    locationId: 'loc_turm',
    hiddenAtStart: false,
    autoReply: true,
    gmNotes: 'Nebenquest „Die verschwundene Lehrlingin“. Belohnt mit Sternenrobe.',
  },
  {
    id: 'npc_kesk',
    name: 'Kesk die Kanalratte',
    portrait: '🐀',
    color: '#5c5c50',
    description: 'Hagerer, alter Meisterdieb mit Silberzahn. Riecht nach Kanal.',
    personality:
      'Nervös, schlau, feilscht um alles. Wird plötzlich ernst, wenn es um den Splitter geht.',
    goals: 'Überleben. Den Auftraggeber nicht verraten – aus Angst.',
    secrets:
      'Er wurde von Kanzler Varrek bezahlt (Brief mit Turmsiegel). Er hält Pim in seinem Versteck fest, weil sie ihn gesehen hat.',
    mapId: 'map_morhaven',
    locationId: 'loc_kanal',
    hiddenAtStart: true,
    autoReply: true,
    gmNotes: 'Kampf vermeiden lohnt sich: Er gibt den Brief heraus, wenn man ihm Flucht anbietet.',
  },
  {
    id: 'npc_varrek',
    name: 'Kanzler Varrek',
    portrait: '🎭',
    color: '#2a2630',
    description: 'Erster Kanzler des Rates von Morhaven. Tadellos gekleidet, tadellos höflich.',
    personality:
      'Glatt, charmant, hilfsbereit, lobt die Helden übermäßig. Lässt niemals Ungeduld erkennen.',
    goals:
      'Offiziell: Ordnung und Sicherheit. Wirklich: das Siegel brechen, damit der Dämmerkönig ihn zum Statthalter macht.',
    secrets:
      'Er steht im Bund mit dem Dämmerkönig. Er hat Kesk den Diebstahl befohlen. Er wird in Akt III die Siegelkammer verraten.',
    mapId: 'map_morhaven',
    locationId: 'loc_rat',
    hiddenAtStart: false,
    autoReply: true,
    gmNotes:
      'Der verborgene Gegenspieler. Lass ihn hilfreich wirken. Wenn der Splitter in seiner Nähe summt, darf der Träger es merken.',
  },
  {
    id: 'npc_morgrane',
    name: 'Mutter Morgrane',
    portrait: '🧹',
    color: '#4f5a2a',
    description: 'Hexe der Moorkate, uralt, mit einer Krähe auf der Schulter.',
    personality: 'Kichernd, rätselhaft, verlangt für alles einen Preis. Hält Wort – wörtlich.',
    goals: 'Seltene Dinge sammeln (eine Erinnerung, einen Namen, ein Lachen).',
    secrets:
      'Sie kennt den wahren Namen des Dämmerkönigs: „Aurel“. Er war einst der Sternenwächter selbst.',
    mapId: 'map_nebelwald',
    locationId: 'loc_kate',
    hiddenAtStart: false,
    autoReply: true,
    gmNotes: 'Nebenquest „Der Handel der Hexe“. Ihr Preis ist immer ungewöhnlich, nie Gold.',
  },
  {
    id: 'npc_aelwen',
    name: 'Druidin Aelwen',
    portrait: '🌿',
    color: '#3a6a4a',
    description: 'Hüterin des Steinkreises, mit Augen grün wie Moos.',
    personality:
      'Sanft, müde, spricht vom Wald wie von einem Kind. Weicht persönlichen Fragen aus.',
    goals: 'Den Wald vor der Dämmerung schützen, ihre Tochter in Sicherheit wissen.',
    secrets:
      'Liriel ist ihre Tochter. Sie hat sie weggegeben, weil der Dämmerhof Kinder mit Elfenblut jagt.',
    mapId: 'map_nebelwald',
    locationId: 'loc_steinkreis',
    hiddenAtStart: false,
    autoReply: false,
    gmNotes: 'Öffnet den Weg nach Ael’Dur, wenn die Helden ihr den Splitter zeigen.',
  },
  {
    id: 'npc_daemmerkoenig',
    name: 'Der Dämmerkönig',
    portrait: '👑',
    color: '#1b1a28',
    description: 'Eine hohe Gestalt aus Schatten, mit einer Krone aus erloschenen Sternen.',
    personality:
      'Leise, traurig, unendlich geduldig. Bietet jedem das, was er sich am meisten wünscht.',
    goals: 'Frei sein. Die Sterne löschen, die ihn verraten haben.',
    secrets:
      'Wer ihn bei seinem wahren Namen „Aurel“ nennt, kann ihn zur Ruhe singen statt ihn zu bekämpfen.',
    mapId: 'map_feste',
    locationId: 'loc_siegelkammer',
    hiddenAtStart: true,
    autoReply: false,
    gmNotes: 'Endgegner oder tragische Figur – je nachdem, ob die Gruppe seinen Namen erfährt.',
  },
];

const loc = (id, name, description, x, y, icon, color, extra = {}) => ({
  id,
  name,
  description,
  x,
  y,
  icon,
  color,
  hiddenAtStart: false,
  gmNotes: '',
  connections: [],
  loot: [],
  ...extra,
});

const maps = [
  {
    id: 'map_morhaven',
    name: 'Morhaven, Stadt am Nebel',
    description:
      'Hafenstadt an der Grauen See, im Osten der Nebelwald. Hier wurde der Sternensplitter gestohlen.',
    imageUrl: morhavenMap(),
    aspect: 1.5,
    locations: [
      loc(
        'loc_tor',
        'Westtor',
        'Schwere Eichenflügel, gelangweilte Wachen. Der Weg in den Nebelwald beginnt hier.',
        10,
        55,
        '🚪',
        '#5a4632',
        { connections: ['loc_markt'], gmNotes: 'Ausgang nach Akt II.' },
      ),
      loc(
        'loc_markt',
        'Marktplatz',
        'Fischgeruch, Gaukler, Gerüchte. Am Brunnen hängt die Belohnung für den Splitter aus.',
        42,
        50,
        '⚖️',
        '#c08a2a',
        {
          connections: ['loc_tor', 'loc_tempel', 'loc_rat', 'loc_anker', 'loc_turm'],
          loot: [stack('goldbeutel')],
        },
      ),
      loc(
        'loc_tempel',
        'Tempel der Lichter',
        'Goldene Kuppel, ewige Flamme. Hier lag der Splitter auf dem Altar – bis vorgestern.',
        38,
        24,
        '⛪',
        '#c9a24a',
        {
          connections: ['loc_markt'],
          gmNotes: 'Spuren: Kratzer am Altar, Kanalgeruch, ein Silberzahn im Staub.',
          loot: [stack('grosser-heiltrank')],
        },
      ),
      loc(
        'loc_turm',
        'Der Graue Turm',
        'Turm der Magier. Seltsame Lichter im obersten Fenster.',
        22,
        30,
        '🗼',
        '#5a4fa0',
        { connections: ['loc_markt'] },
      ),
      loc(
        'loc_rat',
        'Ratshaus',
        'Blaue Dachziegel, ein Kanzler mit zu viel Zeit für Besucher.',
        52,
        32,
        '🏛️',
        '#1f3a6e',
        {
          connections: ['loc_markt'],
          gmNotes: 'Varrek empfängt die Helden hier, überschwänglich.',
        },
      ),
      loc(
        'loc_anker',
        'Zum Rostigen Anker',
        'Taverne am Kanal. Warme Suppe, kalte Blicke.',
        60,
        68,
        '🍺',
        '#8a5a2a',
        { connections: ['loc_markt', 'loc_hafen', 'loc_kanal'] },
      ),
      loc(
        'loc_hafen',
        'Hafen',
        'Möwen, Netze, Schmuggler. Ein Schiff liegt startbereit, ohne Flagge.',
        82,
        62,
        '⚓',
        '#2c4f73',
        { connections: ['loc_anker'] },
      ),
      loc(
        'loc_kanal',
        'Kanalisation',
        'Unter dem Anker: feuchte Tunnel, Rattengeraschel – und ein Versteck.',
        50,
        82,
        '🕳️',
        '#3b3a36',
        {
          hiddenAtStart: true,
          connections: ['loc_anker'],
          gmNotes: 'Kesks Versteck. Pim ist hier gefesselt. Brief des Kanzlers in seiner Truhe.',
          loot: [stack('brief'), stack('splitter'), stack('ring')],
        },
      ),
    ],
  },
  {
    id: 'map_nebelwald',
    name: 'Der Nebelwald',
    description:
      'Alter Wald zwischen Morhaven und den Ruinen von Ael’Dur. Die Schwarzklamm teilt ihn in zwei Hälften.',
    imageUrl: forestMap(),
    aspect: 1.5,
    locations: [
      loc(
        'loc_waldrand',
        'Waldrand',
        'Der letzte Wegweiser. Dahinter nur Nebel.',
        8,
        80,
        '🪧',
        '#7a5a36',
        { connections: ['loc_kate'] },
      ),
      loc(
        'loc_kate',
        'Moorkate',
        'Rauch aus einem schiefen Schornstein, eine Krähe auf dem Dach.',
        25,
        40,
        '🏚️',
        '#4f5a2a',
        { connections: ['loc_waldrand', 'loc_steinkreis'], loot: [stack('karte')] },
      ),
      loc(
        'loc_steinkreis',
        'Steinkreis',
        'Neun Steine, moosbedeckt, ein leises Summen in der Luft.',
        45,
        70,
        '🪨',
        '#3a6a4a',
        { connections: ['loc_kate', 'loc_bruecke'] },
      ),
      loc(
        'loc_bruecke',
        'Brücke über die Schwarzklamm',
        'Morsche Planken über einem Abgrund ohne Boden.',
        58,
        45,
        '🌉',
        '#3b2a18',
        {
          connections: ['loc_steinkreis', 'loc_ruinen'],
          gmNotes: 'QTE „Die Brücke bricht!“ – wer scheitert, verliert 3 LP oder einen Gegenstand.',
        },
      ),
      loc(
        'loc_hoehle',
        'Wolfshöhle',
        'Silberne Augen in der Dunkelheit.',
        75,
        78,
        '🐺',
        '#3b3a36',
        {
          hiddenAtStart: true,
          connections: ['loc_bruecke'],
          loot: [stack('wolfsfell'), stack('eulenelixier')],
        },
      ),
      loc(
        'loc_ruinen',
        'Ruinen von Ael’Dur',
        'Zerbrochene Bögen, ein Tor aus Sternenlicht – verschlossen.',
        85,
        22,
        '🏛️',
        '#7f9be0',
        {
          connections: ['loc_bruecke'],
          linkedMapId: 'map_feste',
          gmNotes: 'Inschrift (Handout) lesen → Tor öffnet sich mit dem Splitter.',
        },
      ),
    ],
  },
  {
    id: 'map_feste',
    name: 'Die Sternenfeste',
    description: 'Eine Festung zwischen den Sternen, erbaut, um den Dämmerkönig zu bannen.',
    imageUrl: fortressMap(),
    aspect: 1.5,
    locations: [
      loc(
        'loc_aussentor',
        'Äußeres Tor',
        'Silberne Flügel, verziert mit Sternbildern.',
        50,
        90,
        '🚪',
        '#c9a24a',
        { connections: ['loc_spiegel'] },
      ),
      loc(
        'loc_spiegel',
        'Halle der Spiegel',
        'Jeder Spiegel zeigt eine andere Zukunft.',
        50,
        65,
        '🪞',
        '#7f9be0',
        {
          connections: ['loc_aussentor', 'loc_bibliothek', 'loc_wache', 'loc_siegelkammer'],
          gmNotes: 'Abstimmung „Welchen Spiegel?“ – jede Option eine Vision.',
        },
      ),
      loc(
        'loc_bibliothek',
        'Sternenbibliothek',
        'Bücher, deren Seiten aus Nachthimmel bestehen.',
        25,
        50,
        '📚',
        '#5a4fa0',
        {
          connections: ['loc_spiegel'],
          gmNotes: 'Hier steht Aurels Geschichte – Hinweis auf den wahren Namen.',
        },
      ),
      loc(
        'loc_wache',
        'Verlassene Wachstube',
        'Rüstungen ohne Träger, die sich manchmal bewegen.',
        75,
        50,
        '⚔️',
        '#6b6380',
        {
          connections: ['loc_spiegel'],
          loot: [stack('siegelschluessel'), stack('grosser-heiltrank', 2)],
        },
      ),
      loc(
        'loc_siegelkammer',
        'Siegelkammer',
        'Ein Stern aus Licht, durchzogen von einem glühenden Riss.',
        50,
        35,
        '✴️',
        '#c43a1f',
        {
          connections: ['loc_spiegel', 'loc_sternwarte'],
          gmNotes: 'Finale. QTE-Sequenz „Runen nachzeichnen“ zum Erneuern des Siegels.',
        },
      ),
      loc(
        'loc_sternwarte',
        'Sternwarte',
        'Die Spitze der Feste. Von hier sieht man alle Welten.',
        50,
        12,
        '🔭',
        '#e8d9a8',
        {
          hiddenAtStart: true,
          connections: ['loc_siegelkammer'],
          gmNotes: 'Nur für den Epilog oder ein geheimes Ende.',
        },
      ),
    ],
  },
];

const handouts = [
  {
    id: 'ho_prolog',
    title: 'Aushang am Marktbrunnen',
    text: 'BEKANNTMACHUNG DES RATES VON MORHAVEN\n\nIn der Nacht vor dem Neumond wurde aus dem Tempel der Lichter der Sternensplitter entwendet.\n\nWer ihn zurückbringt, erhält 100 Kronen aus der Stadtkasse und den Dank des Rates.\n\nHinweise an Kanzler Varrek im Ratshaus.\n\nDas Licht sieht alles.',
  },
  {
    id: 'ho_brief',
    title: 'Der Brief mit dem Turmsiegel',
    text: 'K. –\n\nder Splitter muss bis Neumond im Tunnel sein. Niemand darf vom Turm erfahren. Das Mädchen ist dein Problem.\n\nDie zweite Hälfte bei Übergabe.\n\n– V.',
  },
  {
    id: 'ho_inschrift',
    title: 'Inschrift am Tor von Ael’Dur',
    text: 'Ich wachte über die Sterne, bis die Sterne mich vergaßen.\nIch bin der Erste, der fiel, und der Letzte, der schläft.\nNenne mich, wie mich die Sterne nannten,\nund ich öffne dir – oder ich schließe mich für immer.',
  },
  {
    id: 'ho_epilog',
    title: 'Morgenröte über Morhaven',
    text: 'Als ihr aus dem Sternentor tretet, liegt der Nebel nur noch dünn über dem Wald.\n\nIn Morhaven läuten die Glocken. Ob für euch, für den Kanzler oder für die Ruhe, die zurückgekehrt ist – das werden die Lieder entscheiden.',
  },
];

const evt = (id, name, spec) => ({ id, name, spec });
const check = (attributeId, difficulty, prompt, extra = {}) => ({
  kind: 'check',
  prompt,
  attributeId,
  dice: '1d20',
  difficulty,
  hideDifficulty: false,
  durationSec: 45,
  ...extra,
});
const eventTemplates = [
  evt('evt_wohin', 'Abstimmung: Wohin zuerst?', {
    kind: 'poll',
    question: 'Wo sucht ihr zuerst nach dem Dieb?',
    options: ['Tempel der Lichter', 'Zum Rostigen Anker', 'Ratshaus', 'Hafen'],
    anonymous: false,
    durationSec: 45,
  }),
  evt('evt_kesk', 'Abstimmung: Kesks Schicksal', {
    kind: 'poll',
    question: 'Kesk liegt am Boden und fleht. Was tut ihr?',
    options: [
      'Der Stadtwache übergeben',
      'Laufen lassen – gegen den Brief',
      'Mitnehmen als Führer',
    ],
    anonymous: true,
    durationSec: 60,
  }),
  evt('evt_hexe', 'Abstimmung: Vertraut ihr der Hexe?', {
    kind: 'poll',
    question: 'Morgrane verlangt eine eurer Erinnerungen. Geht ihr den Handel ein?',
    options: ['Ja', 'Nein', 'Nachverhandeln'],
    anonymous: true,
    durationSec: 40,
  }),
  evt('evt_spiegel', 'Abstimmung: Welcher Spiegel?', {
    kind: 'poll',
    question: 'Drei Spiegel, drei Zukünfte. In welchen blickt ihr?',
    options: ['Der goldene: Ruhm', 'Der zersprungene: Wahrheit', 'Der schwarze: Macht'],
    anonymous: false,
    durationSec: 45,
  }),
  evt('evt_bruecke', 'QTE: Die Brücke bricht!', {
    kind: 'qte',
    prompt: 'Die Planken splittern unter euren Füßen – rennt!',
    mode: 'mash',
    durationSec: 8,
    goal: 30,
  }),
  evt('evt_pfeil', 'QTE: Pfeil aus dem Nebel', {
    kind: 'qte',
    prompt: 'Ein Zischen im Nebel – duckt euch, wenn das Signal kommt!',
    mode: 'reaction',
    durationSec: 10,
    goal: 1,
  }),
  evt('evt_runen', 'QTE: Runen nachzeichnen', {
    kind: 'qte',
    prompt: 'Zeichnet die Runen des Siegels in der richtigen Reihenfolge nach!',
    mode: 'sequence',
    durationSec: 15,
    goal: 6,
  }),
  evt('evt_ratten', 'QTE: Rattenflut', {
    kind: 'qte',
    prompt: 'Hunderte Ratten quellen aus dem Abfluss – tretet sie zurück!',
    mode: 'mash',
    durationSec: 10,
    goal: 35,
  }),
  evt('evt_staerke', 'Probe: Stärke', check(A.str, 12, 'Probe auf Stärke (1W20 + Stärke ≥ 12)')),
  evt(
    'evt_geschick',
    'Probe: Geschick',
    check(A.ges, 12, 'Probe auf Geschick (1W20 + Geschick ≥ 12)'),
  ),
  evt(
    'evt_verstand',
    'Probe: Verstand',
    check(A.ver, 12, 'Probe auf Verstand (1W20 + Verstand ≥ 12)'),
  ),
  evt(
    'evt_ausstrahlung',
    'Probe: Ausstrahlung',
    check(A.cha, 12, 'Probe auf Ausstrahlung (1W20 + Ausstrahlung ≥ 12)'),
  ),
  evt(
    'evt_luege',
    'Probe: Die Lüge des Kanzlers',
    check(A.ver, 16, 'Etwas an Varreks Lächeln stimmt nicht … (verdeckte Schwierigkeit)', {
      hideDifficulty: true,
    }),
  ),
  evt(
    'evt_schloss',
    'Probe: Truhe knacken',
    check(A.ges, 14, 'Das Schloss der Truhe ist alt, aber gut.'),
  ),
  evt('evt_einsturz', 'Countdown: Die Feste stürzt ein', {
    kind: 'timer',
    label: 'Die Sternenfeste zerfällt – ihr habt eine Minute!',
    durationSec: 60,
  }),
  evt('evt_beratung', 'Countdown: Beratung', {
    kind: 'timer',
    label: 'Zwei Minuten, dann kommen die Wachen.',
    durationSec: 120,
  }),
];

const objective = (id, text, extra = {}) => ({
  id,
  text,
  hidden: false,
  optional: false,
  ...extra,
});
const quests = [
  {
    id: 'q_splitter',
    title: 'Der gestohlene Splitter',
    description:
      'Aus dem Tempel der Lichter wurde der Sternensplitter gestohlen. Ohne ihn bricht das Siegel. Findet den Dieb.',
    main: true,
    giverNpcId: 'npc_selveth',
    objectives: [
      objective('o1', 'Untersucht den Altar im Tempel der Lichter'),
      objective('o2', 'Hört euch im Rostigen Anker um'),
      objective('o3', 'Folgt der Spur in die Kanalisation', { hidden: true }),
      objective('o4', 'Stellt den Dieb und holt den Splitter zurück'),
      objective('o5', 'Findet heraus, wer den Diebstahl in Auftrag gab', {
        hidden: true,
        optional: true,
      }),
    ],
    rewardItems: [stack('goldbeutel', 2)],
    rewardGold: 50,
    rewardText: '100 Kronen vom Rat und die Gunst des Tempels',
    gmNotes:
      'Spur: Silberzahn im Tempel → Gunda → Kanalisation. Der Brief (o5) kippt die Stimmung gegen Varrek.',
  },
  {
    id: 'q_ratten',
    title: 'Ratten im Keller',
    description:
      'Gunda klagt über Ratten im Keller des Rostigen Ankers. Aber sind es wirklich nur Ratten?',
    main: false,
    giverNpcId: 'npc_gunda',
    objectives: [
      objective('r1', 'Steigt in den Keller des Ankers'),
      objective('r2', 'Vertreibt die Rattenflut'),
      objective('r3', 'Entdeckt den geheimen Durchgang', { hidden: true }),
    ],
    rewardItems: [stack('heiltrank', 3)],
    rewardGold: 10,
    rewardText: 'Freie Kost und Logis – und drei Heiltränke',
    gmNotes: 'QTE „Rattenflut“. Der Durchgang führt in die Kanalisation (Ort aufdecken!).',
  },
  {
    id: 'q_pim',
    title: 'Die verschwundene Lehrlingin',
    description:
      'Magistra Ysolde vermisst ihre Lehrlingin Pim. Zuletzt sah man sie mit einem verbotenen Folianten.',
    main: false,
    giverNpcId: 'npc_ysolde',
    objectives: [
      objective('p1', 'Durchsucht Pims Kammer im Grauen Turm'),
      objective('p2', 'Findet Pim'),
      objective('p3', 'Bringt Pim heil zurück'),
    ],
    rewardItems: [stack('robe')],
    rewardGold: 0,
    rewardText: 'Eine Sternenrobe aus Ysoldes Sammlung',
    gmNotes: 'Pim ist bei Kesk gefangen. Für Ostwin persönlich.',
  },
  {
    id: 'q_aeldur',
    title: 'Der Weg nach Ael’Dur',
    description:
      'Der Splitter allein reicht nicht. Das Siegel muss in der Sternenfeste erneuert werden – und der Weg führt durch den Nebelwald.',
    main: true,
    giverNpcId: 'npc_aelwen',
    objectives: [
      objective('a1', 'Findet die Druidin im Steinkreis'),
      objective('a2', 'Überquert die Schwarzklamm'),
      objective('a3', 'Entziffert die Inschrift am Tor von Ael’Dur'),
      objective('a4', 'Erfahrt den wahren Namen des Dämmerkönigs', {
        hidden: true,
        optional: true,
      }),
    ],
    rewardItems: [],
    rewardGold: 0,
    rewardText: 'Zugang zur Sternenfeste',
    gmNotes: 'Der wahre Name (Aurel) kommt von Morgrane oder aus der Bibliothek in Akt III.',
  },
  {
    id: 'q_hexe',
    title: 'Der Handel der Hexe',
    description: 'Mutter Morgrane bietet Hilfe an. Ihr Preis ist kein Gold.',
    main: false,
    giverNpcId: 'npc_morgrane',
    objectives: [
      objective('h1', 'Bringt Morgrane ein Silberwolfsfell', { optional: true }),
      objective('h2', 'Oder: Gebt ihr eine Erinnerung', { optional: true }),
      objective('h3', 'Erhaltet die Wegekarte'),
    ],
    rewardItems: [stack('karte'), stack('eulenelixier')],
    rewardGold: 0,
    rewardText: 'Eine Karte, ein Elixier – und vielleicht ein Name',
    gmNotes: 'Wer eine Erinnerung gibt, vergisst etwas Wichtiges (Spielerin wählt).',
  },
  {
    id: 'q_siegel',
    title: 'Das Siegel erneuern',
    description:
      'In der Siegelkammer der Sternenfeste muss der Splitter zurück in den Stern. Der Dämmerkönig wird es nicht zulassen.',
    main: true,
    objectives: [
      objective('s1', 'Erreicht die Siegelkammer'),
      objective('s2', 'Setzt den Splitter in den Stern'),
      objective('s3', 'Zeichnet die Runen nach, bevor die Dämmerung siegt'),
      objective('s4', 'Singt Aurel zur Ruhe, statt ihn zu bekämpfen', {
        hidden: true,
        optional: true,
      }),
    ],
    rewardItems: [stack('amulett')],
    rewardGold: 100,
    rewardText: 'Der Dank zweier Welten',
    gmNotes: 'Erreicht die Uhr „Dämmerung“ 8, bricht das Siegel: dunkles Ende.',
  },
  {
    id: 'q_verraeter',
    title: 'Ein Verräter im Rat',
    description: 'Jemand in Morhaven arbeitet für die Dämmerung.',
    main: false,
    objectives: [
      objective('v1', 'Findet Beweise gegen den Verräter', { hidden: true }),
      objective('v2', 'Stellt den Verräter zur Rede', { hidden: true }),
    ],
    rewardItems: [],
    rewardGold: 0,
    rewardText: 'Gerechtigkeit',
    gmNotes: 'Erst sichtbar schalten, wenn die Gruppe Varrek verdächtigt.',
  },
];

const stages = [
  {
    id: 'st_1',
    title: 'Der Dieb von Morhaven',
    intro:
      'Der Neumond steht bevor. In Morhaven flüstert man vom gestohlenen Sternensplitter, und am Marktbrunnen hängt ein Aushang des Rates.\n\nIhr seid aus verschiedenen Gründen in der Stadt. Heute Abend werdet ihr zu einer Gruppe.',
    mapId: 'map_morhaven',
    questIds: ['q_splitter', 'q_ratten', 'q_pim'],
    handoutId: 'ho_prolog',
    gmNotes:
      'Einstieg im Rostigen Anker. Abstimmung „Wohin zuerst?“. Varrek lädt die Gruppe ins Ratshaus (Probe „Lüge des Kanzlers“). Höhepunkt: Kesk in der Kanalisation, Abstimmung „Kesks Schicksal“.',
  },
  {
    id: 'st_2',
    title: 'Im Nebelwald',
    intro:
      'Hinter dem Westtor schließt sich der Nebel wie ein Vorhang. Der Splitter summt leise, als wüsste er den Weg.\n\nIrgendwo hinter der Schwarzklamm warten die Ruinen von Ael’Dur.',
    mapId: 'map_nebelwald',
    questIds: ['q_aeldur', 'q_hexe'],
    gmNotes:
      'Uhr „Dämmerung“ +1 pro längerer Rast. Pfeil-QTE beim Waldrand, Brücken-QTE an der Klamm. Aelwen/Liriel-Szene. Inschrift als Handout zeigen.',
  },
  {
    id: 'st_3',
    title: 'Die Sternenfeste',
    intro:
      'Das Tor aus Sternenlicht trägt euch an einen Ort zwischen den Welten. Über euch dreht sich ein Himmel ohne Mond.\n\nIrgendwo hier schläft der Dämmerkönig – und er schläft nicht mehr tief.',
    mapId: 'map_feste',
    questIds: ['q_siegel', 'q_verraeter'],
    gmNotes:
      'Varrek folgt der Gruppe heimlich. Spiegel-Abstimmung. Finale in der Siegelkammer: Runen-QTE, danach Countdown „Die Feste stürzt ein“.',
  },
  {
    id: 'st_4',
    title: 'Morgenröte',
    intro: 'Was bleibt, wenn die Sterne wieder schweigen?',
    questIds: [],
    handoutId: 'ho_epilog',
    gmNotes:
      'Belohnungen verteilen, offene Fäden auflösen, Geheimnisse aufdecken. Jede Figur erzählt einen Satz über ihre Zukunft.',
  },
];

const graphNodes = [
  {
    id: 'rat',
    label: 'Rat von Morhaven',
    icon: '🏛️',
    color: '#1f3a6e',
    description: 'Regiert die Stadt. Gespalten zwischen Händlern und Tempel.',
  },
  {
    id: 'orden',
    label: 'Orden der Lichter',
    icon: '☀️',
    color: '#c9a24a',
    description: 'Hütet das Siegel seit tausend Jahren.',
  },
  {
    id: 'nebelkinder',
    label: 'Kinder des Nebels',
    icon: '🌫️',
    color: '#4f7a3a',
    description: 'Waldvolk aus Elfen und Druiden.',
  },
  {
    id: 'daemmerhof',
    label: 'Der Dämmerhof',
    icon: '🌑',
    color: '#2a2630',
    description: 'Diener des Dämmerkönigs, verborgen in allen Ständen.',
  },
  {
    id: 'gruppe',
    label: 'Die Gefährten',
    icon: '⚔️',
    color: '#a8321f',
    description: 'Die Heldengruppe.',
  },
];

let relationId = 0;
const rel = (from, to, kind, label = '', secret = false, notes = '') => ({
  id: `rel_${(relationId += 1)}`,
  from,
  to,
  kind,
  label,
  notes,
  secret,
});
const relations = [
  ...characterTemplates.map((template) => rel(`tpl:${template.id}`, 'node:gruppe', 'member')),
  rel('tpl:tpl_halvard', 'node:orden', 'member', 'Wanderpriester'),
  rel('tpl:tpl_liriel', 'node:nebelkinder', 'member'),
  rel(
    'tpl:tpl_liriel',
    'npc:npc_aelwen',
    'knows',
    'Tochter',
    true,
    'Wissen beide nicht, ob die andere es weiß.',
  ),
  rel('tpl:tpl_ostwin', 'npc:npc_ysolde', 'conflict', 'durchgefallen'),
  rel('tpl:tpl_mira', 'npc:npc_kesk', 'knows', 'Lehrmeister', true),
  rel('tpl:tpl_brannka', 'npc:npc_varrek', 'knows', 'ehem. Leibwächterin', true),
  rel('tpl:tpl_halvard', 'npc:npc_selveth', 'ally', 'geheimer Auftrag', true),
  rel('npc:npc_selveth', 'node:orden', 'member', 'Hohepriesterin'),
  rel('npc:npc_varrek', 'node:rat', 'member', 'Kanzler'),
  rel('npc:npc_varrek', 'node:daemmerhof', 'member', 'Statthalter in spe', true),
  rel('npc:npc_varrek', 'npc:npc_kesk', 'owns', 'Auftraggeber', true),
  rel('npc:npc_selveth', 'npc:npc_varrek', 'conflict', 'Misstrauen'),
  rel('node:orden', 'node:rat', 'conflict', 'Machtfrage'),
  rel('npc:npc_ysolde', 'node:rat', 'knows', 'Beraterin'),
  rel('npc:npc_gunda', 'npc:npc_kesk', 'ally', 'Schmugglerfreunde', true),
  rel('npc:npc_aelwen', 'node:nebelkinder', 'member', 'Hüterin'),
  rel('npc:npc_morgrane', 'npc:npc_daemmerkoenig', 'knows', 'kennt den wahren Namen', true),
  rel('npc:npc_daemmerkoenig', 'node:daemmerhof', 'owns', 'Herrscher'),
  rel('node:nebelkinder', 'node:daemmerhof', 'conflict', 'Jagd auf Elfenblut'),
  rel('node:orden', 'item:splitter', 'owns', 'hütet'),
  rel('npc:npc_kesk', 'item:splitter', 'owns', 'gestohlen'),
  rel('npc:npc_kesk', 'item:brief', 'owns'),
  rel('npc:npc_kesk', 'loc:loc_kanal', 'knows', 'Versteck'),
  rel('npc:npc_daemmerkoenig', 'loc:loc_siegelkammer', 'knows', 'gebannt'),
];

const world = {
  schemaVersion: 1,
  id: 'world_siegel_der_sternenkrone',
  name: 'Das Siegel der Sternenkrone',
  description:
    'High-Fantasy-Abenteuer in drei Akten und einem Epilog: Ein gestohlener Sternensplitter, ein Wald voller Nebel und eine Festung zwischen den Welten. Beispielwelt, die zeigt, was die Engine kann: Akte mit Kartenwechsel, Haupt- und Nebenquests, KI-NPCs, geheime Uhren und alle Ereignisarten.',
  currencyName: 'Kronen',
  useHitPoints: true,
  rulesSummary:
    'Vier Eigenschaften (1–5): Stärke, Geschick, Verstand, Ausstrahlung.\nProbe: 1W20 + Eigenschaft. Erreicht oder übertrifft das Ergebnis die Schwierigkeit (meist 12), gelingt die Probe.\nLebenspunkte (LP) sinken bei Schaden; bei 0 LP ist eine Figur bewusstlos. Heiltränke helfen.\nAusgerüstete Gegenstände können Eigenschaften verbessern.\nJede Figur hat ein Geheimnis. Ihr entscheidet, wann ihr es teilt.',
  coverImageUrl: coverImage(),
  attributes: [
    { id: A.str, name: 'Stärke', short: 'STÄ', min: 0, max: 6, default: 2 },
    { id: A.ges, name: 'Geschick', short: 'GES', min: 0, max: 6, default: 2 },
    { id: A.ver, name: 'Verstand', short: 'VER', min: 0, max: 6, default: 2 },
    { id: A.cha, name: 'Ausstrahlung', short: 'AUS', min: 0, max: 6, default: 2 },
  ],
  trackers: [
    {
      id: 'daemmerung',
      name: 'Dämmerung',
      icon: '🌑',
      min: 0,
      max: 8,
      start: 1,
      public: false,
      clock: true,
      description:
        'Geheime Uhr der Spielleitung. Steigt bei langen Rasten, Fehlschlägen und Verrat. Bei 8 bricht das Siegel.',
    },
    {
      id: 'ruf',
      name: 'Ruf in Morhaven',
      icon: '🏛️',
      min: -3,
      max: 5,
      start: 0,
      public: true,
      clock: false,
      description: 'Wie die Stadt über die Gefährten denkt.',
    },
    {
      id: 'neumond',
      name: 'Nächte bis Neumond',
      icon: '🌒',
      min: 0,
      max: 3,
      start: 3,
      public: true,
      clock: false,
      description: 'Läuft rückwärts. Bei 0 ist Neumond – das Siegel ist am schwächsten.',
    },
  ],
  items,
  characterTemplates,
  npcs,
  maps,
  handouts,
  eventTemplates,
  quests,
  stages,
  theme: {
    displayFont: 'uncial',
    bodyFont: 'garamond',
    palette: 'nacht',
    accentColor: '',
    primaryColor: '',
    screenBackground: 'gewoelbe',
    baseFontSize: 17,
    stageLabel: 'Akt',
  },
  relations,
  graphNodes,
  graphLayout: {},
  updatedAt: Date.UTC(2026, 11, 5),
};

const normalized = normalizeWorld(world);
const keys = graphEntities(normalized)
  .map((entity) => entity.key)
  .filter((key) =>
    !key.startsWith('item:') && !key.startsWith('loc:')
      ? true
      : relations.some((relation) => relation.from === key || relation.to === key),
  );
normalized.graphLayout = layoutGraph(keys, normalized.relations, {}, { iterations: 600 });
for (const point of Object.values(normalized.graphLayout)) {
  point.x = Math.round(point.x);
  point.y = Math.round(point.y);
}
normalized.updatedAt = world.updatedAt;

const target = resolve(root, 'worlds/siegel-der-sternenkrone.pnpworld.json');
writeFileSync(target, `${JSON.stringify(normalized, null, 2)}\n`);
console.log(`Geschrieben: ${target} (${(JSON.stringify(normalized).length / 1024).toFixed(0)} KB)`);
console.log(
  `${normalized.stages.length} Akte, ${normalized.quests.length} Quests, ${normalized.npcs.length} NPCs, ${normalized.items.length} Gegenstände, ${normalized.eventTemplates.length} Ereignisvorlagen`,
);
