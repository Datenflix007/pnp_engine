/**
 * Die „Welt“ ist alles, was der Spielleiter vor der Runde vorbereitet:
 * Attribute, Items, Charaktervorlagen, Karten mit Orten, Handouts und
 * Ereignisvorlagen. Eine Welt ist eine einzelne JSON-Datei und kann
 * exportiert, importiert und auf GitHub Pages offline bearbeitet werden.
 */

export const WORLD_SCHEMA_VERSION = 1;

export interface AttributeDef {
  id: string;
  name: string;
  /** Kürzel für kompakte Anzeigen, z. B. „STR“. */
  short: string;
  min: number;
  max: number;
  default: number;
}

export const ITEM_CATEGORIES = [
  'weapon',
  'armor',
  'consumable',
  'tool',
  'key',
  'quest',
  'treasure',
  'misc',
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  weapon: 'Waffe',
  armor: 'Rüstung',
  consumable: 'Verbrauchsgut',
  tool: 'Werkzeug',
  key: 'Schlüssel',
  quest: 'Questgegenstand',
  treasure: 'Schatz',
  misc: 'Sonstiges',
};

export const ITEM_RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type ItemRarity = (typeof ITEM_RARITIES)[number];

export const ITEM_RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Gewöhnlich',
  uncommon: 'Ungewöhnlich',
  rare: 'Selten',
  epic: 'Episch',
  legendary: 'Legendär',
};

export const EQUIP_SLOTS = ['hand', 'body', 'head', 'accessory'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export const EQUIP_SLOT_LABELS: Record<EquipSlot, string> = {
  hand: 'Hand',
  body: 'Körper',
  head: 'Kopf',
  accessory: 'Accessoire',
};

export type ItemEffect =
  | { kind: 'heal'; amount: number }
  | { kind: 'damage'; amount: number }
  /** Solange ausgerüstet: Bonus auf ein Attribut. */
  | { kind: 'attribute'; attributeId: string; amount: number }
  | { kind: 'gold'; amount: number };

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  /** Emoji oder kurzes Symbol. */
  icon: string;
  rarity: ItemRarity;
  weight: number;
  value: number;
  stackable: boolean;
  equippable: boolean;
  slot?: EquipSlot;
  usable: boolean;
  consumeOnUse: boolean;
  effects: ItemEffect[];
  /** Nur für die Spielleitung sichtbar. */
  gmNotes: string;
}

export interface ItemStack {
  itemId: string;
  quantity: number;
}

export interface Ability {
  name: string;
  description: string;
}

export interface CharacterTemplate {
  id: string;
  name: string;
  /** Klasse, Beruf oder Archetyp. */
  concept: string;
  description: string;
  /** Emoji als Porträt, falls kein Bild hinterlegt ist. */
  portrait: string;
  imageUrl?: string;
  color: string;
  attributes: Record<string, number>;
  maxHp: number;
  gold: number;
  /** Maximale Anzahl Inventarplätze; 0 = unbegrenzt. */
  inventorySlots: number;
  startingItems: ItemStack[];
  abilities: Ability[];
  /** Geheimwissen, das nur der Spieler dieses Charakters sieht. */
  secret: string;
  gmNotes: string;
}

export interface MapLocation {
  id: string;
  name: string;
  description: string;
  /** Position in Prozent der Kartenbreite bzw. -höhe (0–100). */
  x: number;
  y: number;
  icon: string;
  color: string;
  /** Verborgen, bis die Spielleitung den Ort aufdeckt. */
  hiddenAtStart: boolean;
  gmNotes: string;
  /** Wegverbindungen zu anderen Orten derselben Karte. */
  connections: string[];
  /** Vorbereitete Beute, die die Spielleitung live verteilen kann. */
  loot: ItemStack[];
  /** Optionaler Übergang zu einer anderen Karte (z. B. Dungeon-Ebene). */
  linkedMapId?: string;
}

export interface GameMap {
  id: string;
  name: string;
  description: string;
  /** URL oder Data-URL eines Kartenbildes. Ohne Bild wird Pergament gezeichnet. */
  imageUrl?: string;
  /** Seitenverhältnis Breite/Höhe. */
  aspect: number;
  locations: MapLocation[];
  /** Bearbeitbare Zeichnung aus dem Kartenzeichner; daraus wird imageUrl erzeugt. */
  drawing?: MapDrawing;
}

/** Zeichnung des Kartenzeichners. Koordinaten in Pixeln der Zeichenfläche. */
export interface MapDrawing {
  width: number;
  height: number;
  /** Hintergrund-Vorlage (z. B. pergament, see, nacht). */
  background: string;
  /** Rahmen (z. B. keiner, linie, buchmalerei). */
  frame: string;
  grid: MapGrid;
  shapes: MapShape[];
}

export interface MapGrid {
  kind: 'none' | 'square' | 'hex';
  size: number;
  opacity: number;
}

