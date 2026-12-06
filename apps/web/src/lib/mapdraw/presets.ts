import { createDrawing, createId, type MapDrawing, type MapShape } from '@pnp-engine/shared';

export interface MapPreset {
  id: string;
  name: string;
  description: string;
  build: () => MapDrawing;
}

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const stamp = (
  name: string,
  x: number,
  y: number,
  scale = 1,
  extra: Partial<Extract<MapShape, { kind: 'stamp' }>> = {},
): MapShape => ({
  id: createId('shape'),
  kind: 'stamp',
  stamp: name,
  x: Math.round(x),
  y: Math.round(y),
  scale,
  rotation: 0,
  flip: false,
  ...extra,
});
const text = (
  value: string,
  x: number,
  y: number,
  size: number,
  extra: Partial<Extract<MapShape, { kind: 'text' }>> = {},
): MapShape => ({
  id: createId('shape'),
  kind: 'text',
  text: value,
  x,
  y,
  size,
  rotation: 0,
  font: 'grenze',
  color: '#2b2118',
  curve: 0,
  ...extra,
});
const area = (terrain: string, points: number[]): MapShape => ({
  id: createId('shape'),
  kind: 'terrain',
  terrain,
  width: 40,
  closed: true,
  points,
});
const brush = (terrain: string, width: number, points: number[]): MapShape => ({
  id: createId('shape'),
  kind: 'terrain',
  terrain,
  width,
  closed: false,
  points,
});
const path = (style: string, width: number, points: number[]): MapShape => ({
  id: createId('shape'),
  kind: 'path',
  style,
  width,
  points,
});

/** Unregelmäßige Insel-/Gebietsform. */
function blob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  wobble = 0.22,
  count = 30,
): number[] {
  const r = rng(seed);
  const p1 = r() * 6;
  const p2 = r() * 6;
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const k =
      1 +
      wobble * Math.sin(3 * a + p1) * 0.6 +
      wobble * Math.sin(5 * a + p2) * 0.4 +
      (r() - 0.5) * wobble * 0.6;
    out.push(Math.round(cx + Math.cos(a) * rx * k), Math.round(cy + Math.sin(a) * ry * k));
  }
  return out;
}

const rect = (x: number, y: number, w: number, h: number) => [
  x,
  y,
  x + w,
  y,
  x + w,
  y + h,
  x,
  y + h,
];

/** Streut Stempel in eine Ellipse. */
function scatter(
  names: string[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  seed: number,
  scale = 1,
): MapShape[] {
  const r = rng(seed);
  const out: MapShape[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    out.push(
      stamp(
        names[Math.floor(r() * names.length)]!,
        cx + Math.cos(a) * rx * d,
        cy + Math.sin(a) * ry * d,
        scale * (0.8 + r() * 0.4),
        { flip: r() > 0.5 },
      ),
    );
  }
  return out;
}

function wave(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  n: number,
  amp: number,
  seed: number,
): number[] {
  const r = rng(seed);
  const out: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const nx = -(y2 - y1);
    const ny = x2 - x1;
    const len = Math.hypot(nx, ny);
    const off = (r() - 0.5) * 2 * amp;
    out.push(
      Math.round(x1 + (x2 - x1) * t + (nx / len) * off),
      Math.round(y1 + (y2 - y1) * t + (ny / len) * off),
    );
  }
  return out;
}

