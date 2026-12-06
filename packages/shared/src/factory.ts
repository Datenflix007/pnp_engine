import {
  EQUIP_SLOTS,
  ITEM_CATEGORIES,
  ITEM_RARITIES,
  RELATION_KINDS,
  THEME_BODY_FONTS,
  THEME_DISPLAY_FONTS,
  THEME_PALETTES,
  THEME_SCREEN_BACKGROUNDS,
  WORLD_SCHEMA_VERSION,
  type AttributeDef,
  type CharacterTemplate,
  type EventSpec,
  type EventTemplate,
  type GraphNode,
  type GameMap,
  type Handout,
  type ItemDef,
  type ItemEffect,
  type ItemStack,
  type MapDrawing,
  type MapLocation,
  type MapShape,
  type NpcDef,
  type Quest,
  type QuestObjective,
  type Stage,
  type WorldTheme,
  type Relation,
  type TrackerDef,
  type World,
} from './world.js';

/** Kurze, gut lesbare Zufalls-ID. */
export function createId(prefix = ''): string {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return prefix ? `${prefix}_${random}` : random;
}

export function createAttribute(partial: Partial<AttributeDef> = {}): AttributeDef {
  return {
    id: partial.id ?? createId('attr'),
    name: partial.name ?? 'Neues Attribut',
    short: partial.short ?? 'ATT',
    min: partial.min ?? 0,
    max: partial.max ?? 5,
    default: partial.default ?? 1,
  };
}

export function createTracker(partial: Partial<TrackerDef> = {}): TrackerDef {
  const min = partial.min ?? 0;
  const max = Math.max(min, partial.max ?? 4);
  return {
    id: partial.id ?? createId('trk'),
    name: partial.name ?? 'Neuer Zähler',
    icon: partial.icon ?? '⏳',
    min,
    max,
    start: Math.min(max, Math.max(min, partial.start ?? min)),
    public: partial.public ?? true,
    clock: partial.clock ?? false,
    description: partial.description ?? '',
  };
}

export function createItem(partial: Partial<ItemDef> = {}): ItemDef {
  return {
    id: partial.id ?? createId('item'),
    name: partial.name ?? 'Neuer Gegenstand',
    description: partial.description ?? '',
    category: partial.category ?? 'misc',
    icon: partial.icon ?? '📦',
    rarity: partial.rarity ?? 'common',
    weight: partial.weight ?? 0,
    value: partial.value ?? 0,
    stackable: partial.stackable ?? false,
    equippable: partial.equippable ?? false,
    ...(partial.slot === undefined ? {} : { slot: partial.slot }),
    usable: partial.usable ?? false,
    consumeOnUse: partial.consumeOnUse ?? false,
    effects: partial.effects ?? [],
    gmNotes: partial.gmNotes ?? '',
  };
}

export function createCharacterTemplate(
  world: Pick<World, 'attributes'>,
  partial: Partial<CharacterTemplate> = {},
): CharacterTemplate {
  const attributes: Record<string, number> = {};
  for (const attribute of world.attributes) {
    attributes[attribute.id] = partial.attributes?.[attribute.id] ?? attribute.default;
  }
  return {
    id: partial.id ?? createId('tpl'),
    name: partial.name ?? 'Neuer Charakter',
    concept: partial.concept ?? '',
    description: partial.description ?? '',
    portrait: partial.portrait ?? '🧙',
    ...(partial.imageUrl === undefined ? {} : { imageUrl: partial.imageUrl }),
    color: partial.color ?? '#c9a227',
    attributes,
    maxHp: partial.maxHp ?? 10,
    gold: partial.gold ?? 0,
    inventorySlots: partial.inventorySlots ?? 0,
    startingItems: partial.startingItems ?? [],
    abilities: partial.abilities ?? [],
    secret: partial.secret ?? '',
    gmNotes: partial.gmNotes ?? '',
  };
}

