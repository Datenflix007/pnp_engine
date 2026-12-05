import { findNpcDef, playerName } from './reducer.js';
import type { Session } from './session.js';

/**
 * Prompt-Aufbau und Antwortauswertung für KI-gesteuerte NPCs. Der eigentliche
 * Modellaufruf (Ollama, OpenAI-kompatibel, Anthropic) passiert im Server.
 */

export type AiProvider = 'off' | 'ollama' | 'openai' | 'anthropic';

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  off: 'Aus',
  ollama: 'Ollama (lokal, kostenlos)',
  openai: 'OpenAI-kompatibel (OpenAI, LM Studio, OpenRouter …)',
  anthropic: 'Anthropic (Claude-API)',
};

/** Öffentliche, an die Spielleitung projizierte KI-Konfiguration (ohne Schlüssel). */
export interface AiStatus {
  provider: AiProvider;
  model: string;
  baseUrl: string;
  hasApiKey: boolean;
}

export interface NpcAiRequest {
  npcId: string;
  /** Freitext der Spielleitung: Was passiert gerade? Was soll der NPC entscheiden? */
  situation?: string;
  /** Konkrete Nachricht eines Spielers an den NPC. */
  incoming?: { from: string; text: string };
}

export interface NpcAiReply {
  /** Wörtliche Rede des NPCs. */
  speech: string;
  /** Beschriebene Handlung / Entscheidung (nur für die Spielleitung). */
  action: string;
  /** Veränderung der Haltung zur Gruppe: -1, 0 oder +1. */
  attitudeChange: number;
  /** Kurze Notiz fürs NPC-Gedächtnis. */
  memory: string;
}

export interface NpcPrompt {
  system: string;
  user: string;
}

const ATTITUDE_WORDS = [
  'feindselig',
  'ablehnend',
  'misstrauisch',
  'neutral',
  'wohlwollend',
  'freundlich',
  'loyal',
];

export function buildNpcPrompt(session: Session, request: NpcAiRequest): NpcPrompt | undefined {
  const npc = session.npcs[request.npcId];
  if (npc === undefined) return undefined;
  const def = findNpcDef(session.world, npc.id);
  const map = session.world.maps.find(
    (candidate) => candidate.id === (npc.mapId ?? session.activeMapId),
  );
  const location = map?.locations.find((candidate) => candidate.id === npc.locationId);
  const present = Object.values(session.characters).filter(
    (character) =>
      character.playerId !== undefined &&
      (location === undefined ||
        character.locationId === undefined ||
        character.locationId === location.id),
  );
  const recent = session.messages
    .filter(
      (message) =>
        message.to === 'all' || message.from === `npc:${npc.id}` || message.to === `npc:${npc.id}`,
    )
    .slice(-12)
    .map((message) => `${playerName(session, message.from)}: ${message.text}`);

  const system = [
    `Du spielst in einer Pen-&-Paper-Runde den Nichtspielercharakter „${npc.name}“.`,
    `Welt: ${session.world.name}. ${session.world.description}`.trim(),
    def?.description ? `Erscheinung: ${def.description}` : '',
    def?.personality ? `Persönlichkeit und Sprechweise: ${def.personality}` : '',
    def?.goals ? `Deine Ziele (geheim): ${def.goals}` : '',
    def?.secrets
      ? `Dein Wissen und deine Geheimnisse – gib sie nur preis, wenn es zur Figur passt: ${def.secrets}`
      : '',
    `Haltung gegenüber der Gruppe: ${ATTITUDE_WORDS[npc.attitude + 3] ?? 'neutral'}.`,
    npc.memory.length ? `Was du dir gemerkt hast:\n- ${npc.memory.join('\n- ')}` : '',
    'Bleibe immer in der Rolle, antworte auf Deutsch, knapp (höchstens 3 Sätze wörtliche Rede).',
    'Erfinde keine Spielmechanik und triff keine Entscheidungen für die Spielercharaktere.',
    'Antworte ausschließlich als JSON-Objekt: {"sagt": "wörtliche Rede", "handlung": "was du tust oder entscheidest", "haltung": -1|0|1, "merken": "kurze Notiz oder leer"}',
  ]
    .filter(Boolean)
    .join('\n');

  const user = [
    location ? `Ort: ${location.name}. ${location.description}`.trim() : '',
    present.length
      ? `Anwesende Helden: ${present.map((character) => `${character.name} (${character.concept || 'Abenteurer'})`).join(', ')}`
      : '',
    recent.length ? `Letzte Gespräche:\n${recent.join('\n')}` : '',
    request.situation ? `Situation laut Spielleitung: ${request.situation}` : '',
    request.incoming
      ? `${playerName(session, request.incoming.from)} sagt zu dir: „${request.incoming.text}“`
      : '',
    'Wie reagierst du?',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { system, user };
}

export function parseNpcReply(raw: string): NpcAiReply {
  const text = raw.trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
      const speech =
        typeof parsed.sagt === 'string'
          ? parsed.sagt
          : typeof parsed.speech === 'string'
            ? parsed.speech
            : '';
      const action =
        typeof parsed.handlung === 'string'
          ? parsed.handlung
          : typeof parsed.action === 'string'
            ? parsed.action
            : '';
      const attitude = Number(parsed.haltung ?? parsed.attitude ?? 0);
      const memory =
        typeof parsed.merken === 'string'
          ? parsed.merken
          : typeof parsed.memory === 'string'
            ? parsed.memory
            : '';
      if (speech || action) {
        return {
          speech: speech.trim(),
          action: action.trim(),
          attitudeChange: Number.isFinite(attitude)
            ? Math.max(-1, Math.min(1, Math.round(attitude)))
            : 0,
          memory: memory.trim(),
        };
      }
    } catch {
      // Fällt auf Rohtext zurück.
    }
  }
  return {
    speech: text.replace(/^["„]|["“]$/g, '').slice(0, 1000),
    action: '',
    attitudeChange: 0,
    memory: '',
  };
}
