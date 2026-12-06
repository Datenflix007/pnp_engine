import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  buildNpcPrompt,
  createDemoWorld,
  createObjective,
  createQuest,
  createSession,
  createStage,
  graphEntities,
  layoutGraph,
  normalizeWorld,
  parseDice,
  parseNpcReply,
  projectForGuest,
  projectForPlayer,
  projectForScreen,
  rollDice,
  type Actor,
  type Command,
  type ReducerContext,
  type Session,
} from '../src/index.js';

function context(now = 1_000): ReducerContext {
  let counter = 0;
  return { now, random: () => 0.5, createId: (prefix) => `${prefix}_${++counter}` };
}

function run(session: Session, actor: Actor, command: Command, now = 1_000): Session {
  const result = applyCommand(session, actor, command, context(now));
  if (!result.ok) throw new Error(result.error);
  return result.session;
}

function setup() {
  let session = createSession(createDemoWorld(), {
    now: 0,
    createId: (p) => `${p}_${Math.random()}`,
  });
  const [mara, ivo] = Object.values(session.characters);
  session = run(
    session,
    { role: 'system' },
    { type: 'PLAYER_JOIN', playerId: 'p1', token: 't1', name: 'Anna', characterId: mara!.id },
  );
  session = run(
    session,
    { role: 'system' },
    { type: 'PLAYER_JOIN', playerId: 'p2', token: 't2', name: 'Ben', characterId: ivo!.id },
  );
  return { session, mara: mara!, ivo: ivo! };
}

describe('Würfel', () => {
  it('versteht deutsche und englische Notation', () => {
    expect(parseDice('2W6+3')?.normalized).toBe('2d6+3');
    expect(parseDice('d20')?.normalized).toBe('1d20');
    expect(parseDice('hallo')).toBeUndefined();
    expect(rollDice('3d6', () => 0)?.total).toBe(3);
    expect(rollDice('1d20-2', () => 0.999)?.total).toBe(18);
  });
});

describe('Welt', () => {
  it('normalisiert importierte Daten robust', () => {
    const world = normalizeWorld({
      name: 'X',
      items: [{ name: 'Seil', category: 'unsinn' }],
      maps: [{ locations: [{ x: 500 }] }],
    });
    expect(world.items[0]?.category).toBe('misc');
    expect(world.maps[0]?.locations[0]?.x).toBe(100);
    expect(() => normalizeWorld('kaputt')).toThrow();
  });
  it('überlebt einen JSON-Rundlauf der Demo-Welt', () => {
    const demo = createDemoWorld();
    expect(normalizeWorld(JSON.parse(JSON.stringify(demo)))).toEqual(demo);
  });
});