export function createNpc(partial: Partial<NpcDef> = {}): NpcDef {
  return {
    id: partial.id ?? createId('npc'),
    name: partial.name ?? 'Neuer NPC',
    portrait: partial.portrait ?? '🧑',
    ...(partial.imageUrl === undefined ? {} : { imageUrl: partial.imageUrl }),
    color: partial.color ?? '#8a6d3b',
    description: partial.description ?? '',
    personality: partial.personality ?? '',
    goals: partial.goals ?? '',
    secrets: partial.secrets ?? '',
    ...(partial.mapId === undefined ? {} : { mapId: partial.mapId }),
    ...(partial.locationId === undefined ? {} : { locationId: partial.locationId }),
    hiddenAtStart: partial.hiddenAtStart ?? false,
    autoReply: partial.autoReply ?? false,
    gmNotes: partial.gmNotes ?? '',
  };
}

export const DEFAULT_THEME: WorldTheme = {
  displayFont: 'grenze',
  bodyFont: 'alegreya',
  palette: 'fresko',
  accentColor: '',
  primaryColor: '',
  screenBackground: 'gewoelbe',
  baseFontSize: 17,
  stageLabel: 'Kapitel',
};

export function createObjective(partial: Partial<QuestObjective> = {}): QuestObjective {
  return {
    id: partial.id ?? createId('obj'),
    text: partial.text ?? 'Neues Ziel',
    hidden: partial.hidden ?? false,
    optional: partial.optional ?? false,
  };
}

export function createQuest(partial: Partial<Quest> = {}): Quest {
  return {
    id: partial.id ?? createId('quest'),
    title: partial.title ?? 'Neue Quest',
    description: partial.description ?? '',
    main: partial.main ?? false,
    ...(partial.giverNpcId === undefined ? {} : { giverNpcId: partial.giverNpcId }),
    objectives: partial.objectives ?? [createObjective()],
    rewardItems: partial.rewardItems ?? [],
    rewardGold: partial.rewardGold ?? 0,
    rewardText: partial.rewardText ?? '',
    gmNotes: partial.gmNotes ?? '',
  };
}

export function createStage(partial: Partial<Stage> = {}): Stage {
  return {
    id: partial.id ?? createId('stage'),
    title: partial.title ?? 'Neues Kapitel',
    intro: partial.intro ?? '',
    ...(partial.mapId === undefined ? {} : { mapId: partial.mapId }),
    questIds: partial.questIds ?? [],
    ...(partial.handoutId === undefined ? {} : { handoutId: partial.handoutId }),
    gmNotes: partial.gmNotes ?? '',
  };
}

export function createRelation(
  partial: Partial<Relation> & Pick<Relation, 'from' | 'to'>,
): Relation {
  return {
    id: partial.id ?? createId('rel'),
    from: partial.from,
    to: partial.to,
    kind: partial.kind ?? 'knows',
    label: partial.label ?? '',
    notes: partial.notes ?? '',
    secret: partial.secret ?? false,
  };
}

export function createGraphNode(partial: Partial<GraphNode> = {}): GraphNode {
  return {
    id: partial.id ?? createId('node'),
    label: partial.label ?? 'Neue Gruppe',
    icon: partial.icon ?? '⚑',
    color: partial.color ?? '#7a3b22',
    description: partial.description ?? '',
  };
}

export function createLocation(partial: Partial<MapLocation> = {}): MapLocation {
  return {
    id: partial.id ?? createId('loc'),
    name: partial.name ?? 'Neuer Ort',
    description: partial.description ?? '',
    x: partial.x ?? 50,
    y: partial.y ?? 50,
    icon: partial.icon ?? '📍',
    color: partial.color ?? '#c9a227',
    hiddenAtStart: partial.hiddenAtStart ?? false,
    gmNotes: partial.gmNotes ?? '',
    connections: partial.connections ?? [],
    loot: partial.loot ?? [],
    ...(partial.linkedMapId === undefined ? {} : { linkedMapId: partial.linkedMapId }),
  };
}

export function createMap(partial: Partial<GameMap> = {}): GameMap {
  return {
    id: partial.id ?? createId('map'),
    name: partial.name ?? 'Neue Karte',
    description: partial.description ?? '',
    ...(partial.imageUrl === undefined ? {} : { imageUrl: partial.imageUrl }),
    aspect: partial.aspect ?? 1.5,
    locations: partial.locations ?? [],
    ...(partial.drawing === undefined ? {} : { drawing: partial.drawing }),
  };
}

