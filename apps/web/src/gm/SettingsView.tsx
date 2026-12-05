import { AI_PROVIDER_LABELS, type AiProvider, type AnyView } from '@pnp-engine/shared';
import { useEffect, useState } from 'react';
import { Qr } from '../components/Qr';
import { Field, Select, TextInput, useAction } from '../components/ui';
import { request, type GameConnection } from '../lib/socket';

const MODEL_HINTS: Record<AiProvider, string> = {
  off: '',
  ollama: 'z. B. llama3.2, mistral, qwen2.5 – vorher „ollama pull <modell>“ ausführen.',
  openai: 'z. B. gpt-4o-mini. Für LM Studio/OpenRouter die Basis-URL anpassen.',
  anthropic: 'z. B. claude-haiku-5-5 (schnell, günstig) oder claude-sonnet-5-5.',
};
const URL_HINTS: Record<AiProvider, string> = {
  off: '',
  ollama: 'Leer = http://127.0.0.1:11434 (Ollama auf demselben Rechner wie der Server).',
  openai: 'Leer = https://api.openai.com/v1 · LM Studio: http://127.0.0.1:1234/v1',
  anthropic: 'Leer = https://api.anthropic.com',
};

export function SettingsView({ connection }: { connection: GameConnection<AnyView> }) {
  const ai = connection.meta?.ai;
  const [provider, setProvider] = useState<AiProvider>(ai?.provider ?? 'off');
  const [model, setModel] = useState(ai?.model ?? '');
  const [baseUrl, setBaseUrl] = useState(ai?.baseUrl ?? '');
  const [apiKey, setApiKey] = useState('');
  const [testResult, setTestResult] = useState('');
  const run = useAction();

  useEffect(() => {
    if (!ai) return;
    setProvider(ai.provider);
    setModel(ai.model);
    setBaseUrl(ai.baseUrl);
  }, [ai]);

  const joinUrls = connection.meta?.joinUrls ?? [];

  return (
    <div className="settings-grid">
      <section className="card">
        <h2>🤖 KI für NPCs</h2>
        <p className="muted">
          NPCs können Antworten und Entscheidungen von einem Sprachmodell vorschlagen lassen. Der
          Aufruf läuft über den Spielserver; ein API-Schlüssel bleibt dort gespeichert
          (data/ai.json) und wird nie an Browser geschickt.
        </p>
        <p className="muted small">
          Hinweis: Ein ChatGPT-Plus- oder Claude-Pro-Abo enthält keinen API-Zugang. Für
          OpenAI/Anthropic brauchst du einen API-Schlüssel aus der jeweiligen Entwicklerkonsole
          (Abrechnung nach Verbrauch). Kostenlos und offline geht es mit Ollama auf dem Server-PC.
        </p>
        <div className="form-grid">
          <Field label="Anbieter">
            <Select
              value={provider}
              options={(Object.keys(AI_PROVIDER_LABELS) as AiProvider[]).map((value) => ({
                value,
                label: AI_PROVIDER_LABELS[value],
              }))}
              onChange={setProvider}
            />
          </Field>
          {provider !== 'off' ? (
            <>
              <Field label="Modell" hint={MODEL_HINTS[provider]}>
                <TextInput value={model} onChange={setModel} />
              </Field>
              <Field label="Basis-URL" hint={URL_HINTS[provider]} wide>
                <TextInput value={baseUrl} onChange={setBaseUrl} />
              </Field>
              {provider !== 'ollama' ? (
                <Field
                  label="API-Schlüssel"
                  hint={
                    ai?.hasApiKey
                      ? 'Ein Schlüssel ist gespeichert. Leer lassen, um ihn zu behalten.'
                      : 'Noch kein Schlüssel gespeichert.'
                  }
                  wide
                >
                  <input
                    type="password"
                    value={apiKey}
                    autoComplete="off"
                    onChange={(event) => setApiKey(event.target.value)}
                  />
                </Field>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="row">
          <button
            type="button"
            onClick={() =>
              run(
                () =>
                  request(connection.socket, (socket, ack) =>
                    socket.emit(
                      'ai:config',
                      { provider, model, baseUrl, ...(apiKey ? { apiKey } : {}) },
                      ack,
                    ),
                  ).then(() => setApiKey('')),
                'KI-Einstellungen gespeichert.',
              )
            }
          >
            Speichern
          </button>
          {provider !== 'off' ? (
            <button
              type="button"
              className="secondary"
              onClick={() =>
                run(async () => {
                  setTestResult('Teste …');
                  try {
                    const answer = await request<string>(
                      connection.socket,
                      (socket, ack) => socket.emit('ai:test', ack),
                      70_000,
                    );
                    setTestResult(`✓ ${answer}`);
                  } catch (error) {
                    setTestResult(`✗ ${error instanceof Error ? error.message : String(error)}`);
                    throw error;
                  }
                })
              }
            >
              Verbindung testen
            </button>
          ) : null}
          {ai?.hasApiKey && provider !== 'ollama' ? (
            <button
              type="button"
              className="ghost danger"
              onClick={() =>
                run(
                  () =>
                    request(connection.socket, (socket, ack) =>
                      socket.emit('ai:config', { provider, model, baseUrl, apiKey: '' }, ack),
                    ),
                  'Schlüssel gelöscht.',
                )
              }
            >
              Schlüssel löschen
            </button>
          ) : null}
        </div>
        {testResult ? <p className="test-result">{testResult}</p> : null}
        <p className="muted small">Erst „Speichern“, dann „Verbindung testen“.</p>
      </section>

      <section className="card">
        <h2>📶 Beitreten im WLAN</h2>
        <p className="muted">
          Mitspieler öffnen eine dieser Adressen (oder scannen den QR-Code auf der Leinwand):
        </p>
        {joinUrls.map((url) => (
          <div key={url} className="join-url">
            <Qr text={`${url}/#/play`} size={140} />
            <code>{url}</code>
          </div>
        ))}
        <p className="muted small">
          Klappt es nicht? Server-PC und Handys müssen im selben WLAN sein, und die Windows-Firewall
          muss Node.js im privaten Netzwerk erlauben (Abfrage beim ersten Start bestätigen).
        </p>
      </section>
    </div>
  );
}