describe('Sitzung', () => {
  it('erzeugt Charaktere mit Startinventar aus Vorlagen', () => {
    const { mara } = setup();
    expect(mara.inventory.some((entry) => entry.itemId === 'dolch')).toBe(true);
    expect(mara.inventory.find((entry) => entry.itemId === 'brot')?.quantity).toBe(2);
  });

  it('verhindert, dass zwei Spieler denselben Charakter nehmen', () => {
    const { session, mara } = setup();
    const withThird = run(
      session,
      { role: 'system' },
      { type: 'PLAYER_JOIN', playerId: 'p3', token: 't3', name: 'Cem' },
    );
    const result = applyCommand(
      withThird,
      { role: 'player', playerId: 'p3' },
      { type: 'CHARACTER_CLAIM', characterId: mara.id },
      context(),
    );
    expect(result.ok).toBe(false);
  });

  it('Items benutzen, anlegen und übergeben', () => {
    const initial = setup();
    const { mara, ivo } = initial;
    let session = initial.session;
    session = run(
      session,
      { role: 'gm' },
      { type: 'CHARACTER_ADJUST', characterId: mara.id, hp: -5 },
    );
    session = run(
      session,
      { role: 'gm' },
      { type: 'ITEM_GIVE', characterId: mara.id, itemId: 'heiltrank', quantity: 2 },
    );
    const potion = session.characters[mara.id]!.inventory.find(
      (entry) => entry.itemId === 'heiltrank',
    )!;
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'ITEM_USE', uid: potion.uid },
    );
    expect(session.characters[mara.id]!.hp).toBe(11);
    expect(
      session.characters[mara.id]!.inventory.find((entry) => entry.itemId === 'heiltrank')
        ?.quantity,
    ).toBe(1);

    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'ITEM_TRANSFER', uid: potion.uid, quantity: 1, toCharacterId: ivo.id },
    );
    expect(
      session.characters[mara.id]!.inventory.some((entry) => entry.itemId === 'heiltrank'),
    ).toBe(false);
    expect(
      session.characters[ivo.id]!.inventory.find((entry) => entry.itemId === 'heiltrank')?.quantity,
    ).toBe(2);

    const dagger = session.characters[mara.id]!.inventory.find(
      (entry) => entry.itemId === 'dolch',
    )!;
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'ITEM_EQUIP', uid: dagger.uid, equipped: true },
    );
    expect(
      session.characters[mara.id]!.inventory.find((entry) => entry.uid === dagger.uid)?.equipped,
    ).toBe(true);
  });

  it('Spieler dürfen keine Spielleiter-Kommandos senden', () => {
    const { session, mara } = setup();
    const result = applyCommand(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'ITEM_GIVE', characterId: mara.id, itemId: 'schwert', quantity: 1 },
      context(),
    );
    expect(result.ok).toBe(false);
  });

  it('Abstimmung: Antworten sammeln, automatisch schließen, Ergebnis aufdecken', () => {
    let { session } = setup();
    session = run(
      session,
      { role: 'gm' },
      {
        type: 'EVENT_START',
        targets: 'all',
        spec: {
          kind: 'poll',
          question: 'Wohin?',
          options: ['A', 'B'],
          anonymous: true,
          durationSec: 30,
        },
      },
    );
    const eventId = session.events[0]!.id;
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'EVENT_RESPOND', eventId, response: { kind: 'vote', option: 1 } },
    );
    expect(projectForPlayer(session, 'p2')!.events[0]!.pollCounts).toBeUndefined();
    session = run(
      session,
      { role: 'player', playerId: 'p2' },
      { type: 'EVENT_RESPOND', eventId, response: { kind: 'vote', option: 1 } },
    );
    expect(session.events[0]!.status).toBe('closed');
    session = run(session, { role: 'gm' }, { type: 'EVENT_REVEAL', eventId, revealed: true });
    const view = projectForScreen(session).event!;
    expect(view.pollCounts).toEqual([0, 2]);
    expect(view.entries).toBeUndefined(); // anonym
  });

  it('Ereignisse laufen über TICK ab', () => {
    let { session } = setup();
    session = run(
      session,
      { role: 'gm' },
      {
        type: 'EVENT_START',
        targets: 'all',
        spec: { kind: 'qte', prompt: 'Los', mode: 'sequence', durationSec: 5, goal: 4 },
      },
      1_000,
    );
    expect(session.events[0]!.sequence).toHaveLength(4);
    session = run(session, { role: 'system' }, { type: 'TICK' }, 7_000);
    expect(session.events[0]!.status).toBe('closed');
  });

  it('Probe rechnet Attribut und Ausrüstung ein', () => {
    const initial = setup();
    const { mara } = initial;
    let session = initial.session;
    const dagger = session.characters[mara.id]!.inventory.find(
      (entry) => entry.itemId === 'dolch',
    )!;
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'ITEM_EQUIP', uid: dagger.uid, equipped: true },
    );
    session = run(
      session,
      { role: 'gm' },
      {
        type: 'EVENT_START',
        targets: ['p1'],
        spec: {
          kind: 'check',
          prompt: 'Klettern',
          attributeId: 'dex',
          dice: '1d20',
          difficulty: 15,
          hideDifficulty: true,
          durationSec: 0,
        },
      },
    );
    const eventId = session.events[0]!.id;
    expect(projectForPlayer(session, 'p1')!.events[0]!.spec).toMatchObject({ difficulty: 0 });
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'EVENT_RESPOND', eventId, response: { kind: 'check', roll: 11 } },
    );
    expect(session.events[0]!.responses.p1).toMatchObject({
      total: 16,
      bonus: 5,
      success: true,
      manual: true,
    });
  });
});