export function createDrawing(partial: Partial<MapDrawing> = {}): MapDrawing {
  return {
    width: partial.width ?? 1500,
    height: partial.height ?? 1000,
    background: partial.background ?? 'pergament',
    frame: partial.frame ?? 'linie',
    grid: partial.grid ?? { kind: 'none', size: 60, opacity: 0.25 },
    shapes: partial.shapes ?? [],
  };
}

function normalizeNumbers(value: unknown): number[] {
  return (Array.isArray(value) ? value : [])
    .map((entry) =>
      typeof entry === 'number' && Number.isFinite(entry) ? Math.round(entry * 10) / 10 : NaN,
    )
    .filter((entry) => !Number.isNaN(entry));
}

/** Toleranter Import einer Kartenzeichnung; unbrauchbare Formen werden verworfen. */
export function normalizeDrawing(value: unknown): MapDrawing | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const n = (input: unknown, fallback: number, min: number, max: number) =>
    typeof input === 'number' && Number.isFinite(input)
      ? Math.min(max, Math.max(min, input))
      : fallback;
  const s = (input: unknown, fallback = '') => (typeof input === 'string' ? input : fallback);
  const gridRaw = (typeof raw.grid === 'object' && raw.grid !== null ? raw.grid : {}) as Record<
    string,
    unknown
  >;
  const gridKind = gridRaw.kind === 'square' || gridRaw.kind === 'hex' ? gridRaw.kind : 'none';
  const shapes: MapShape[] = [];
  for (const entry of Array.isArray(raw.shapes) ? raw.shapes : []) {
    if (typeof entry !== 'object' || entry === null) continue;
    const shape = entry as Record<string, unknown>;
    const id = s(shape.id) || createId('shape');
    if (shape.kind === 'terrain' || shape.kind === 'path') {
      const points = normalizeNumbers(shape.points);
      if (points.length < 2 || points.length % 2 !== 0) continue;
      if (shape.kind === 'terrain')
        shapes.push({
          id,
          kind: 'terrain',
          terrain: s(shape.terrain, 'land') || 'land',
          width: n(shape.width, 40, 1, 600),
          closed: shape.closed === true,
          points,
        });
      else
        shapes.push({
          id,
          kind: 'path',
          style: s(shape.style, 'weg') || 'weg',
          width: n(shape.width, 8, 1, 200),
          points,
        });
    } else if (shape.kind === 'stamp') {
      shapes.push({
        id,
        kind: 'stamp',
        stamp: s(shape.stamp, 'baum-rund') || 'baum-rund',
        x: n(shape.x, 0, -10000, 10000),
        y: n(shape.y, 0, -10000, 10000),
        scale: n(shape.scale, 1, 0.05, 20),
        rotation: n(shape.rotation, 0, -360, 360),
        flip: shape.flip === true,
      });
    } else if (shape.kind === 'text') {
      const text = s(shape.text);
      if (!text) continue;
      shapes.push({
        id,
        kind: 'text',
        text,
        x: n(shape.x, 0, -10000, 10000),
        y: n(shape.y, 0, -10000, 10000),
        size: n(shape.size, 32, 4, 400),
        rotation: n(shape.rotation, 0, -360, 360),
        font: s(shape.font, 'grenze') || 'grenze',
        color: /^#[0-9a-f]{6}$/i.test(s(shape.color)) ? s(shape.color) : '#2b2118',
        curve: n(shape.curve, 0, -100, 100),
      });
    }
  }
  return createDrawing({
    width: Math.round(n(raw.width, 1500, 200, 6000)),
    height: Math.round(n(raw.height, 1000, 200, 6000)),
    background: s(raw.background, 'pergament') || 'pergament',
    frame: s(raw.frame, 'linie') || 'linie',
    grid: {
      kind: gridKind,
      size: n(gridRaw.size, 60, 10, 500),
      opacity: n(gridRaw.opacity, 0.25, 0, 1),
    },
    shapes,
  });
}

