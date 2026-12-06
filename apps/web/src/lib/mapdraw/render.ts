import type { MapDrawing, MapShape } from '@pnp-engine/shared';
import { STAMP_BY_ID, STAMP_STYLE } from './stamps';

// ---------- Gelände ----------
export interface TerrainDef {
  id: string;
  name: string;
  color: string;
  /** Muster-Inhalt (Kachel 0..size). */
  pattern: (id: string) => string;
  /** Konturstärke der Tintenkante. */
  edge: number;
  /** Küstenlinien, wenn der Hintergrund Wasser ist. */
  coast: boolean;
}

const tile = (id: string, size: number, color: string, body: string) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${color}"/>${body}</pattern>`;

export const TERRAINS: TerrainDef[] = [
  {
    id: 'land',
    name: 'Land',
    color: '#e2cf9f',
    edge: 2.4,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        60,
        '#e2cf9f',
        '<circle cx="12" cy="18" r="1" fill="#a88a5c" opacity=".5"/><circle cx="44" cy="40" r="1.2" fill="#a88a5c" opacity=".45"/><circle cx="30" cy="8" r=".8" fill="#a88a5c" opacity=".5"/>',
      ),
  },
  {
    id: 'wiese',
    name: 'Wiese',
    color: '#b9c48a',
    edge: 2.4,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        48,
        '#b9c48a',
        '<path d="M8 20l2 -6l2 6M30 40l2 -6l2 6M36 12l2 -5l2 5" stroke="#6f8450" stroke-width="1.2" fill="none"/>',
      ),
  },
  {
    id: 'wald',
    name: 'Wald',
    color: '#7d9461',
    edge: 2.4,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        44,
        '#7d9461',
        '<path d="M4 18a8 8 0 0 1 16 0a6 6 0 0 1 4 6H2a6 6 0 0 1 2 -6zM24 40a8 8 0 0 1 16 0a6 6 0 0 1 4 4H22a6 6 0 0 1 2 -4z" fill="#5e7a45" stroke="#2f4a2c" stroke-width="1.2"/><path d="M12 24v4M32 44v-2" stroke="#3b2a18" stroke-width="1.4"/>',
      ),
  },
  {
    id: 'dunkelwald',
    name: 'Dunkler Wald',
    color: '#4f6a45',
    edge: 2.4,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        40,
        '#4f6a45',
        '<path d="M10 4l8 14H2zM30 22l8 14H22z" fill="#2f4a2c" stroke="#1c2b1a" stroke-width="1.2"/>',
      ),
  },
  {
    id: 'sand',
    name: 'Sand und Wüste',
    color: '#ead39a',
    edge: 2.2,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        30,
        '#ead39a',
        '<circle cx="5" cy="6" r=".9" fill="#b08a46"/><circle cx="20" cy="12" r=".9" fill="#b08a46"/><circle cx="12" cy="24" r=".9" fill="#b08a46"/><path d="M2 18q4 -3 8 0" stroke="#c9a463" fill="none"/>',
      ),
  },
  {
    id: 'fels',
    name: 'Gebirge',
    color: '#b3ad9c',
    edge: 2.4,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        40,
        '#b3ad9c',
        '<path d="M4 30l8 -14l8 14M24 14l6 -10l6 10" fill="none" stroke="#6e6a5e" stroke-width="1.4"/><path d="M12 16l3 14M30 4l2 10" stroke="#6e6a5e" stroke-width=".8"/>',
      ),
  },
  {
    id: 'schnee',
    name: 'Schnee und Eis',
    color: '#f2f0ea',
    edge: 2.2,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        36,
        '#f2f0ea',
        '<path d="M6 8h6M9 5v6M24 24h6M27 21v6" stroke="#a9bfcc" stroke-width="1.2"/>',
      ),
  },
  {
    id: 'sumpf',
    name: 'Sumpf',
    color: '#8f9a6a',
    edge: 2.2,
    coast: true,
    pattern: (id) =>
      tile(
        id,
        44,
        '#8f9a6a',
        '<ellipse cx="14" cy="30" rx="8" ry="2.5" fill="#7fa3b8" opacity=".7"/><path d="M30 18v-10M33 18v-8M36 18v-11" stroke="#4f5a2a" stroke-width="1.2"/>',
      ),
  },
  {
    id: 'acker',
    name: 'Felder',
    color: '#d9b86a',
    edge: 2.2,
    coast: true,
    pattern: (id) =>
      tile(id, 24, '#d9b86a', '<path d="M0 6H24M0 18H24" stroke="#a8803a" stroke-width="1.4"/>'),
  },
  {
    id: 'wasser',
    name: 'Wasser',
    color: '#9fbcc6',
    edge: 2,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        60,
        '#9fbcc6',
        '<path d="M6 20q6 -5 12 0t12 0M30 46q6 -5 12 0t12 0" stroke="#6f8f9c" stroke-width="1.3" fill="none"/>',
      ),
  },
  {
    id: 'tiefsee',
    name: 'Tiefes Wasser',
    color: '#6f97a8',
    edge: 2,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        60,
        '#6f97a8',
        '<path d="M6 20q6 -5 12 0t12 0M30 46q6 -5 12 0t12 0" stroke="#4c7384" stroke-width="1.3" fill="none"/>',
      ),
  },
  {
    id: 'lava',
    name: 'Lava',
    color: '#b5321f',
    edge: 2.4,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        50,
        '#b5321f',
        '<path d="M4 10l10 8l-4 10l14 6M30 4l6 12l10 2" stroke="#f0a04a" stroke-width="2" fill="none"/>',
      ),
  },
  {
    id: 'boden',
    name: 'Steinboden (Raum)',
    color: '#d3ccb9',
    edge: 6,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        40,
        '#d3ccb9',
        '<path d="M0 0H40V40H0ZM0 20H40M20 0V20M10 20V40M30 20V40" fill="none" stroke="#a49d8a" stroke-width="1.2"/>',
      ),
  },
  {
    id: 'holz',
    name: 'Holzdielen (Raum)',
    color: '#c89b66',
    edge: 6,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        30,
        '#c89b66',
        '<path d="M0 0H30M0 10H30M0 20H30M8 0V10M22 10V20M14 20V30" stroke="#8a6036" stroke-width="1.1"/>',
      ),
  },
  {
    id: 'pflaster',
    name: 'Pflaster',
    color: '#bdb6a6',
    edge: 2.4,
    coast: false,
    pattern: (id) =>
      tile(
        id,
        24,
        '#bdb6a6',
        '<circle cx="6" cy="6" r="5" fill="#cbc4b4" stroke="#8a8474"/><circle cx="18" cy="18" r="5" fill="#cbc4b4" stroke="#8a8474"/><circle cx="18" cy="5" r="3.5" fill="#cbc4b4" stroke="#8a8474"/><circle cx="5" cy="18" r="3.5" fill="#cbc4b4" stroke="#8a8474"/>',
      ),
  },
  {
    id: 'pergament',
    name: 'Pergament (hell)',
    color: '#efe3c4',
    edge: 2.2,
    coast: true,
    pattern: (id) => tile(id, 40, '#efe3c4', ''),
  },
];
export const TERRAIN_BY_ID: Record<string, TerrainDef> = Object.fromEntries(
  TERRAINS.map((terrain) => [terrain.id, terrain]),
);