describe('Projektionen & Geheimhaltung', () => {
  it('Spieler sieht weder fremde Geheimnisse noch verborgene Orte oder Tokens', () => {
    const { session, ivo } = setup();
    const view = projectForPlayer(session, 'p1')!;
    const json = JSON.stringify(view);
    expect(json).not.toContain(ivo.secret);
    expect(json).not.toContain('t1');
    expect(json).not.toContain('Herrenhaus Ravenhill');
    expect(json).not.toContain('Öffnet die Kellertür'); // gmNotes
    expect(view.character?.secret).toContain('Waldrand');
    expect(view.npcs.map((npc) => npc.name)).not.toContain('Der Fremde');
    expect(JSON.stringify(projectForGuest(session))).not.toContain('secret');
  });

  it('private Nachrichten bleiben privat', () => {
    let { session } = setup();
    session = run(
      session,
      { role: 'gm' },
      { type: 'MESSAGE_SEND', to: 'p1', text: 'Nur für Anna' },
    );
    expect(JSON.stringify(projectForPlayer(session, 'p2'))).not.toContain('Nur für Anna');
    expect(JSON.stringify(projectForPlayer(session, 'p1'))).toContain('Nur für Anna');
    expect(JSON.stringify(projectForScreen(session))).not.toContain('Nur für Anna');
  });
});

describe('NPCs', () => {
  it('Spieler können sichtbare NPCs ansprechen, verborgene nicht', () => {
    let { session } = setup();
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'MESSAGE_SEND', to: 'npc:npc_marga', text: 'Hallo Marga' },
    );
    const failed = applyCommand(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'MESSAGE_SEND', to: 'npc:npc_fremder', text: 'Wer bist du?' },
      context(),
    );
    expect(failed.ok).toBe(false);
    session = run(
      session,
      { role: 'system' },
      {
        type: 'NPC_AUTO_SAY',
        npcId: 'npc_marga',
        to: 'p1',
        text: 'Na, Schätzchen?',
        memory: 'Anna war freundlich',
      },
    );
    expect(projectForPlayer(session, 'p1')!.messages.at(-1)).toMatchObject({
      from: 'npc:npc_marga',
      text: 'Na, Schätzchen?',
    });
    expect(session.npcs.npc_marga!.memory).toEqual(['Anna war freundlich']);
  });

  it('baut einen Prompt mit Persönlichkeit und wertet JSON-Antworten aus', () => {
    const { session } = setup();
    const prompt = buildNpcPrompt(session, {
      npcId: 'npc_marga',
      incoming: { from: 'p1', text: 'Wo sind die Kinder?' },
    })!;
    expect(prompt.system).toContain('Wirtin Marga');
    expect(prompt.system).toContain('Schätzchen');
    expect(prompt.user).toContain('Wo sind die Kinder?');
    expect(
      parseNpcReply(
        'Klar: {"sagt":"Keine Ahnung.","handlung":"wischt den Tresen","haltung":1,"merken":""}',
      ),
    ).toMatchObject({ speech: 'Keine Ahnung.', attitudeChange: 1 });
    expect(parseNpcReply('Einfach Text').speech).toBe('Einfach Text');
  });
});