export type MapShape =
  | {
      id: string;
      kind: 'terrain';
      /** Gelände-Textur oder 'radierer'. */
      terrain: string;
      /** Pinselbreite (bei offenen Strichen). */
      width: number;
      /** Geschlossene Fläche statt Pinselstrich. */
      closed: boolean;
      /** Flache Liste x0,y0,x1,y1,… */
      points: number[];
    }
  | {
      id: string;
      kind: 'path';
      style: string;
      width: number;
      points: number[];
    }
  | {
      id: string;
      kind: 'stamp';
      stamp: string;
      x: number;
      y: number;
      scale: number;
      rotation: number;
      flip: boolean;
    }
  | {
      id: string;
      kind: 'text';
      text: string;
      x: number;
      y: number;
      size: number;
      rotation: number;
      /** Schrift aus den Darstellungs-Schriften (z. B. grenze, uncial). */
      font: string;
      color: string;
      /** Krümmung: 0 gerade, positiv nach oben gewölbt. */
      curve: number;
    };

export interface Handout {
  id: string;
  title: string;
  text: string;
  imageUrl?: string;
}

export type EventTargets = 'all' | string[];

export type QteMode = 'mash' | 'reaction' | 'sequence';

export const QTE_MODE_LABELS: Record<QteMode, string> = {
  mash: 'Hämmern (so oft wie möglich tippen)',
  reaction: 'Reaktion (auf Signal schnell tippen)',
  sequence: 'Sequenz (Symbole in Reihenfolge)',
};

export type EventSpec =
  | {
      kind: 'poll';
      question: string;
      options: string[];
      /** Wer was gewählt hat, sehen nur die Spielleitung. */
      anonymous: boolean;
      durationSec: number;
    }
  | {
      kind: 'qte';
      prompt: string;
      mode: QteMode;
      durationSec: number;
      /** mash: benötigte Taps · reaction: max. Millisekunden · sequence: Länge. */
      goal: number;
    }
  | {
      kind: 'check';
      prompt: string;
      attributeId?: string;
      dice: string;
      /**
       * Normal: Wurf + Attribut ≥ Schwierigkeit.
       * Unterwürfeln: Wurf ≤ Attribut + Schwierigkeit (Schwierigkeit = Modifikator).
       */
      rollUnder?: boolean;
      difficulty: number;
      /** Schwierigkeit vor den Spielern verbergen. */
      hideDifficulty: boolean;
      durationSec: number;
    }
  | {
      kind: 'timer';
      label: string;
      durationSec: number;
    };

export type EventKind = EventSpec['kind'];

export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  poll: 'Abstimmung',
  qte: 'Quicktime-Event',
  check: 'Probe',
  timer: 'Countdown',
};

export interface EventTemplate {
  id: string;
  name: string;
  spec: EventSpec;
}

/** Nichtspielercharakter, optional durch ein Sprachmodell gesteuert. */
export interface NpcDef {
  id: string;
  name: string;
  portrait: string;
  imageUrl?: string;
  color: string;
  /** Was die Spieler über den NPC sehen. */
  description: string;
  /** Persönlichkeit, Sprechweise – Grundlage für die KI. */
  personality: string;
  /** Ziele und Motive (geheim). */
  goals: string;
  /** Wissen und Geheimnisse, die der NPC nur unter Umständen preisgibt. */
  secrets: string;
  /** Startplatzierung. */
  mapId?: string;
  locationId?: string;
  hiddenAtStart: boolean;
  /** Spieler-Nachrichten automatisch per KI beantworten. */
  autoReply: boolean;
  gmNotes: string;
}

/** Gemeinsamer Zähler oder Uhr, z. B. „Ansehen in der Stadt“ oder „Fraternitas-Uhr“. */
export interface TrackerDef {
  id: string;
  name: string;
  icon: string;
  min: number;
  max: number;
  start: number;
  /** Für Spieler und Leinwand sichtbar. */
  public: boolean;
  /** Als Uhr mit Segmenten statt als Zahl darstellen. */
  clock: boolean;
  description: string;
}

export const RELATION_KINDS = ['ally', 'conflict', 'member', 'knows', 'owns'] as const;
export type RelationKind = (typeof RELATION_KINDS)[number];

export const RELATION_KIND_LABELS: Record<RelationKind, string> = {
  ally: 'verbündet',
  conflict: 'Spannung',
  member: 'gehört zu',
  knows: 'kennt / Bezug',
  owns: 'besitzt / hütet',
};

/** Beziehung zwischen zwei Elementen der Welt (nur für die Spielleitung). */
export interface Relation {
  id: string;
  /** Knotenschlüssel, z. B. „tpl:…“, „npc:…“, „loc:…“, „item:…“, „node:…“. */
  from: string;
  to: string;
  kind: RelationKind;
  label: string;
  notes: string;
  /** Den Spielern (noch) unbekannt. */
  secret: boolean;
}

/** Frei angelegter Knoten im Beziehungsnetz, z. B. eine Fraktion. */
export interface GraphNode {
  id: string;
  label: string;
  icon: string;
  color: string;
  description: string;
}

export interface QuestObjective {
  id: string;
  text: string;
  /** Erst sichtbar, wenn die Spielleitung es aufdeckt. */
  hidden: boolean;
  /** Optionales Ziel (Nebenziel). */
  optional: boolean;
}