export function createHandout(partial: Partial<Handout> = {}): Handout {
  return {
    id: partial.id ?? createId('ho'),
    title: partial.title ?? 'Neues Handout',
    text: partial.text ?? '',
    ...(partial.imageUrl === undefined ? {} : { imageUrl: partial.imageUrl }),
  };
}

export function createEventSpec(kind: EventSpec['kind']): EventSpec {
  switch (kind) {
    case 'poll':
      return {
        kind,
        question: 'Wie geht ihr weiter vor?',
        options: ['Option A', 'Option B'],
        anonymous: false,
        durationSec: 0,
      };
    case 'qte':
      return { kind, prompt: 'Schnell!', mode: 'mash', durationSec: 8, goal: 25 };
    case 'check':
      return {
        kind,
        prompt: 'Probe',
        dice: '1d20',
        rollUnder: false,
        difficulty: 12,
        hideDifficulty: false,
        durationSec: 0,
      };
    case 'timer':
      return { kind, label: 'Countdown', durationSec: 60 };
  }
}

export function createEventTemplate(partial: Partial<EventTemplate> = {}): EventTemplate {
  return {
    id: partial.id ?? createId('evt'),
    name: partial.name ?? 'Neue Ereignisvorlage',
    spec: partial.spec ?? createEventSpec('poll'),
  };
}