export const MAP_PRESETS: MapPreset[] = [
  {
    id: 'leer',
    name: 'Leeres Pergament',
    description: 'Freie Fläche mit Doppellinie.',
    build: () => createDrawing({ background: 'pergament', frame: 'linie' }),
  },
  {
    id: 'meer',
    name: 'Leeres Meer',
    description:
      'Wasserfläche: Land mit dem Gelände-Pinsel malen, Küstenlinien entstehen von selbst.',
    build: () => createDrawing({ background: 'see', frame: 'kartenrand' }),
  },
  {
    id: 'inselreich',
    name: 'Inselreich',
    description: 'Drei Inseln mit Küstenlinien, Burg, Häfen, Seeungeheuer und Windrose.',
    build: () =>
      createDrawing({
        background: 'see',
        frame: 'kartenrand',
        shapes: [
          area('land', blob(470, 470, 300, 240, 3)),
          area('wiese', blob(430, 520, 170, 120, 4, 0.3)),
          area('wald', blob(560, 380, 120, 80, 5, 0.3)),
          area('land', blob(1080, 330, 210, 150, 9)),
          area('fels', blob(1120, 300, 110, 70, 10, 0.3)),
          area('land', blob(1070, 760, 150, 110, 13)),
          area('sand', blob(1070, 780, 90, 60, 14, 0.3)),
          ...scatter(['baum-rund', 'baumgruppe', 'baum-tanne'], 560, 380, 100, 60, 9, 21, 0.8),
          stamp('bergkette', 1110, 290, 1.1),
          stamp('berg', 1180, 340, 0.8),
          stamp('burg', 420, 480, 1.1),
          stamp('dorf', 290, 560, 0.9),
          stamp('hafen', 650, 600, 0.9),
          stamp('leuchtturm', 1000, 720, 1.1),
          stamp('baum-palme', 1110, 770, 1),
          stamp('baum-palme', 1060, 800, 0.8),
          stamp('kogge', 800, 560, 1),
          stamp('seeungeheuer', 760, 200, 1.1),
          stamp('wal', 1240, 600, 0.9),
          stamp('kompass', 1330, 860, 1.3),
          stamp('kartusche', 250, 140, 2.2),
          text('Das Inselreich', 250, 152, 46),
          text('Graue See', 820, 860, 34, { font: 'garamond', color: '#2c3f4a' }),
        ],
      }),
  },
  {
    id: 'kontinent',
    name: 'Küstenland',
    description: 'Großes Festland mit Fluss, Gebirge, Wäldern, Städten und Straßen.',
    build: () =>
      createDrawing({
        background: 'see',
        frame: 'buchmalerei',
        shapes: [
          area(
            'land',
            [
              60, 60, 1100, 60, 1180, 200, 1060, 330, 1120, 470, 980, 560, 1040, 700, 900, 860, 640,
              940, 60, 940,
            ],
          ),
          area('wald', blob(330, 300, 200, 130, 31, 0.3)),
          area('fels', blob(760, 230, 220, 90, 32, 0.3)),
          area('acker', blob(560, 700, 140, 80, 33, 0.25)),
          area('sumpf', blob(260, 760, 120, 70, 34, 0.3)),
          path('fluss', 16, [760, 260, 700, 380, 600, 450, 560, 560, 600, 680, 720, 800, 820, 900]),
          path('strasse', 9, [160, 520, 380, 520, 560, 560, 760, 520, 950, 640]),
          path('weg', 6, [380, 520, 420, 380, 380, 260]),
          ...scatter(
            ['baum-rund', 'baumgruppe', 'baum-eiche', 'baum-tanne'],
            330,
            300,
            170,
            100,
            18,
            41,
            0.75,
          ),
          stamp('bergkette', 700, 220, 1.2),
          stamp('bergkette', 860, 250, 1),
          stamp('berg', 780, 160, 0.9),
          stamp('stadt', 560, 540, 1.2),
          stamp('burg-fels', 380, 250, 0.9),
          stamp('dorf', 200, 500, 0.8),
          stamp('kloster', 940, 620, 0.8),
          stamp('windmuehle', 600, 720, 0.8),
          stamp('bruecke', 600, 470, 0.7, { rotation: -30 }),
          stamp('kogge', 1250, 500, 1),
          stamp('kompass', 1300, 820, 1.2),
          text('Morhaven', 560, 610, 34),
          text('Eisenkamm', 780, 120, 30, { font: 'cinzel' }),
          text('Alter Wald', 330, 420, 28, { font: 'garamond', curve: 20 }),
          text('Mare Occidentale', 1300, 300, 28, {
            font: 'garamond',
            rotation: -70,
            color: '#2c3f4a',
          }),
        ],
      }),
  },
  {
    id: 'flusstal',
    name: 'Flusstal',
    description: 'Fluss durch Wiesen und Wälder, Burg auf dem Fels, Dörfer und Brücke.',
    build: () =>
      createDrawing({
        background: 'wiese',
        frame: 'linie',
        shapes: [
          area('wald', blob(260, 260, 240, 170, 51, 0.3)),
          area('wald', blob(1220, 760, 260, 180, 52, 0.3)),
          area('acker', blob(980, 300, 160, 90, 53, 0.25)),
          path('fluss', 22, [0, 620, 260, 600, 520, 520, 760, 560, 980, 520, 1220, 380, 1500, 340]),
          path('strasse', 9, [740, 0, 760, 260, 760, 560, 700, 1000]),
          path('weg', 6, [760, 300, 980, 300, 1140, 420]),
          ...scatter(['baum-rund', 'baumgruppe', 'baum-eiche'], 260, 260, 210, 140, 22, 61, 0.8),
          ...scatter(['baum-tanne', 'wald-tannen', 'baum-tanne'], 1220, 760, 220, 150, 18, 62, 0.8),
          stamp('burg-fels', 560, 380, 1.3),
          stamp('dorf', 980, 640, 1),
          stamp('dorf', 900, 280, 0.8),
          stamp('kirche', 820, 680, 0.8),
          stamp('muehle', 1100, 480, 0.8),
          stamp('holzbruecke', 760, 560, 0.8, { rotation: 80 }),
          stamp('kornfeld', 1000, 330, 0.9),
          stamp('galgen', 420, 700, 0.8),
          stamp('ruine', 220, 280, 0.9),
          stamp('kompass-schlicht', 1400, 120, 1.2),
          text('Burg Hohenstein', 560, 470, 30),
          text('Silberbach', 320, 640, 24, { font: 'garamond', color: '#2c3f4a', rotation: -4 }),
        ],
      }),
  },
  {
    id: 'stadt',
    name: 'Stadtplan',
    description: 'Ummauerte Stadt mit Marktplatz, Dom, Toren, Hafen und Gassen.',
    build: () => {
      const r = rng(71);
      const houses: MapShape[] = [];
      for (let i = 0; i < 70; i += 1) {
        const a = r() * Math.PI * 2;
        const d = 120 + r() * 230;
        const x = 700 + Math.cos(a) * d * 1.4;
        const y = 500 + Math.sin(a) * d;
        if (Math.abs(y - 500) < 30 || Math.abs(x - 700) < 30) continue;
        houses.push(
          stamp(
            ['haus', 'fachwerk', 'haus-blau', 'haus'][Math.floor(r() * 4)]!,
            x,
            y,
            1 + r() * 0.3,
            { flip: r() > 0.5 },
          ),
        );
      }
      const ring = blob(700, 500, 560, 400, 72, 0.08, 24);
      return createDrawing({
        background: 'pergament',
        frame: 'linie',
        shapes: [
          area('wiese', blob(700, 500, 640, 460, 73, 0.1)),
          brush('wasser', 70, [1300, 0, 1250, 300, 1310, 600, 1260, 1000]),
          area('pflaster', blob(700, 500, 120, 90, 74, 0.15)),
          path('strasse', 14, [0, 500, 1400, 500]),
          path('strasse', 14, [700, 0, 700, 1000]),
          path('mauer', 14, [...ring, ring[0]!, ring[1]!]),
          ...houses,
          stamp('markt', 700, 470, 1),
          stamp('brunnen', 760, 540, 0.9),
          stamp('dom', 560, 360, 1.3),
          stamp('stadttor', 140, 500, 1),
          stamp('stadttor', 700, 110, 1),
          stamp('stadttor', 700, 900, 1),
          stamp('turm', 1240, 220, 1.1),
          stamp('hafen', 1220, 720, 1, { flip: true }),
          stamp('kogge', 1360, 520, 0.8),
          stamp('galgen', 80, 860, 0.8),
          text('Marktplatz', 700, 610, 26),
          text('Dom St. Albin', 560, 440, 22),
        ],
      });
    },
  },
  {
    id: 'burg',
    name: 'Burg-Grundriss',
    description: 'Räume aus Steinboden mit dicken Wänden, Türen, Thronsaal und Raster.',
    build: () =>
      createDrawing({
        background: 'stein',
        frame: 'keiner',
        grid: { kind: 'square', size: 50, opacity: 0.25 },
        shapes: [
          area('boden', rect(500, 300, 500, 400)),
          area('boden', rect(200, 350, 250, 300)),
          area('holz', rect(1050, 350, 250, 300)),
          area('boden', rect(650, 750, 200, 150)),
          area('boden', rect(150, 150, 150, 150)),
          area('boden', rect(1200, 150, 150, 150)),
          brush('boden', 60, [450, 500, 500, 500]),
          brush('boden', 60, [1000, 500, 1050, 500]),
          brush('boden', 60, [750, 700, 750, 750]),
          brush('boden', 50, [225, 300, 225, 350]),
          brush('boden', 50, [1275, 300, 1275, 350]),
          stamp('tuer', 475, 500, 1, { rotation: 90 }),
          stamp('tuer', 1025, 500, 1, { rotation: 90 }),
          stamp('gitter', 750, 725, 1),
          stamp('thron', 750, 360, 1.1),
          stamp('tisch', 750, 520, 1.6),
          stamp('saeule', 560, 360, 0.9),
          stamp('saeule', 940, 360, 0.9),
          stamp('saeule', 560, 640, 0.9),
          stamp('saeule', 940, 640, 0.9),
          stamp('bett', 1140, 420, 1),
          stamp('truhe', 1240, 600, 1),
          stamp('regal', 1175, 380, 1),
          stamp('feuerstelle', 320, 500, 1),
          stamp('fass', 240, 400, 0.9),
          stamp('fass', 240, 440, 0.9),
          stamp('kisten', 260, 600, 1),
          stamp('wendeltreppe', 225, 225, 1.4),
          stamp('wendeltreppe', 1275, 225, 1.4),
          stamp('treppe', 750, 840, 1.2),
          text('Rittersaal', 750, 290, 26, { font: 'cinzel', color: '#f3ead2' }),
        ],
      }),
  },
  {
    id: 'gewoelbe',
    name: 'Gewölbe',
    description: 'Verwinkelte Gänge und Kammern mit Fallen, Truhen und Portal.',
    build: () =>
      createDrawing({
        background: 'schwarz',
        frame: 'keiner',
        grid: { kind: 'square', size: 50, opacity: 0.2 },
        shapes: [
          area('boden', rect(100, 400, 200, 200)),
          brush('boden', 60, [300, 500, 500, 500, 500, 250, 750, 250]),
          area('boden', rect(750, 150, 250, 200)),
          brush('boden', 60, [500, 500, 700, 500, 700, 750, 1000, 750]),
          area('boden', blob(1150, 750, 150, 130, 81, 0.12, 24)),
          brush('boden', 50, [875, 350, 875, 500, 1250, 500, 1250, 300]),
          area('boden', rect(1150, 150, 200, 150)),
          stamp('treppe', 160, 500, 1),
          stamp('falle', 500, 380, 0.9),
          stamp('grube', 700, 640, 1),
          stamp('truhe', 950, 200, 1),
          stamp('kisten', 800, 300, 1),
          stamp('schaedel', 1100, 720, 1),
          stamp('portal', 1150, 760, 1.4),
          stamp('altar', 1250, 220, 1),
          stamp('fackel', 875, 420, 1),
          stamp('fackel', 1250, 420, 1),
          stamp('tuer', 875, 350, 0.9),
          stamp('gitter', 1250, 300, 0.9),
          text('Die Gruft', 200, 380, 30, { font: 'unifraktur', color: '#e8dcc0' }),
        ],
      }),
  },
  {
    id: 'mappa-mundi',
    name: 'Mappa mundi',
    description:
      'Weltkarte nach Art der Ebstorfer und Hereforder Karte: Osten oben, Paradies, Jerusalem in der Mitte, Windköpfe.',
    build: () => {
      const circle = (cx: number, cy: number, r: number, n = 48) =>
        Array.from({ length: n }, (_, i) => [
          Math.round(cx + Math.cos((i / n) * Math.PI * 2) * r),
          Math.round(cy + Math.sin((i / n) * Math.PI * 2) * r),
        ]).flat();
      return createDrawing({
        width: 1200,
        height: 1200,
        background: 'buchseite',
        frame: 'buchmalerei',
        shapes: [
          area('wasser', circle(600, 600, 470)),
          area('land', circle(600, 600, 410)),
          brush('wasser', 34, [600, 1010, 600, 560]),
          brush('wasser', 26, [250, 470, 600, 560, 950, 470]),
          area('acker', blob(600, 320, 120, 70, 91, 0.2)),
          area('wald', blob(330, 760, 120, 90, 92, 0.25)),
          area('sand', blob(860, 760, 130, 100, 93, 0.25)),
          stamp('paradies', 600, 270, 1.4),
          stamp('jerusalem', 600, 600, 1.3),
          stamp('stadt', 420, 400, 0.8),
          stamp('stadt', 780, 400, 0.8),
          stamp('stadt-rund', 330, 700, 0.7),
          stamp('dom', 400, 860, 0.6),
          stamp('burg', 800, 870, 0.6),
          stamp('greif', 820, 330, 0.7),
          stamp('drache', 900, 700, 0.8),
          stamp('loewe', 780, 780, 0.7),
          stamp('einhorn', 300, 560, 0.7),
          stamp('bergkette', 420, 300, 0.7),
          stamp('kogge', 600, 900, 0.7),
          stamp('windkopf', 600, 90, 1.7, { rotation: 90 }),
          stamp('windkopf', 600, 1110, 1.7, { rotation: -90 }),
          stamp('windkopf', 90, 600, 1.7),
          stamp('windkopf', 1110, 600, 1.7, { flip: true }),
          text('ORIENS', 600, 175, 30, { font: 'uncial', color: '#b5321f' }),
          text('OCCIDENS', 600, 1050, 30, { font: 'uncial', color: '#b5321f' }),
          text('ASIA', 600, 430, 40, { font: 'uncial', color: '#33508f' }),
          text('EVROPA', 400, 790, 34, { font: 'uncial', color: '#33508f', rotation: -20 }),
          text('AFRICA', 810, 690, 34, { font: 'uncial', color: '#33508f', rotation: 20 }),
          text('Mare magnum', 600, 1005, 22, { font: 'garamond', curve: 30 }),
        ],
      });
    },
  },
  {
    id: 'wildnis',
    name: 'Wildnis',
    description: 'Wälder, See, Sumpf, Höhle und ein Lager – ideal für Reisen über Land.',
    build: () =>
      createDrawing({
        background: 'wiese',
        frame: 'ranke',
        shapes: [
          area('dunkelwald', blob(330, 330, 280, 220, 101, 0.3)),
          area('wald', blob(1100, 300, 300, 200, 102, 0.3)),
          area('wasser', blob(760, 620, 170, 110, 103, 0.25)),
          area('sumpf', blob(340, 780, 200, 110, 104, 0.3)),
          area('fels', blob(1180, 790, 200, 120, 105, 0.3)),
          path('pfad', 5, wave(80, 900, 1420, 120, 12, 60, 106)),
          ...scatter(['baum-tanne', 'wald-tannen'], 330, 330, 240, 180, 26, 107, 0.8),
          ...scatter(['baum-rund', 'baumgruppe', 'baum-eiche'], 1100, 300, 260, 160, 22, 108, 0.8),
          ...scatter(['schilf', 'schilf', 'busch'], 340, 780, 160, 80, 8, 109, 0.8),
          stamp('bergkette', 1180, 790, 1),
          stamp('hoehle', 1260, 840, 0.8),
          stamp('lager', 720, 380, 1),
          stamp('ruine', 360, 300, 0.9),
          stamp('ruderboot', 760, 620, 0.8),
          stamp('wolf', 1000, 520, 0.7),
          stamp('hirsch', 560, 520, 0.7),
          stamp('wegweiser', 640, 760, 0.9),
          text('Dunkelforst', 330, 140, 34),
          text('Spiegelsee', 760, 720, 24, { font: 'garamond' }),
        ],
      }),
  },
  {
    id: 'sternenkarte',
    name: 'Sternenkarte',
    description: 'Nachthimmel mit Sternbildern, Mond und Sonne – für Astrologen und Himmelsreisen.',
    build: () => {
      const r = rng(121);
      const shapes: MapShape[] = [];
      const constellations = [
        [200, 260, 330, 200, 450, 280, 560, 230],
        [900, 200, 1000, 300, 1120, 260, 1220, 360, 1300, 300],
        [300, 700, 420, 640, 520, 760, 640, 700],
        [900, 650, 1000, 760, 1150, 720, 1200, 840],
      ];
      for (const points of constellations) {
        shapes.push(path('gold', 3, points));
        for (let i = 0; i < points.length; i += 2)
          shapes.push(stamp('stern', points[i]!, points[i + 1]!, 0.8 + r() * 0.6));
      }
      return createDrawing({
        background: 'nacht',
        frame: 'gold',
        shapes: [
          ...shapes,
          stamp('mond', 720, 480, 2),
          stamp('sonne', 1350, 120, 1.2),
          stamp('sterne', 700, 150, 1.4),
          text('Der Jäger', 380, 180, 28, { font: 'cinzel', color: '#e8d9a8' }),
          text('Die Waage', 1100, 200, 28, { font: 'cinzel', color: '#e8d9a8' }),
          text('Der Drache', 470, 830, 28, { font: 'cinzel', color: '#e8d9a8' }),
        ],
      });
    },
  },
];