describe('Unterwürfeln und Zähler', () => {
  it('Probe mit Unterwürfeln: Wurf ≤ Attribut + Modifikator', () => {
    const initial = setup();
    let session = initial.session;
    session = run(
      session,
      { role: 'gm' },
      {
        type: 'EVENT_START',
        targets: ['p1'],
        spec: {
          kind: 'check',
          prompt: 'Spur lesen',
          attributeId: 'dex',
          dice: '1d6',
          rollUnder: true,
          difficulty: -1,
          hideDifficulty: false,
          durationSec: 0,
        },
      },
    );
    const eventId = session.events[0]!.id;
    session = run(
      session,
      { role: 'player', playerId: 'p1' },
      { type: 'EVENT_RESPOND', eventId, response: { kind: 'check', roll: 3 } },
    );
    // Mara: Geschick 4, Modifikator −1 → Ziel 3
    expect(session.events[0]!.responses.p1).toMatchObject({ roll: 3, target: 3, success: true });
  });

  it('Zähler werden begrenzt und nur öffentliche an Spieler projiziert', () => {
    const world = createDemoWorld();
    world.trackers = [
      {
        id: 'ansehen',
        name: 'Ansehen',
        icon: '🏛️',
        min: 0,
        max: 4,
        start: 1,
        public: true,
        clock: false,
        description: '',
      },
      {
        id: 'geheim',
        name: 'Geheim',
        icon: '🕯️',
        min: 0,
        max: 6,
        start: 0,
        public: false,
        clock: true,
        description: '',
      },
    ];
    let session = createSession(world, { now: 0, createId: (p) => `${p}_${Math.random()}` });
    session = run(
      session,
      { role: 'system' },
      { type: 'PLAYER_JOIN', playerId: 'p1', token: 't', name: 'A' },
    );
    session = run(session, { role: 'gm' }, { type: 'TRACKER_SET', trackerId: 'ansehen', value: 9 });
    expect(session.trackers.ansehen).toBe(4);
    const view = projectForPlayer(session, 'p1')!;
    expect(view.trackers.map((tracker) => tracker.id)).toEqual(['ansehen']);
    expect(
      applyCommand(
        session,
        { role: 'player', playerId: 'p1' },
        { type: 'TRACKER_SET', trackerId: 'ansehen', value: 0 },
        context(),
      ).ok,
    ).toBe(false);
  });
});

describe('Beziehungsnetz', () => {
  it('normalisiert Relationen, verwirft Selbstbezüge und liefert alle Knoten', () => {
    const world = normalizeWorld({
      ...createDemoWorld(),
      graphNodes: [{ id: 'orden', label: 'Orden' }],
      relations: [
        { from: 'npc:npc_marga', to: 'node:orden', kind: 'member', label: 'Mitglied' },
        { from: 'npc:npc_marga', to: 'npc:npc_marga', kind: 'ally' },
        { from: 'npc:npc_anselm', to: 'tpl:tpl_jaegerin', kind: 'quatsch' },
      ],
    });
    expect(world.relations).toHaveLength(2);
    expect(world.relations[1]?.kind).toBe('knows');
    const keys = graphEntities(world).map((entity) => entity.key);
    expect(keys).toContain('node:orden');
    expect(keys).toContain('loc:loc_platz');
  });

  it('Kraft-Layout hält Knoten im Feld und zieht verbundene zusammen', () => {
    const keys = ['a', 'b', 'c', 'd'];
    const layout = layoutGraph(keys, [{ from: 'a', to: 'b' }]);
    for (const key of keys) {
      expect(layout[key]!.x).toBeGreaterThanOrEqual(40);
      expect(layout[key]!.x).toBeLessThanOrEqual(960);
    }
    const distance = (p: string, q: string) =>
      Math.hypot(layout[p]!.x - layout[q]!.x, layout[p]!.y - layout[q]!.y);
    expect(distance('a', 'b')).toBeLessThan(distance('c', 'd') * 1.5);
  });
});