export function createEmptyWorld(name = 'Neue Kampagne'): World {
  return {
    schemaVersion: WORLD_SCHEMA_VERSION,
    id: createId('world'),
    name,
    description: '',
    currencyName: 'Gold',
    useHitPoints: true,
    rulesSummary: '',
    trackers: [],
    attributes: [
      createAttribute({ id: 'str', name: 'Stärke', short: 'STR' }),
      createAttribute({ id: 'dex', name: 'Geschick', short: 'GES' }),
      createAttribute({ id: 'int', name: 'Verstand', short: 'VER' }),
      createAttribute({ id: 'cha', name: 'Charisma', short: 'CHA' }),
    ],
    items: [],
    characterTemplates: [],
    npcs: [],
    maps: [],
    handouts: [],
    eventTemplates: [],
    quests: [],
    stages: [],
    theme: { ...DEFAULT_THEME },
    relations: [],
    graphNodes: [],
    graphLayout: {},
    updatedAt: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// Normalisierung: macht aus beliebigem (importiertem) JSON eine gültige Welt.
// ---------------------------------------------------------------------------

type Loose = Record<string, unknown>;

function isObject(value: unknown): value is Loose {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}
function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}
function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function optStr(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function normalizeStacks(value: unknown): ItemStack[] {
  return arr(value)
    .filter(isObject)
    .map((stack) => ({
      itemId: str(stack.itemId),
      quantity: Math.max(1, Math.round(num(stack.quantity, 1))),
    }))
    .filter((stack) => stack.itemId.length > 0);
}

function normalizeEffect(value: unknown): ItemEffect | undefined {
  if (!isObject(value)) return undefined;
  const amount = num(value.amount, 0);
  switch (value.kind) {
    case 'heal':
    case 'damage':
    case 'gold':
      return { kind: value.kind, amount };
    case 'attribute':
      return { kind: 'attribute', attributeId: str(value.attributeId), amount };
    default:
      return undefined;
  }
}

export function normalizeEventSpec(value: unknown): EventSpec {
  if (!isObject(value)) return createEventSpec('poll');
  const base = createEventSpec(pick(value.kind, ['poll', 'qte', 'check', 'timer'], 'poll'));
  switch (base.kind) {
    case 'poll': {
      const options = arr(value.options)
        .map((option) => str(option))
        .filter(Boolean);
      return {
        kind: 'poll',
        question: str(value.question, base.question),
        options: options.length >= 2 ? options : base.options,
        anonymous: bool(value.anonymous, base.anonymous),
        durationSec: Math.max(0, num(value.durationSec, base.durationSec)),
      };
    }
    case 'qte':
      return {
        kind: 'qte',
        prompt: str(value.prompt, base.prompt),
        mode: pick(value.mode, ['mash', 'reaction', 'sequence'], base.mode),
        durationSec: Math.max(2, num(value.durationSec, base.durationSec)),
        goal: Math.max(1, num(value.goal, base.goal)),
      };
    case 'check': {
      const attributeId = optStr(value.attributeId);
      return {
        kind: 'check',
        prompt: str(value.prompt, base.prompt),
        ...(attributeId === undefined ? {} : { attributeId }),
        dice: str(value.dice, base.dice) || '1d20',
        rollUnder: bool(value.rollUnder, false),
        difficulty: num(value.difficulty, base.difficulty),
        hideDifficulty: bool(value.hideDifficulty, base.hideDifficulty),
        durationSec: Math.max(0, num(value.durationSec, base.durationSec)),
      };
    }
    case 'timer':
      return {
        kind: 'timer',
        label: str(value.label, base.label),
        durationSec: Math.max(1, num(value.durationSec, base.durationSec)),
      };
  }
}

export function normalizeWorld(input: unknown): World {
  if (!isObject(input)) {
    throw new Error('Die Datei enthält keine gültige Welt.');
  }
  const world = createEmptyWorld(str(input.name, 'Importierte Kampagne'));
  const attributes = arr(input.attributes)
    .filter(isObject)
    .map((attribute) =>
      createAttribute({
        id: str(attribute.id) || createId('attr'),
        name: str(attribute.name, 'Attribut'),
        short: str(attribute.short, 'ATT'),
        min: num(attribute.min, 0),
        max: num(attribute.max, 5),
        default: num(attribute.default, 1),
      }),
    );

  const result: World = {
    ...world,
    id: str(input.id) || world.id,
    description: str(input.description),
    currencyName: str(input.currencyName, 'Gold') || 'Gold',
    ...(optStr(input.coverImageUrl) === undefined
      ? {}
      : { coverImageUrl: optStr(input.coverImageUrl) as string }),
    useHitPoints: bool(input.useHitPoints, true),
    rulesSummary: str(input.rulesSummary),
    trackers: arr(input.trackers)
      .filter(isObject)
      .map((tracker) =>
        createTracker({
          id: str(tracker.id) || createId('trk'),
          name: str(tracker.name, 'Zähler'),
          icon: str(tracker.icon, '⏳') || '⏳',
          min: num(tracker.min, 0),
          max: num(tracker.max, 4),
          start: num(tracker.start, num(tracker.min, 0)),
          public: bool(tracker.public, true),
          clock: bool(tracker.clock, false),
          description: str(tracker.description),
        }),
      ),
    attributes: Array.isArray(input.attributes) ? attributes : world.attributes,
    updatedAt: num(input.updatedAt, Date.now()),
  };

  result.items = arr(input.items)
    .filter(isObject)
    .map((item) => {
      const slot = item.slot === undefined ? undefined : pick(item.slot, EQUIP_SLOTS, 'hand');
      return createItem({
        id: str(item.id) || createId('item'),
        name: str(item.name, 'Gegenstand'),
        description: str(item.description),
        category: pick(item.category, ITEM_CATEGORIES, 'misc'),
        icon: str(item.icon, '📦') || '📦',
        rarity: pick(item.rarity, ITEM_RARITIES, 'common'),
        weight: num(item.weight, 0),
        value: num(item.value, 0),
        stackable: bool(item.stackable, false),
        equippable: bool(item.equippable, false),
        ...(slot === undefined ? {} : { slot }),
        usable: bool(item.usable, false),
        consumeOnUse: bool(item.consumeOnUse, false),
        effects: arr(item.effects)
          .map(normalizeEffect)
          .filter((effect): effect is ItemEffect => effect !== undefined),
        gmNotes: str(item.gmNotes),
      });
    });

  result.characterTemplates = arr(input.characterTemplates)
    .filter(isObject)
    .map((template) => {
      const imageUrl = optStr(template.imageUrl);
      const rawAttributes = isObject(template.attributes) ? template.attributes : {};
      const attributeValues: Record<string, number> = {};
      for (const attribute of result.attributes) {
        attributeValues[attribute.id] = num(rawAttributes[attribute.id], attribute.default);
      }
      return createCharacterTemplate(result, {
        id: str(template.id) || createId('tpl'),
        name: str(template.name, 'Charakter'),
        concept: str(template.concept),
        description: str(template.description),
        portrait: str(template.portrait, '🧙') || '🧙',
        ...(imageUrl === undefined ? {} : { imageUrl }),
        color: str(template.color, '#c9a227'),
        attributes: attributeValues,
        maxHp: Math.max(1, num(template.maxHp, 10)),
        gold: Math.max(0, num(template.gold, 0)),
        inventorySlots: Math.max(0, num(template.inventorySlots, 0)),
        startingItems: normalizeStacks(template.startingItems),
        abilities: arr(template.abilities)
          .filter(isObject)
          .map((ability) => ({ name: str(ability.name), description: str(ability.description) })),
        secret: str(template.secret),
        gmNotes: str(template.gmNotes),
      });
    });

  result.npcs = arr(input.npcs)
    .filter(isObject)
    .map((npc) => {
      const imageUrl = optStr(npc.imageUrl);
      const mapId = optStr(npc.mapId);
      const locationId = optStr(npc.locationId);
      return createNpc({
        id: str(npc.id) || createId('npc'),
        name: str(npc.name, 'NPC'),
        portrait: str(npc.portrait, '🧑') || '🧑',
        ...(imageUrl === undefined ? {} : { imageUrl }),
        color: str(npc.color, '#8a6d3b'),
        description: str(npc.description),
        personality: str(npc.personality),
        goals: str(npc.goals),
        secrets: str(npc.secrets),
        ...(mapId === undefined ? {} : { mapId }),
        ...(locationId === undefined ? {} : { locationId }),
        hiddenAtStart: bool(npc.hiddenAtStart, false),
        autoReply: bool(npc.autoReply, false),
        gmNotes: str(npc.gmNotes),
      });
    });

  result.maps = arr(input.maps)
    .filter(isObject)
    .map((map) => {
      const imageUrl = optStr(map.imageUrl);
      return createMap({
        id: str(map.id) || createId('map'),
        name: str(map.name, 'Karte'),
        description: str(map.description),
        ...(imageUrl === undefined ? {} : { imageUrl }),
        aspect: Math.min(4, Math.max(0.25, num(map.aspect, 1.5))),
        ...(normalizeDrawing(map.drawing)
          ? { drawing: normalizeDrawing(map.drawing) as MapDrawing }
          : {}),
        locations: arr(map.locations)
          .filter(isObject)
          .map((location) => {
            const linkedMapId = optStr(location.linkedMapId);
            return createLocation({
              id: str(location.id) || createId('loc'),
              name: str(location.name, 'Ort'),
              description: str(location.description),
              x: Math.min(100, Math.max(0, num(location.x, 50))),
              y: Math.min(100, Math.max(0, num(location.y, 50))),
              icon: str(location.icon, '📍') || '📍',
              color: str(location.color, '#c9a227'),
              hiddenAtStart: bool(location.hiddenAtStart, false),
              gmNotes: str(location.gmNotes),
              connections: arr(location.connections)
                .map((id) => str(id))
                .filter(Boolean),
              loot: normalizeStacks(location.loot),
              ...(linkedMapId === undefined ? {} : { linkedMapId }),
            });
          }),
      });
    });

  result.handouts = arr(input.handouts)
    .filter(isObject)
    .map((handout) => {
      const imageUrl = optStr(handout.imageUrl);
      return createHandout({
        id: str(handout.id) || createId('ho'),
        title: str(handout.title, 'Handout'),
        text: str(handout.text),
        ...(imageUrl === undefined ? {} : { imageUrl }),
      });
    });

  result.eventTemplates = arr(input.eventTemplates)
    .filter(isObject)
    .map((template) =>
      createEventTemplate({
        id: str(template.id) || createId('evt'),
        name: str(template.name, 'Ereignis'),
        spec: normalizeEventSpec(template.spec),
      }),
    );

  result.quests = arr(input.quests)
    .filter(isObject)
    .map((quest) => {
      const giverNpcId = optStr(quest.giverNpcId);
      return createQuest({
        id: str(quest.id) || createId('quest'),
        title: str(quest.title, 'Quest'),
        description: str(quest.description),
        main: bool(quest.main, false),
        ...(giverNpcId === undefined ? {} : { giverNpcId }),
        objectives: arr(quest.objectives)
          .filter(isObject)
          .map((objective) =>
            createObjective({
              id: str(objective.id) || createId('obj'),
              text: str(objective.text, 'Ziel'),
              hidden: bool(objective.hidden, false),
              optional: bool(objective.optional, false),
            }),
          ),
        rewardItems: normalizeStacks(quest.rewardItems),
        rewardGold: Math.max(0, num(quest.rewardGold, 0)),
        rewardText: str(quest.rewardText),
        gmNotes: str(quest.gmNotes),
      });
    });

  result.stages = arr(input.stages)
    .filter(isObject)
    .map((stage) => {
      const mapId = optStr(stage.mapId);
      const handoutId = optStr(stage.handoutId);
      return createStage({
        id: str(stage.id) || createId('stage'),
        title: str(stage.title, 'Kapitel'),
        intro: str(stage.intro),
        ...(mapId === undefined ? {} : { mapId }),
        questIds: arr(stage.questIds)
          .map((id) => str(id))
          .filter(Boolean),
        ...(handoutId === undefined ? {} : { handoutId }),
        gmNotes: str(stage.gmNotes),
      });
    });

  const theme = isObject(input.theme) ? input.theme : {};
  const screenImageUrl = optStr(theme.screenImageUrl);
  const color = (value: unknown) =>
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '';
  result.theme = {
    displayFont: pick(theme.displayFont, THEME_DISPLAY_FONTS, DEFAULT_THEME.displayFont),
    bodyFont: pick(theme.bodyFont, THEME_BODY_FONTS, DEFAULT_THEME.bodyFont),
    palette: pick(theme.palette, THEME_PALETTES, DEFAULT_THEME.palette),
    accentColor: color(theme.accentColor),
    primaryColor: color(theme.primaryColor),
    screenBackground: pick(
      theme.screenBackground,
      THEME_SCREEN_BACKGROUNDS,
      DEFAULT_THEME.screenBackground,
    ),
    ...(screenImageUrl === undefined ? {} : { screenImageUrl }),
    baseFontSize: Math.min(
      22,
      Math.max(14, Math.round(num(theme.baseFontSize, DEFAULT_THEME.baseFontSize))),
    ),
    stageLabel: str(theme.stageLabel, DEFAULT_THEME.stageLabel) || DEFAULT_THEME.stageLabel,
  };

  result.graphNodes = arr(input.graphNodes)
    .filter(isObject)
    .map((node) =>
      createGraphNode({
        id: str(node.id) || createId('node'),
        label: str(node.label, 'Gruppe'),
        icon: str(node.icon, '⚑') || '⚑',
        color: str(node.color, '#7a3b22'),
        description: str(node.description),
      }),
    );

  result.relations = arr(input.relations)
    .filter(isObject)
    .map((relation) =>
      createRelation({
        id: str(relation.id) || createId('rel'),
        from: str(relation.from),
        to: str(relation.to),
        kind: pick(relation.kind, RELATION_KINDS, 'knows'),
        label: str(relation.label),
        notes: str(relation.notes),
        secret: bool(relation.secret, false),
      }),
    )
    .filter((relation) => relation.from && relation.to && relation.from !== relation.to);

  const layout: Record<string, { x: number; y: number }> = {};
  if (isObject(input.graphLayout)) {
    for (const [key, value] of Object.entries(input.graphLayout)) {
      if (isObject(value)) {
        layout[key] = {
          x: Math.min(1000, Math.max(0, num(value.x, 500))),
          y: Math.min(700, Math.max(0, num(value.y, 350))),
        };
      }
    }
  }
  result.graphLayout = layout;

  return result;
}