export interface Quest {
  id: string;
  title: string;
  /** Was die Spieler im Questbuch lesen. */
  description: string;
  /** Hauptquest oder Nebenquest. */
  main: boolean;
  /** NPC, der die Quest vergibt (NPC-ID). */
  giverNpcId?: string;
  objectives: QuestObjective[];
  rewardItems: ItemStack[];
  rewardGold: number;
  rewardText: string;
  gmNotes: string;
}

/** Kapitel/Akt: bündelt Karte, Quests und Einstieg. */
export interface Stage {
  id: string;
  title: string;
  /** Einleitungstext für Leinwand und Spieler. */
  intro: string;
  /** Beim Start aktive Karte. */
  mapId?: string;
  /** Beim Start freigeschaltete Quests. */
  questIds: string[];
  /** Beim Start gezeigtes Handout (optional, sonst Titelkarte). */
  handoutId?: string;
  gmNotes: string;
}

export const THEME_DISPLAY_FONTS = [
  'grenze',
  'unifraktur',
  'uncial',
  'cinzel',
  'macondo',
  'garamond',
  'system',
] as const;
export type ThemeDisplayFont = (typeof THEME_DISPLAY_FONTS)[number];
export const THEME_BODY_FONTS = ['alegreya', 'garamond', 'system'] as const;
export type ThemeBodyFont = (typeof THEME_BODY_FONTS)[number];
export const THEME_PALETTES = ['fresko', 'pergament', 'nacht', 'wald', 'eis', 'glut'] as const;
export type ThemePalette = (typeof THEME_PALETTES)[number];
export const THEME_SCREEN_BACKGROUNDS = ['gewoelbe', 'nacht', 'pergament', 'bild'] as const;
export type ThemeScreenBackground = (typeof THEME_SCREEN_BACKGROUNDS)[number];

export const THEME_DISPLAY_FONT_LABELS: Record<ThemeDisplayFont, string> = {
  grenze: 'Grenze Gotisch (gut lesbare Fraktur)',
  unifraktur: 'Unifraktur Maguntia (klassische Fraktur)',
  uncial: 'Uncial Antiqua (Unziale, keltisch)',
  cinzel: 'Cinzel (römische Kapitalis)',
  macondo: 'Macondo (verspielt, Fantasy)',
  garamond: 'EB Garamond (Buchdruck)',
  system: 'Systemschrift (schlicht)',
};
export const THEME_BODY_FONT_LABELS: Record<ThemeBodyFont, string> = {
  alegreya: 'Alegreya (kalligrafisch)',
  garamond: 'EB Garamond (Buchdruck)',
  system: 'Systemschrift (schlicht)',
};
export const THEME_PALETTE_LABELS: Record<ThemePalette, string> = {
  fresko: 'Fresko (Kalkputz, Lapis, Zinnober)',
  pergament: 'Pergament (hell, Sepia)',
  nacht: 'Nacht (dunkel, Gold)',
  wald: 'Wald (Moos, Bernstein)',
  eis: 'Eis (kühles Grau, Silber)',
  glut: 'Glut (Ruß, Glutrot)',
};
export const THEME_SCREEN_BACKGROUND_LABELS: Record<ThemeScreenBackground, string> = {
  gewoelbe: 'Sternengewölbe',
  nacht: 'Dunkel, schlicht',
  pergament: 'Pergament',
  bild: 'Eigenes Bild',
};

/** Darstellung einer Welt – gilt für Spielleitung, Spieler und Leinwand. */
export interface WorldTheme {
  displayFont: ThemeDisplayFont;
  bodyFont: ThemeBodyFont;
  palette: ThemePalette;
  /** Eigene Farben überschreiben die Palette (leer = Palette). */
  accentColor: string;
  primaryColor: string;
  screenBackground: ThemeScreenBackground;
  screenImageUrl?: string;
  /** Grundschriftgröße in Pixeln (14–22). */
  baseFontSize: number;
  /** Bezeichnungen, z. B. „Kapitel“ oder „Akt“. */
  stageLabel: string;
}

export interface World {
  schemaVersion: number;
  id: string;
  name: string;
  description: string;
  currencyName: string;
  /** Titelbild für Lobby und Beitritt (URL oder Data-URL). */
  coverImageUrl?: string;
  /** Lebenspunkte verwenden (manche Systeme kennen keine). */
  useHitPoints: boolean;
  /** Kurzregeln, die Spieler im Charakterbogen sehen. */
  rulesSummary: string;
  attributes: AttributeDef[];
  trackers: TrackerDef[];
  items: ItemDef[];
  characterTemplates: CharacterTemplate[];
  npcs: NpcDef[];
  maps: GameMap[];
  handouts: Handout[];
  eventTemplates: EventTemplate[];
  quests: Quest[];
  stages: Stage[];
  theme: WorldTheme;
  relations: Relation[];
  graphNodes: GraphNode[];
  /** Gespeicherte Positionen im Beziehungsnetz (0–1000 × 0–700). */
  graphLayout: Record<string, { x: number; y: number }>;
  updatedAt: number;
}