// ---------- Wege ----------
export interface PathStyleDef {
  id: string;
  name: string;
  width: number;
  render: (d: string, w: number) => string;
}
const sp = (d: string, color: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${extra.includes('stroke-linecap') ? '' : ' stroke-linecap="round"'} stroke-linejoin="round" ${extra}/>`;

export const PATH_STYLES: PathStyleDef[] = [
  {
    id: 'strasse',
    name: 'Straße',
    width: 10,
    render: (d, w) => sp(d, '#2b2118', w + 3) + sp(d, '#d8bf8a', w),
  },
  {
    id: 'weg',
    name: 'Weg',
    width: 6,
    render: (d, w) => sp(d, '#8a6a3e', w, `stroke-dasharray="${w * 2.4} ${w * 1.4}"`),
  },
  {
    id: 'pfad',
    name: 'Pfad',
    width: 5,
    render: (d, w) => sp(d, '#6b4f2a', w, `stroke-dasharray="0.1 ${w * 2.2}"`),
  },
  {
    id: 'fluss',
    name: 'Fluss',
    width: 14,
    render: (d, w) =>
      sp(d, '#2b2118', w + 3) +
      sp(d, '#7fa3b8', w) +
      sp(d, '#c9dbe2', Math.max(1, w * 0.12), `stroke-dasharray="${w} ${w * 2}"`),
  },
  {
    id: 'bach',
    name: 'Bach',
    width: 5,
    render: (d, w) => sp(d, '#2b2118', w + 2) + sp(d, '#7fa3b8', w),
  },
  {
    id: 'mauer',
    name: 'Stadtmauer',
    width: 10,
    render: (d, w) =>
      sp(d, '#2b2118', w + 4) +
      sp(d, '#b4ae9f', w) +
      sp(
        d,
        '#2b2118',
        w * 0.5,
        `stroke-dasharray="${w * 0.6} ${w * 0.9}" stroke-linecap="butt" stroke-opacity=".7"`,
      ),
  },
  {
    id: 'palisade',
    name: 'Palisade',
    width: 8,
    render: (d, w) =>
      sp(d, '#7a4b2a', w * 0.5) +
      sp(d, '#7a4b2a', w, `stroke-dasharray="${w * 0.35} ${w * 0.45}" stroke-linecap="butt"`),
  },
  {
    id: 'hecke',
    name: 'Hecke',
    width: 9,
    render: (d, w) =>
      sp(d, '#2f4a2c', w + 2, `stroke-dasharray="0.1 ${w * 0.9}"`) +
      sp(d, '#5e7a45', w, `stroke-dasharray="0.1 ${w * 0.9}"`),
  },
  {
    id: 'grenze',
    name: 'Grenze',
    width: 4,
    render: (d, w) =>
      sp(d, '#b5321f', w, `stroke-dasharray="${w * 5} ${w * 2} ${w * 0.5} ${w * 2}"`),
  },
  {
    id: 'route',
    name: 'Reiseroute',
    width: 5,
    render: (d, w) =>
      sp(d, '#f3ead2', w + 3, `stroke-dasharray="0.1 ${w * 2.4}"`) +
      sp(d, '#b5321f', w, `stroke-dasharray="0.1 ${w * 2.4}"`),
  },
  { id: 'tinte', name: 'Tintenlinie', width: 3, render: (d, w) => sp(d, '#2b2118', w) },
  {
    id: 'wand',
    name: 'Gewölbewand',
    width: 12,
    render: (d, w) => sp(d, '#2b2118', w, 'stroke-linecap="square"'),
  },
  {
    id: 'gold',
    name: 'Goldlinie',
    width: 4,
    render: (d, w) => sp(d, '#7a5a1a', w + 2) + sp(d, '#d4a93a', w),
  },
];
export const PATH_BY_ID: Record<string, PathStyleDef> = Object.fromEntries(
  PATH_STYLES.map((style) => [style.id, style]),
);

// ---------- Hintergründe und Rahmen ----------
export interface BackgroundDef {
  id: string;
  name: string;
  color: string;
  water: boolean;
  dark: boolean;
  /** Unter dem Gelände (Wellen, Sterne, Schraffur). */
  under: (w: number, h: number, id: string) => string;
  /** Über allem Gelände (Papierstruktur, Vignette). */
  over: (w: number, h: number, id: string) => string;
}

const paper = (w: number, h: number, id: string, opacity = 0.5) =>
  `<filter id="${id}-pn" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .27 0 0 0 0 .16 0 0 0 .5 0"/><feComposite in2="SourceGraphic" operator="in"/></filter><rect width="${w}" height="${h}" filter="url(#${id}-pn)" opacity="${opacity}"/>`;
const vignette = (w: number, h: number, id: string, color = '#3b2611', strength = 0.45) =>
  `<radialGradient id="${id}-vg" cx="50%" cy="50%" r="72%"><stop offset="55%" stop-color="${color}" stop-opacity="0"/><stop offset="100%" stop-color="${color}" stop-opacity="${strength}"/></radialGradient><rect width="${w}" height="${h}" fill="url(#${id}-vg)"/>`;
const waves = (w: number, h: number, id: string, color: string) =>
  `<pattern id="${id}-wv" width="90" height="46" patternUnits="userSpaceOnUse"><path d="M6 14q8 -7 16 0t16 0M50 36q8 -7 16 0t16 0" fill="none" stroke="${color}" stroke-width="1.4"/></pattern><rect width="${w}" height="${h}" fill="url(#${id}-wv)"/>`;

export const BACKGROUNDS: BackgroundDef[] = [
  {
    id: 'pergament',
    name: 'Pergament',
    color: '#e9dbb8',
    water: false,
    dark: false,
    under: () => '',
    over: (w, h, id) => paper(w, h, id) + vignette(w, h, id),
  },
  {
    id: 'buchseite',
    name: 'Buchseite (hell)',
    color: '#f3ead2',
    water: false,
    dark: false,
    under: () => '',
    over: (w, h, id) => paper(w, h, id, 0.3) + vignette(w, h, id, '#6b4a22', 0.25),
  },
  {
    id: 'see',
    name: 'Meer',
    color: '#9fbcc6',
    water: true,
    dark: false,
    under: (w, h, id) => waves(w, h, id, '#7d9eaa'),
    over: (w, h, id) => paper(w, h, id, 0.35) + vignette(w, h, id, '#2c3f4a', 0.35),
  },
  {
    id: 'tiefsee',
    name: 'Tiefes Meer',
    color: '#5f8899',
    water: true,
    dark: false,
    under: (w, h, id) => waves(w, h, id, '#4c7384'),
    over: (w, h, id) => paper(w, h, id, 0.3) + vignette(w, h, id, '#1c2c36', 0.45),
  },
  {
    id: 'wiese',
    name: 'Grünland',
    color: '#bcc690',
    water: false,
    dark: false,
    under: () => '',
    over: (w, h, id) => paper(w, h, id, 0.35) + vignette(w, h, id, '#2f3a1e', 0.35),
  },
  {
    id: 'nacht',
    name: 'Nachthimmel',
    color: '#1b1a28',
    water: false,
    dark: true,
    under: (w, h) => starsField(w, h),
    over: (w, h, id) => vignette(w, h, id, '#000', 0.4),
  },
  {
    id: 'stein',
    name: 'Fels (Gewölbe)',
    color: '#4a4641',
    water: false,
    dark: true,
    under: (w, h, id) =>
      `<pattern id="${id}-xh" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14L14 0" stroke="#2b2724" stroke-width="2"/></pattern><rect width="${w}" height="${h}" fill="url(#${id}-xh)"/>`,
    over: (w, h, id) => vignette(w, h, id, '#000', 0.4),
  },
  {
    id: 'schwarz',
    name: 'Schwarz',
    color: '#16130f',
    water: false,
    dark: true,
    under: () => '',
    over: () => '',
  },
];
export const BACKGROUND_BY_ID: Record<string, BackgroundDef> = Object.fromEntries(
  BACKGROUNDS.map((bg) => [bg.id, bg]),
);

function starsField(w: number, h: number): string {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let out = '';
  for (let i = 0; i < (w * h) / 9000; i += 1)
    out += `<circle cx="${(rnd() * w).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${(0.6 + rnd() * 1.6).toFixed(1)}" fill="#efe1ae" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`;
  return out;
}

export interface FrameDef {
  id: string;
  name: string;
  render: (w: number, h: number) => string;
}
export const FRAMES: FrameDef[] = [
  { id: 'keiner', name: 'Kein Rahmen', render: () => '' },
  {
    id: 'linie',
    name: 'Doppellinie',
    render: (w, h) =>
      `<rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="#2b2118" stroke-width="5"/><rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="#2b2118" stroke-width="1.5"/>`,
  },
  {
    id: 'buchmalerei',
    name: 'Buchmalerei',
    render: (w, h) => {
      let dots = '';
      for (let x = 50; x < w - 30; x += 40)
        dots += `<circle cx="${x}" cy="20" r="3" fill="#d4a93a"/><circle cx="${x}" cy="${h - 20}" r="3" fill="#d4a93a"/>`;
      for (let y = 50; y < h - 30; y += 40)
        dots += `<circle cx="20" cy="${y}" r="3" fill="#d4a93a"/><circle cx="${w - 20}" cy="${y}" r="3" fill="#d4a93a"/>`;
      const corner = (x: number, y: number) =>
        `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" fill="#d4a93a" stroke="#2b2118" stroke-width="2.5"/><rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="#b5321f" stroke="#2b2118" stroke-width="1.5"/>`;
      return (
        `<path d="M0 0H${w}V${h}H0ZM34 34V${h - 34}H${w - 34}V34Z" fill="#33508f" fill-rule="evenodd"/>` +
        `<rect x="34" y="34" width="${w - 68}" height="${h - 68}" fill="none" stroke="#b5321f" stroke-width="6"/>` +
        `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="none" stroke="#2b2118" stroke-width="3"/><rect x="31" y="31" width="${w - 62}" height="${h - 62}" fill="none" stroke="#2b2118" stroke-width="2"/>` +
        dots +
        corner(20, 20) +
        corner(w - 20, 20) +
        corner(20, h - 20) +
        corner(w - 20, h - 20)
      );
    },
  },
  {
    id: 'gold',
    name: 'Goldleiste',
    render: (w, h) =>
      `<path d="M0 0H${w}V${h}H0ZM22 22V${h - 22}H${w - 22}V22Z" fill="#d4a93a" fill-rule="evenodd"/><rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="none" stroke="#5a3e12" stroke-width="3"/><rect x="22" y="22" width="${w - 44}" height="${h - 44}" fill="none" stroke="#5a3e12" stroke-width="3"/><rect x="11" y="11" width="${w - 22}" height="${h - 22}" fill="none" stroke="#f4dc8a" stroke-width="1.5"/>`,
  },
  {
    id: 'kartenrand',
    name: 'Kartenrand',
    render: (w, h) => {
      let segs = '';
      const n = 24;
      for (let i = 0; i < n; i += 2) {
        segs += `<rect x="${18 + ((w - 36) / n) * i}" y="18" width="${(w - 36) / n}" height="8" fill="#2b2118"/><rect x="${18 + ((w - 36) / n) * (i + 1)}" y="${h - 26}" width="${(w - 36) / n}" height="8" fill="#2b2118"/>`;
      }
      const m = 16;
      for (let i = 0; i < m; i += 2) {
        segs += `<rect x="18" y="${18 + ((h - 36) / m) * (i + 1)}" width="8" height="${(h - 36) / m}" fill="#2b2118"/><rect x="${w - 26}" y="${18 + ((h - 36) / m) * i}" width="8" height="${(h - 36) / m}" fill="#2b2118"/>`;
      }
      return `<rect x="18" y="18" width="${w - 36}" height="${h - 36}" fill="none" stroke="#2b2118" stroke-width="2"/><rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="#2b2118" stroke-width="1.5"/>${segs}<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="none" stroke="#2b2118" stroke-width="3"/>`;
    },
  },
  {
    id: 'ranke',
    name: 'Rankenbordüre',
    render: (w, h) => {
      const vine = (x1: number, y1: number, x2: number, y2: number) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        const n = Math.max(2, Math.round(len / 60));
        const dx = (x2 - x1) / n;
        const dy = (y2 - y1) / n;
        const nx = -dy / Math.hypot(dx, dy);
        const ny = dx / Math.hypot(dx, dy);
        let d = `M${x1} ${y1}`;
        let leaves = '';
        for (let i = 0; i < n; i += 1) {
          const s = i % 2 ? -1 : 1;
          const cx = x1 + dx * (i + 0.5) + nx * 9 * s;
          const cy = y1 + dy * (i + 0.5) + ny * 9 * s;
          d += `Q${cx.toFixed(1)} ${cy.toFixed(1)} ${(x1 + dx * (i + 1)).toFixed(1)} ${(y1 + dy * (i + 1)).toFixed(1)}`;
          leaves += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="6" ry="3" fill="${i % 3 === 0 ? '#b5321f' : '#5e7a45'}" stroke="#2b2118" stroke-width="1" transform="rotate(${(Math.atan2(dy, dx) * 180) / Math.PI + 30 * s} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
        }
        return `<path d="${d}" fill="none" stroke="#2f4a2c" stroke-width="2"/>${leaves}`;
      };
      return (
        `<path d="M0 0H${w}V${h}H0ZM36 36V${h - 36}H${w - 36}V36Z" fill="#efe3c4" fill-rule="evenodd"/>` +
        `<rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="#2b2118" stroke-width="2.5"/><rect x="36" y="36" width="${w - 72}" height="${h - 72}" fill="none" stroke="#2b2118" stroke-width="2.5"/>` +
        vine(21, 21, w - 21, 21) +
        vine(w - 21, 21, w - 21, h - 21) +
        vine(w - 21, h - 21, 21, h - 21) +
        vine(21, h - 21, 21, 21)
      );
    },
  },
];
export const FRAME_BY_ID: Record<string, FrameDef> = Object.fromEntries(
  FRAMES.map((frame) => [frame.id, frame]),
);

// ---------- Schriften ----------
export const MAP_FONTS: { id: string; name: string; family: string }[] = [
  { id: 'grenze', name: 'Grenze Gotisch', family: 'Grenze Gotisch' },
  { id: 'unifraktur', name: 'Fraktur', family: 'UnifrakturMaguntia' },
  { id: 'uncial', name: 'Unziale', family: 'Uncial Antiqua' },
  { id: 'cinzel', name: 'Kapitalis', family: 'Cinzel' },
  { id: 'macondo', name: 'Fantasy', family: 'Macondo' },
  { id: 'garamond', name: 'Garamond', family: 'EB Garamond' },
  { id: 'alegreya', name: 'Alegreya', family: 'Alegreya' },
];
export const FONT_BY_ID: Record<string, { id: string; name: string; family: string }> =
  Object.fromEntries(MAP_FONTS.map((font) => [font.id, font]));

// ---------- Geometrie ----------
/** Glatte Kurve durch Punkte (Catmull-Rom als kubische Bézierkurven). */
export function smoothPath(points: number[], closed = false): string {
  const n = points.length / 2;
  if (n === 0) return '';
  const pt = (i: number) => {
    const k = closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    return [points[k * 2]!, points[k * 2 + 1]!] as const;
  };
  if (n === 1) return `M${pt(0)[0]} ${pt(0)[1]}l0.01 0`;
  if (n === 2) return `M${pt(0)[0]} ${pt(0)[1]}L${pt(1)[0]} ${pt(1)[1]}`;
  // Wenige Eckpunkte einer Fläche: gerade Kanten (Räume, Grundrisse).
  if (closed && n <= 8)
    return `M${Array.from({ length: n }, (_, i) => `${pt(i)[0]} ${pt(i)[1]}`).join('L')}Z`;
  let d = `M${pt(0)[0].toFixed(1)} ${pt(0)[1].toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const [x0, y0] = pt(i - 1);
    const [x1, y1] = pt(i);
    const [x2, y2] = pt(i + 1);
    const [x3, y3] = pt(i + 2);
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return closed ? `${d}Z` : d;
}

/** Vereinfacht einen Freihandstrich (radiale Abstandsreduktion). */
export function simplify(points: number[], minDistance: number): number[] {
  if (points.length <= 4) return points;
  const out = [points[0]!, points[1]!];
  for (let i = 2; i < points.length - 2; i += 2) {
    const dx = points[i]! - out[out.length - 2]!;
    const dy = points[i + 1]! - out[out.length - 1]!;
    if (dx * dx + dy * dy >= minDistance * minDistance) out.push(points[i]!, points[i + 1]!);
  }
  out.push(points[points.length - 2]!, points[points.length - 1]!);
  return out.map((value) => Math.round(value * 10) / 10);
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function shapeBox(shape: MapShape): Box {
  if (shape.kind === 'stamp') {
    const size = (STAMP_BY_ID[shape.stamp]?.size ?? 50) * shape.scale;
    return { x: shape.x - size / 2, y: shape.y - size / 2, w: size, h: size };
  }
  if (shape.kind === 'text') {
    const w = textWidth(shape.text, shape.size);
    return {
      x: shape.x - w / 2,
      y: shape.y - shape.size * 0.8 - Math.abs(shape.curve) * w * 0.004,
      w,
      h: shape.size * 1.1 + Math.abs(shape.curve) * w * 0.006,
    };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < shape.points.length; i += 2) {
    minX = Math.min(minX, shape.points[i]!);
    maxX = Math.max(maxX, shape.points[i]!);
    minY = Math.min(minY, shape.points[i + 1]!);
    maxY = Math.max(maxY, shape.points[i + 1]!);
  }
  const pad = shape.kind === 'terrain' && shape.closed ? 0 : shape.width / 2;
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
}

export function textWidth(text: string, size: number): number {
  return Math.max(size, text.length * size * 0.56);
}

/** Abstand eines Punktes zur Polylinie. */
export function distanceToPolyline(points: number[], x: number, y: number): number {
  if (points.length === 2) return Math.hypot(points[0]! - x, points[1]! - y);
  let best = Infinity;
  for (let i = 0; i < points.length - 2; i += 2) {
    const ax = points[i]!;
    const ay = points[i + 1]!;
    const bx = points[i + 2]!;
    const by = points[i + 3]!;
    const lx = bx - ax;
    const ly = by - ay;
    const len = lx * lx + ly * ly || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / len));
    best = Math.min(best, Math.hypot(ax + lx * t - x, ay + ly * t - y));
  }
  return best;
}

function pointInPolygon(points: number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const xi = points[i]!;
    const yi = points[i + 1]!;
    const xj = points[j]!;
    const yj = points[j + 1]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Oberste Form unter dem Punkt (Beschriftung vor Stempeln vor Wegen vor Gelände). */
export function hitTest(
  drawing: MapDrawing,
  x: number,
  y: number,
  kinds: MapShape['kind'][] = ['text', 'stamp', 'path', 'terrain'],
): MapShape | undefined {
  for (const kind of kinds) {
    for (let i = drawing.shapes.length - 1; i >= 0; i -= 1) {
      const shape = drawing.shapes[i]!;
      if (shape.kind !== kind) continue;
      if (shape.kind === 'stamp' || shape.kind === 'text') {
        const box = shapeBox(shape);
        const pad = shape.kind === 'stamp' ? -box.w * 0.12 : 0;
        if (
          x >= box.x - pad &&
          x <= box.x + box.w + pad &&
          y >= box.y - pad &&
          y <= box.y + box.h + pad
        )
          return shape;
      } else if (shape.kind === 'terrain' && shape.closed) {
        if (pointInPolygon(shape.points, x, y)) return shape;
      } else if (distanceToPolyline(shape.points, x, y) <= Math.max(6, shape.width / 2))
        return shape;
    }
  }
  return undefined;
}

// ---------- Darstellung ----------
const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderStamp(shape: Extract<MapShape, { kind: 'stamp' }>): string {
  const def = STAMP_BY_ID[shape.stamp];
  if (!def) return '';
  const k = (def.size / 100) * shape.scale;
  return `<g transform="translate(${shape.x} ${shape.y}) rotate(${shape.rotation}) scale(${(shape.flip ? -k : k).toFixed(3)} ${k.toFixed(3)})">${def.svg}</g>`;
}

export function renderText(
  shape: Extract<MapShape, { kind: 'text' }>,
  id: string,
  dark: boolean,
): string {
  const family = FONT_BY_ID[shape.font]?.family ?? 'serif';
  const halo = dark ? '#16130f' : '#f3ead2';
  const attrs = `font-family="'${family}', serif" font-size="${shape.size}" fill="${shape.color}" stroke="${halo}" stroke-width="${(shape.size * 0.14).toFixed(1)}" stroke-opacity=".85" paint-order="stroke" stroke-linejoin="round" text-anchor="middle"`;
  if (!shape.curve) {
    return `<text x="0" y="0" ${attrs} transform="translate(${shape.x} ${shape.y}) rotate(${shape.rotation})">${esc(shape.text)}</text>`;
  }
  const w = textWidth(shape.text, shape.size) * 1.15;
  const sag = (shape.curve / 100) * w * 0.35;
  const d = `M${-w / 2} 0Q0 ${(-sag * 2).toFixed(1)} ${w / 2} 0`;
  return `<g transform="translate(${shape.x} ${shape.y}) rotate(${shape.rotation})"><path id="${id}" d="${d}" fill="none"/><text ${attrs}><textPath href="#${id}" startOffset="50%">${esc(shape.text)}</textPath></text></g>`;
}

function terrainFilter(
  id: string,
  terrain: TerrainDef,
  w: number,
  h: number,
  coast: boolean,
): string {
  const rings = coast
    ? `<feMorphology in="rough" operator="dilate" radius="16" result="a1"/><feMorphology in="rough" operator="dilate" radius="14" result="a2"/><feComposite in="a1" in2="a2" operator="out" result="ring1"/><feFlood flood-color="#2b2118" flood-opacity=".35"/><feComposite in2="ring1" operator="in" result="r1"/>` +
      `<feMorphology in="rough" operator="dilate" radius="30" result="b1"/><feMorphology in="rough" operator="dilate" radius="28.5" result="b2"/><feComposite in="b1" in2="b2" operator="out" result="ring2"/><feFlood flood-color="#2b2118" flood-opacity=".18"/><feComposite in2="ring2" operator="in" result="r2"/>`
    : '';
  return (
    `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
    `<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="noise"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="noise" scale="${terrain.edge > 4 ? 3 : 12}" xChannelSelector="R" yChannelSelector="G" result="rough"/>` +
    `<feMorphology in="rough" operator="dilate" radius="${terrain.edge}" result="dil"/><feFlood flood-color="#2b2118"/><feComposite in2="dil" operator="in" result="ink"/>` +
    rings +
    `<feMerge>${coast ? '<feMergeNode in="r2"/><feMergeNode in="r1"/>' : ''}<feMergeNode in="ink"/><feMergeNode in="rough"/></feMerge></filter>`
  );
}