describe('Kapitel und Quests', () => {
  function questWorld() {
    const world = createDemoWorld();
    world.quests = [
      createQuest({
        id: 'q1',
        title: 'Die Kinder finden',
        main: true,
        objectives: [
          createObjective({ id: 'o1', text: 'Spur aufnehmen' }),
          createObjective({ id: 'o2', text: 'Geheimer Gang', hidden: true }),
        ],
        rewardItems: [{ itemId: 'heiltrank', quantity: 1 }],
        rewardGold: 10,
      }),
      createQuest({ id: 'q2', title: 'Nebenquest' }),
    ];
    world.stages = [
      createStage({
        id: 's1',
        title: 'Ankunft',
        intro: 'Nebel …',
        questIds: ['q1'],
        mapId: 'map_keller',
      }),
    ];
    return world;
  }

  it('Kapitel starten schaltet Quests frei, wechselt Karte und zeigt Titelkarte', () => {
    let session = createSession(questWorld(), { now: 0, createId: (p) => `${p}_${Math.random()}` });
    session = run(
      session,
      { role: 'system' },
      {
        type: 'PLAYER_JOIN',
        playerId: 'p1',
        token: 't',
        name: 'A',
        characterId: Object.keys(session.characters)[0]!,
      },
    );
    expect(projectForPlayer(session, 'p1')!.quests).toHaveLength(0);
    session = run(session, { role: 'gm' }, { type: 'STAGE_START', stageId: 's1' });
    expect(session.activeMapId).toBe('map_keller');
    expect(session.presentation.mode).toBe('stage');
    const view = projectForPlayer(session, 'p1')!;
    expect(view.stage).toMatchObject({ title: 'Ankunft', number: 1, label: 'Kapitel' });
    expect(view.quests.map((quest) => quest.id)).toEqual(['q1']);
    // Verborgenes Ziel bleibt verborgen, bis es aufgedeckt oder erledigt wird.
    expect(view.quests[0]!.objectives.map((objective) => objective.id)).toEqual(['o1']);
    session = run(
      session,
      { role: 'gm' },
      { type: 'QUEST_OBJECTIVE', questId: 'q1', objectiveId: 'o2', done: true },
    );
    expect(
      projectForPlayer(session, 'p1')!.quests[0]!.objectives.map((objective) => objective.id),
    ).toEqual(['o1', 'o2']);
  });

  it('Belohnung geht einmalig an die gewählten Charaktere', () => {
    let session = createSession(questWorld(), { now: 0, createId: (p) => `${p}_${Math.random()}` });
    const characterId = Object.keys(session.characters)[0]!;
    const gold = session.characters[characterId]!.gold;
    session = run(
      session,
      { role: 'gm' },
      { type: 'QUEST_SET_STATUS', questId: 'q1', status: 'completed' },
    );
    session = run(
      session,
      { role: 'gm' },
      { type: 'QUEST_REWARD', questId: 'q1', characterIds: [characterId] },
    );
    expect(session.characters[characterId]!.gold).toBe(gold + 10);
    expect(
      session.characters[characterId]!.inventory.some((entry) => entry.itemId === 'heiltrank'),
    ).toBe(true);
    expect(
      applyCommand(
        session,
        { role: 'gm' },
        { type: 'QUEST_REWARD', questId: 'q1', characterIds: [characterId] },
        context(),
      ).ok,
    ).toBe(false);
  });

  it('Theme wird normalisiert und an Spieler projiziert', () => {
    const world = normalizeWorld({
      ...createDemoWorld(),
      theme: { displayFont: 'cinzel', palette: 'nacht', baseFontSize: 99, accentColor: 'rot' },
    });
    expect(world.theme).toMatchObject({
      displayFont: 'cinzel',
      palette: 'nacht',
      baseFontSize: 22,
      accentColor: '',
    });
    const session = createSession(world, { now: 0, createId: (p) => `${p}_${Math.random()}` });
    expect(projectForScreen(session).theme.palette).toBe('nacht');
  });
});

describe('Kartenzeichnung', () => {
  it('normalisiert Formen tolerant und verwirft Unbrauchbares', async () => {
    const { normalizeDrawing } = await import('../src/index.js');
    const drawing = normalizeDrawing({
      width: 99999,
      background: 'see',
      grid: { kind: 'hex', size: 40 },
      shapes: [
        { kind: 'terrain', terrain: 'wald', width: 50, points: [1, 2, 3.333, 4] },
        { kind: 'terrain', points: [1, 2, 3] },
        { kind: 'stamp', stamp: 'burg', x: 10, y: 20, scale: 2 },
        { kind: 'text', text: '' },
        { kind: 'text', text: 'Morhaven', color: 'rot' },
        { kind: 'unbekannt' },
      ],
    });
    expect(drawing?.width).toBe(6000);
    expect(drawing?.grid.kind).toBe('hex');
    expect(drawing?.shapes.map((shape) => shape.kind)).toEqual(['terrain', 'stamp', 'text']);
    const text = drawing?.shapes[2];
    expect(text?.kind === 'text' && text.color).toBe('#2b2118');
    expect(normalizeDrawing('kaputt')).toBeUndefined();
  });
});
