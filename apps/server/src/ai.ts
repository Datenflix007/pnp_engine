import type { AiStatus, NpcPrompt } from '@pnp-engine/shared';
import type { AiConfig } from './storage.js';

/**
 * Modellaufrufe für KI-gesteuerte NPCs. Der API-Schlüssel bleibt auf dem
 * Server und wird nie an Browser geschickt.
 */

export const DEFAULT_MODELS: Record<Exclude<AiConfig['provider'], 'off'>, string> = {
  ollama: 'llama3.2',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-haiku-5-5',
};

export const DEFAULT_BASE_URLS: Record<Exclude<AiConfig['provider'], 'off'>, string> = {
  ollama: 'http://127.0.0.1:11434',
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com',
};

export function aiStatus(config: AiConfig): AiStatus {
  return {
    provider: config.provider,
    model: config.model,
    baseUrl: config.baseUrl,
    hasApiKey: config.apiKey.length > 0,
  };
}

export type ModelCaller = (config: AiConfig, prompt: NpcPrompt) => Promise<string>;

export const callModel: ModelCaller = async (config, prompt) => {
  if (config.provider === 'off') throw new Error('Keine KI eingerichtet.');
  const model = config.model.trim() || DEFAULT_MODELS[config.provider];
  const baseUrl = (config.baseUrl.trim() || DEFAULT_BASE_URLS[config.provider]).replace(/\/+$/, '');
  const signal = AbortSignal.timeout(60_000);

  if (config.provider === 'ollama') {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
      }),
      signal,
    });
    const data = (await readJson(response)) as { message?: { content?: string } };
    return data.message?.content ?? '';
  }

  if (config.provider === 'openai') {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
      }),
      signal,
    });
    const data = (await readJson(response)) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? '';
  }

  const response = await fetch(`${baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 500,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
    }),
    signal,
  });
  const data = (await readJson(response)) as { content?: { type: string; text?: string }[] };
  return (data.content ?? [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text ?? '')
    .join('');
};

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`KI-Anbieter antwortet mit ${response.status}: ${text.slice(0, 300)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('KI-Antwort war kein JSON.');
  }
}