export interface RenderOptions {
  /** Präfix für IDs, damit mehrere Karten auf einer Seite nicht kollidieren. */
  prefix?: string;
  /** @font-face-Regeln für den Export (Schrift eingebettet). */
  fontCss?: string;
  /** Formen, die ausgeblendet werden (z. B. während sie gezogen werden). */
  hide?: Set<string>;
  /** Raster zeichnen (im Editor als Hilfe, auch wenn es nicht exportiert wird). */
  showGrid?: boolean;
}

export function renderDrawing(drawing: MapDrawing, options: RenderOptions = {}): string {
  const { width: w, height: h } = drawing;
  const id = options.prefix ?? 'm';
  const bg = BACKGROUND_BY_ID[drawing.background] ?? BACKGROUNDS[0]!;
  const shapes = options.hide
    ? drawing.shapes.filter((shape) => !options.hide!.has(shape.id))
    : drawing.shapes;

  // Gelände: aufeinanderfolgende Striche gleicher Textur bilden eine Gruppe mit Tintenkante.
  const defs: string[] = [];
  const usedTerrains = new Set<string>();
  let terrain = '';
  const terrainShapes = shapes.filter(
    (shape): shape is Extract<MapShape, { kind: 'terrain' }> => shape.kind === 'terrain',
  );
  const groups: { terrain: string; items: typeof terrainShapes; index: number }[] = [];
  terrainShapes.forEach((shape, index) => {
    const last = groups[groups.length - 1];
    if (last && last.terrain === shape.terrain) last.items.push(shape);
    else groups.push({ terrain: shape.terrain, items: [shape], index });
  });
  const shapeMarkup = (shape: Extract<MapShape, { kind: 'terrain' }>, paint: string) =>
    shape.closed
      ? `<path d="${smoothPath(shape.points, true)}" fill="${paint}"/>`
      : `<path d="${smoothPath(shape.points)}" fill="none" stroke="${paint}" stroke-width="${shape.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  groups.forEach((group, gi) => {
    if (group.terrain === 'radierer') return;
    const def = TERRAIN_BY_ID[group.terrain] ?? TERRAINS[0]!;
    if (!usedTerrains.has(def.id)) {
      usedTerrains.add(def.id);
      defs.push(def.pattern(`${id}-t-${def.id}`));
    }
    const coast = bg.water && def.coast;
    const filterId = `${id}-f-${def.id}${coast ? '-k' : ''}`;
    if (!defs.some((entry) => entry.includes(`id="${filterId}"`)))
      defs.push(terrainFilter(filterId, def, w, h, coast));
    // Spätere Radierer-Striche schneiden diese Gruppe aus.
    const erasers = groups
      .slice(gi + 1)
      .filter((other) => other.terrain === 'radierer')
      .flatMap((other) => other.items);
    let mask = '';
    if (erasers.length) {
      const maskId = `${id}-mk-${gi}`;
      defs.push(
        `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/>${erasers.map((eraser) => shapeMarkup(eraser, '#000')).join('')}</mask>`,
      );
      mask = ` mask="url(#${maskId})"`;
    }
    terrain += `<g filter="url(#${filterId})"><g${mask}>${group.items.map((shape) => shapeMarkup(shape, `url(#${id}-t-${def.id})`)).join('')}</g></g>`;
  });

  const paths = shapes
    .filter((shape): shape is Extract<MapShape, { kind: 'path' }> => shape.kind === 'path')
    .map((shape) =>
      (PATH_BY_ID[shape.style] ?? PATH_STYLES[1]!).render(smoothPath(shape.points), shape.width),
    )
    .join('');
  const stamps = shapes
    .filter((shape): shape is Extract<MapShape, { kind: 'stamp' }> => shape.kind === 'stamp')
    .sort((a, b) => a.y - b.y)
    .map(renderStamp)
    .join('');
  const texts = shapes
    .filter((shape): shape is Extract<MapShape, { kind: 'text' }> => shape.kind === 'text')
    .map((shape, index) => renderText(shape, `${id}-tp-${index}`, bg.dark))
    .join('');

  let grid = '';
  if (drawing.grid.kind !== 'none' && (options.showGrid ?? true)) {
    const s = drawing.grid.size;
    const color = bg.dark ? '#e8dcc0' : '#2b2118';
    if (drawing.grid.kind === 'square') {
      grid = `<pattern id="${id}-gr" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><path d="M${s} 0V${s}H0" fill="none" stroke="${color}" stroke-width="1.2"/></pattern><rect width="${w}" height="${h}" fill="url(#${id}-gr)" opacity="${drawing.grid.opacity}"/>`;
    } else {
      const r = s / Math.sqrt(3);
      const hw = s;
      const hh = r * 3;
      const hex = (cx: number, cy: number) =>
        `M${cx} ${cy - r}L${cx + s / 2} ${cy - r / 2}L${cx + s / 2} ${cy + r / 2}L${cx} ${cy + r}L${cx - s / 2} ${cy + r / 2}L${cx - s / 2} ${cy - r / 2}Z`;
      grid = `<pattern id="${id}-gr" width="${hw}" height="${hh}" patternUnits="userSpaceOnUse"><path d="${hex(hw / 2, r)}${hex(0, r * 2.5)}${hex(hw, r * 2.5)}" fill="none" stroke="${color}" stroke-width="1.2"/></pattern><rect width="${w}" height="${h}" fill="url(#${id}-gr)" opacity="${drawing.grid.opacity}"/>`;
    }
  }

  const frame = (FRAME_BY_ID[drawing.frame] ?? FRAMES[0]!).render(w, h);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<style>${options.fontCss ?? ''}${STAMP_STYLE}</style>` +
    `<defs>${defs.join('')}</defs>` +
    `<rect width="${w}" height="${h}" fill="${bg.color}"/>` +
    bg.under(w, h, id) +
    terrain +
    bg.over(w, h, id) +
    paths +
    stamps +
    texts +
    grid +
    frame +
    `</svg>`
  );
}
