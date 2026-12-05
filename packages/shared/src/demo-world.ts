import {
  createCharacterTemplate,
  createEmptyWorld,
  createEventTemplate,
  createHandout,
  createItem,
  createLocation,
  createMap,
  createNpc,
} from './factory.js';
import type { World } from './world.js';

/** Beispielkampagne, die beim ersten Serverstart angelegt wird. */
export function createDemoWorld(): World {
  const world = createEmptyWorld('Das Geheimnis von Ravenhill');
  world.id = 'world_ravenhill_demo';
  world.description =
    'Ein Dorf im Nebel, verschwundene Kinder und ein Herrenhaus, das seit Jahren leer steht.';
  world.currencyName = 'Taler';

  world.items = [
    createItem({
      id: 'heiltrank',
      name: 'Heiltrank',
      icon: '🧪',
      category: 'consumable',
      description: 'Bitter, aber wirksam. Heilt 4 LP.',
      stackable: true,
      usable: true,
      consumeOnUse: true,
      effects: [{ kind: 'heal', amount: 4 }],
      value: 15,
      weight: 0.5,
    }),
    createItem({
      id: 'fackel',
      name: 'Fackel',
      icon: '🔥',
      category: 'tool',
      description: 'Brennt etwa eine Stunde.',
      stackable: true,
      value: 1,
      weight: 1,
    }),
    createItem({
      id: 'dolch',
      name: 'Dolch',
      icon: '🗡️',
      category: 'weapon',
      description: 'Klein, leise, scharf. +1 Geschick, solange in der Hand.',
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: 'dex', amount: 1 }],
      value: 8,
      weight: 1,
    }),
    createItem({
      id: 'schwert',
      name: 'Langschwert',
      icon: '⚔️',
      category: 'weapon',
      description: '+1 Stärke, solange in der Hand.',
      equippable: true,
      slot: 'hand',
      effects: [{ kind: 'attribute', attributeId: 'str', amount: 1 }],
      value: 25,
      weight: 3,
    }),
    createItem({
      id: 'lederruestung',
      name: 'Lederrüstung',
      icon: '🦺',
      category: 'armor',
      description: 'Abgetragen, aber robust.',
      equippable: true,
      slot: 'body',
      value: 20,
      weight: 5,
    }),
    createItem({
      id: 'brot',
      name: 'Proviant',
      icon: '🍞',
      category: 'consumable',
      description: 'Brot und Käse für einen Tag. Heilt 1 LP.',
      stackable: true,
      usable: true,
      consumeOnUse: true,
      effects: [{ kind: 'heal', amount: 1 }],
      value: 1,
      weight: 0.5,
    }),
    createItem({
      id: 'eisenschluessel',
      name: 'Rostiger Eisenschlüssel',
      icon: '🗝️',
      category: 'key',
      rarity: 'uncommon',
      description: 'Trägt das Wappen eines Raben.',
      gmNotes: 'Öffnet die Kellertür des Herrenhauses.',
    }),
    createItem({
      id: 'tagebuch',
      name: 'Tagebuch der Lady Ravenhill',
      icon: '📔',
      category: 'quest',
      rarity: 'rare',
      description: 'Viele Seiten sind herausgerissen.',
      gmNotes: 'Verweist auf das Ritual in der Neumondnacht.',
    }),
    createItem({
      id: 'silberamulett',
      name: 'Silberamulett',
      icon: '🧿',
      category: 'treasure',
      rarity: 'epic',
      description: 'Fühlt sich kalt an. +1 Verstand, solange getragen.',
      equippable: true,
      slot: 'accessory',
      effects: [{ kind: 'attribute', attributeId: 'int', amount: 1 }],
      value: 120,
    }),
    createItem({
      id: 'muenzbeutel',
      name: 'Münzbeutel',
      icon: '💰',
      category: 'treasure',
      description: 'Klimpert. Öffnen bringt 10 Taler.',
      usable: true,
      consumeOnUse: true,
      effects: [{ kind: 'gold', amount: 10 }],
    }),
  ];

  const template = (partial: Parameters<typeof createCharacterTemplate>[1]) =>
    createCharacterTemplate(world, partial);
  world.characterTemplates = [
    template({
      id: 'tpl_jaegerin',
      name: 'Mara Falkenblick',
      concept: 'Jägerin',
      portrait: '🏹',
      color: '#3f8f5b',
      description: 'Kennt jeden Pfad im Wald.',
      attributes: { str: 2, dex: 4, int: 2, cha: 1 },
      maxHp: 12,
      gold: 5,
      inventorySlots: 10,
      startingItems: [
        { itemId: 'dolch', quantity: 1 },
        { itemId: 'brot', quantity: 2 },
        { itemId: 'fackel', quantity: 2 },
      ],
      abilities: [
        { name: 'Fährtenlesen', description: 'Einmal pro Szene eine Spur automatisch finden.' },
      ],
      secret:
        'Du hast die verschwundenen Kinder am Abend vor ihrem Verschwinden am Waldrand gesehen – mit einem Mann in schwarzem Mantel.',
    }),
    template({
      id: 'tpl_gelehrter',
      name: 'Bruder Ivo',
      concept: 'Gelehrter',
      portrait: '📜',
      color: '#4a6fa5',
      description: 'Hat mehr Bücher als Freunde gelesen.',
      attributes: { str: 1, dex: 1, int: 5, cha: 2 },
      maxHp: 8,
      gold: 12,
      inventorySlots: 8,
      startingItems: [
        { itemId: 'heiltrank', quantity: 1 },
        { itemId: 'fackel', quantity: 1 },
      ],
      abilities: [{ name: 'Belesen', description: '+2 auf Proben zu Geschichte und Okkultem.' }],
      secret:
        'Dein Orden hat dich geschickt, um das Tagebuch der Lady Ravenhill zu bergen – um jeden Preis.',
    }),
    template({
      id: 'tpl_soeldner',
      name: 'Gerold Eisenfaust',
      concept: 'Söldner',
      portrait: '🛡️',
      color: '#a54a4a',
      description: 'Narben erzählen Geschichten.',
      attributes: { str: 5, dex: 2, int: 1, cha: 1 },
      maxHp: 16,
      gold: 3,
      inventorySlots: 10,
      startingItems: [
        { itemId: 'schwert', quantity: 1 },
        { itemId: 'lederruestung', quantity: 1 },
        { itemId: 'brot', quantity: 1 },
      ],
      abilities: [{ name: 'Standhaft', description: 'Einmal pro Kampf einen Treffer ignorieren.' }],
      secret: 'Du schuldest dem Herrn von Ravenhill noch einen Gefallen. Er ist angeblich tot.',
    }),
    template({
      id: 'tpl_gauklerin',
      name: 'Lilo Glitzerfinger',
      concept: 'Gauklerin',
      portrait: '🎭',
      color: '#a5844a',
      description: 'Lacht, lügt und stiehlt – meistens in dieser Reihenfolge.',
      attributes: { str: 1, dex: 3, int: 2, cha: 5 },
      maxHp: 10,
      gold: 20,
      inventorySlots: 12,
      startingItems: [
        { itemId: 'dolch', quantity: 1 },
        { itemId: 'muenzbeutel', quantity: 1 },
      ],
      abilities: [
        {
          name: 'Silberzunge',
          description: 'Einmal pro Sitzung eine misslungene Charisma-Probe wiederholen.',
        },
      ],
      secret:
        'Der Rostige Eisenschlüssel, nach dem alle suchen werden – du hast ihn vor Jahren beim Spielen verloren. Im Brunnen.',
    }),
  ];

  const dorf = createMap({
    id: 'map_ravenhill',
    name: 'Ravenhill und Umgebung',
    description: 'Das Dorf und seine Umgebung.',
    aspect: 1.5,
  });
  dorf.locations = [
    createLocation({
      id: 'loc_platz',
      name: 'Dorfplatz',
      icon: '⛲',
      x: 48,
      y: 52,
      description: 'Ein alter Brunnen, Krähen auf jedem Dach.',
      connections: ['loc_taverne', 'loc_kapelle', 'loc_muehle', 'loc_wald'],
      gmNotes: 'Im Brunnen liegt der Eisenschlüssel.',
      loot: [{ itemId: 'eisenschluessel', quantity: 1 }],
    }),
    createLocation({
      id: 'loc_taverne',
      name: 'Taverne „Zum Krähennest“',
      icon: '🍺',
      x: 30,
      y: 40,
      description: 'Warm, laut, voller Gerüchte.',
      connections: ['loc_platz'],
      loot: [{ itemId: 'brot', quantity: 3 }],
    }),
    createLocation({
      id: 'loc_kapelle',
      name: 'Kapelle',
      icon: '⛪',
      x: 64,
      y: 34,
      description: 'Kerzenwachs und Weihrauch.',
      connections: ['loc_platz', 'loc_friedhof'],
      loot: [{ itemId: 'heiltrank', quantity: 2 }],
    }),
    createLocation({
      id: 'loc_friedhof',
      name: 'Friedhof',
      icon: '🪦',
      x: 78,
      y: 22,
      hiddenAtStart: true,
      description: 'Ein frisch geöffnetes Grab.',
      connections: ['loc_kapelle', 'loc_herrenhaus'],
    }),
    createLocation({
      id: 'loc_muehle',
      name: 'Alte Mühle',
      icon: '🌾',
      x: 26,
      y: 72,
      description: 'Das Rad steht still.',
      connections: ['loc_platz', 'loc_wald'],
    }),
    createLocation({
      id: 'loc_wald',
      name: 'Krähenwald',
      icon: '🌲',
      x: 60,
      y: 78,
      description: 'Nebel zwischen den Stämmen.',
      connections: ['loc_platz', 'loc_muehle', 'loc_herrenhaus'],
    }),
    createLocation({
      id: 'loc_herrenhaus',
      name: 'Herrenhaus Ravenhill',
      icon: '🏚️',
      x: 86,
      y: 62,
      hiddenAtStart: true,
      color: '#8b2e2e',
      description: 'Zerbrochene Fenster, ein Licht im Keller.',
      connections: ['loc_wald', 'loc_friedhof'],
      linkedMapId: 'map_keller',
      loot: [{ itemId: 'tagebuch', quantity: 1 }],
    }),
  ];
  const keller = createMap({ id: 'map_keller', name: 'Keller des Herrenhauses', aspect: 1.2 });
  keller.locations = [
    createLocation({
      id: 'loc_treppe',
      name: 'Kellertreppe',
      icon: '🪜',
      x: 15,
      y: 50,
      connections: ['loc_gewoelbe'],
    }),
    createLocation({
      id: 'loc_gewoelbe',
      name: 'Gewölbe',
      icon: '🕯️',
      x: 45,
      y: 45,
      hiddenAtStart: true,
      connections: ['loc_treppe', 'loc_ritual'],
    }),
    createLocation({
      id: 'loc_ritual',
      name: 'Ritualkammer',
      icon: '🔮',
      x: 80,
      y: 55,
      hiddenAtStart: true,
      color: '#6a2c91',
      connections: ['loc_gewoelbe'],
      loot: [{ itemId: 'silberamulett', quantity: 1 }],
    }),
  ];
  world.maps = [dorf, keller];

  world.npcs = [
    createNpc({
      id: 'npc_marga',
      name: 'Wirtin Marga',
      portrait: '👩‍🍳',
      color: '#b5651d',
      description: 'Kräftige Wirtin mit wachem Blick.',
      personality:
        'Herzlich, resolut, redet gern und viel, nennt Gäste „Schätzchen“. Misstraut Fremden in schwarzen Mänteln.',
      goals: 'Will, dass die Kinder gefunden werden – eines davon ist ihr Neffe Tobi.',
      secrets: 'Hat gesehen, wie Pater Anselm nachts zum Friedhof ging.',
      mapId: 'map_ravenhill',
      locationId: 'loc_taverne',
      autoReply: true,
    }),
    createNpc({
      id: 'npc_anselm',
      name: 'Pater Anselm',
      portrait: '🧓',
      color: '#5b5b8f',
      description: 'Ein alter Priester mit zitternden Händen.',
      personality:
        'Leise, ausweichend, zitiert gern Schriftstellen. Wird nervös, wenn das Herrenhaus erwähnt wird.',
      goals: 'Will verhindern, dass jemand das Herrenhaus betritt.',
      secrets: 'Hat Lady Ravenhill einst bei einem Ritual geholfen und bereut es zutiefst.',
      mapId: 'map_ravenhill',
      locationId: 'loc_kapelle',
    }),
    createNpc({
      id: 'npc_fremder',
      name: 'Der Fremde',
      portrait: '🕴️',
      color: '#222222',
      description: 'Ein Mann in schwarzem Mantel.',
      personality: 'Höflich, kalt, spricht in Rätseln.',
      goals: 'Will das Ritual in der Neumondnacht vollenden.',
      secrets: 'Ist der totgeglaubte Herr von Ravenhill.',
      mapId: 'map_ravenhill',
      locationId: 'loc_friedhof',
      hiddenAtStart: true,
    }),
  ];

  world.handouts = [
    createHandout({
      id: 'ho_aushang',
      title: 'Aushang am Brunnen',
      text: 'VERMISST\n\nTobi (7), Greta (9) und Hannes (8).\nZuletzt gesehen am Waldrand.\n\nBelohnung: 50 Taler.\n– Der Gemeinderat',
    }),
    createHandout({
      id: 'ho_tagebuch',
      title: 'Eine Seite aus dem Tagebuch',
      text: '„… in der Nacht ohne Mond öffnet sich die Tür. Drei Seelen, rein und jung, und er kehrt zurück …“',
    }),
  ];

  world.eventTemplates = [
    createEventTemplate({
      id: 'evt_weg',
      name: 'Wohin zuerst?',
      spec: {
        kind: 'poll',
        question: 'Wohin geht ihr zuerst?',
        options: ['Taverne', 'Kapelle', 'Wald'],
        anonymous: false,
        durationSec: 45,
      },
    }),
    createEventTemplate({
      id: 'evt_tuer',
      name: 'Tür aufbrechen',
      spec: {
        kind: 'qte',
        prompt: 'Die Tür klemmt! Hämmert dagegen!',
        mode: 'mash',
        durationSec: 8,
        goal: 30,
      },
    }),
    createEventTemplate({
      id: 'evt_falle',
      name: 'Falle ausweichen',
      spec: {
        kind: 'qte',
        prompt: 'Eine Klinge schwingt aus der Wand!',
        mode: 'reaction',
        durationSec: 8,
        goal: 600,
      },
    }),
    createEventTemplate({
      id: 'evt_siegel',
      name: 'Siegel nachzeichnen',
      spec: {
        kind: 'qte',
        prompt: 'Zeichnet das Siegel nach, bevor es erlischt!',
        mode: 'sequence',
        durationSec: 10,
        goal: 5,
      },
    }),
    createEventTemplate({
      id: 'evt_wahrnehmung',
      name: 'Wahrnehmung',
      spec: {
        kind: 'check',
        prompt: 'Bemerkt ihr etwas Ungewöhnliches?',
        attributeId: 'int',
        dice: '1d20',
        rollUnder: false,
        difficulty: 14,
        hideDifficulty: true,
        durationSec: 0,
      },
    }),
    createEventTemplate({
      id: 'evt_ritual',
      name: 'Ritual-Countdown',
      spec: { kind: 'timer', label: 'Bis Mitternacht', durationSec: 300 },
    }),
  ];
  world.updatedAt = Date.now();
  return world;
}
