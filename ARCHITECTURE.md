# pnp_engine – Architektur

Stand: 05.12.2026

## Zielbild

Ein Server im lokalen Netz ist die einzige autoritative Quelle des
Spielzustands. Alle Oberflächen sind Browser-Clients derselben React-App, die
der Server selbst ausliefert. Ein Internetzugang ist nur für optionale
Cloud-KI nötig.

```text
 Browser: #/gm  ·  #/play  ·  #/screen          (apps/web, React + Vite)
          │  Socket.IO (Kommandos rein, Projektionen raus)
 ┌────────▼───────────────────────────────────────────────────────────┐
 │ apps/server                                                        │
 │  GameServer: Auth je Socket → Reducer → Speichern → Projektionen   │
 │  Storage: data/worlds/*.json · data/session.json · data/ai.json    │
 │  ai.ts: Ollama · OpenAI-kompatibel · Anthropic                     │
 └────────┬───────────────────────────────────────────────────────────┘
          │ importiert
 ┌────────▼───────────────────────────────────────────────────────────┐
 │ packages/shared (framework-frei, im Browser und in Node nutzbar)   │
 │  world.ts      Welt: Attribute, Items, Vorlagen, NPCs, Karten, …   │
 │  session.ts    laufende Runde                                      │
 │  commands.ts   typisierte Kommandos je Rolle                       │
 │  reducer.ts    applyCommand(session, actor, command, ctx) – rein   │
 │  projections.ts  projectForGm / Player / Screen / Guest            │
 │  npc-ai.ts     Prompt-Aufbau und Antwort-Parsing                   │
 │  protocol.ts   Socket-Vertrag                                      │
 └────────────────────────────────────────────────────────────────────┘
```

## Entscheidungen

| Bereich    | Entscheidung                           | Grund                                                                                 |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| Laufzeit   | Node.js 22, TypeScript, pnpm Workspace | gemeinsame Typen für Server und Browser                                               |
| Server     | Fastify + Socket.IO                    | klein, Reconnect und Räume eingebaut                                                  |
| Persistenz | JSON-Dateien statt SQLite              | keine nativen Module (Windows ohne Build-Tools), Welten sind ohnehin Austauschdateien |
| Oberfläche | eine React-App mit Hash-Routen         | ein Build für Server **und** GitHub Pages (`base: './'`)                              |
| Karte      | eigenes SVG/HTML-Rendering             | Orte in Prozentkoordinaten, unabhängig von Bildgröße                                  |

## Datenfluss

Ein Client schickt nie Zustand, nur Kommandos. Der Server bestimmt den
**Actor** aus der Socket-Anmeldung (nicht aus dem Kommando):

```text
socket.emit('command', { type: 'ITEM_TRANSFER', … })
  → Actor { role: 'player', playerId } aus socket.data
  → applyCommand() prüft Rolle, Besitz, Regeln → neue Session oder Fehlertext
  → gebündelt nach data/session.json schreiben
  → jedem Socket seine Projektion senden ('view')
```

Der Reducer ist rein (Zeit, Zufall und ID-Erzeugung kommen über den Kontext)
und dadurch vollständig in Vitest testbar. Server-interne Kommandos
(`PLAYER_JOIN`, `PLAYER_CONNECTION`, `TICK`, `NPC_AUTO_SAY`, `SYSTEM_NOTE`)
werden von Clients abgewiesen.

## Rollen und Anmeldung

| Rolle        | Handshake                       | Rechte                                             |
| ------------ | ------------------------------- | -------------------------------------------------- |
| Spielleitung | `{ role: 'gm', pin }`           | alles; Welten speichern, Runde starten/beenden, KI |
| Spieler      | `{ role: 'player', token }`     | eigene Figur, eigenes Inventar, Antworten, Chat    |
| Gast         | `{ role: 'player' }` ohne Token | Lobby sehen, `join` mit Name und Charakterwahl     |
| Leinwand     | `{ role: 'screen' }`            | nur lesen, nur öffentliche Daten                   |

Der Reconnect-Token (24 Byte Zufall) entsteht beim Beitritt, liegt im
`localStorage` des Handys und wird nie projiziert. Beim Start einer neuen Runde
werden alle Spieler-Anmeldungen ungültig.

## Projektionen und Geheimhaltung

| Empfänger    | erhält                                                                                                                                                                                     | erhält nicht                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Spielleitung | komplette Sitzung inkl. Welt                                                                                                                                                               | Reconnect-Tokens                                                                                                             |
| Spieler      | eigener Charakter (inkl. Geheimnis), Item-Definitionen des eigenen Inventars, Gruppe (öffentlich), aufgedeckte Orte, sichtbare NPCs, eigene/öffentliche Nachrichten, betroffene Ereignisse | fremde Geheimnisse und Inventare, verborgene Orte/NPCs, GM-Notizen, Stimmen anderer vor dem Aufdecken, geheime Schwierigkeit |
| Leinwand     | Lobby, aufgedeckte Karte, Handout, aktuelles Ereignis (Ergebnisse erst nach Aufdecken)                                                                                                     | alles Private                                                                                                                |

Tests in `packages/shared/test` und `apps/server/test` prüfen diese Grenzen.

## Ereignisse

`EVENT_START` legt ein `LiveEvent` mit Zielspielern und optionalem `endsAt` an.
Der Server prüft zweimal pro Sekunde auf Ablauf (`TICK`). Clients zeigen die
Restzeit relativ zum Zeitpunkt, an dem sie das Ereignis zuerst sahen – falsch
gehende Handyuhren stören so nicht. QTE-Sequenzen und Reaktionsverzögerungen
erzeugt der Server. QTE-Ergebnisse werden im Heimnetz dem Client geglaubt
(Party-Spiel, kein Wettbewerb); Zeitfenster und Antwortzahl prüft der Server.

## KI-NPCs

`buildNpcPrompt` baut aus NPC-Vorlage (Persönlichkeit, Ziele, Geheimnisse),
Haltung, Gedächtnis, Ort, anwesenden Helden und den letzten Gesprächen einen
Prompt und verlangt JSON (`sagt`, `handlung`, `haltung`, `merken`).
`parseNpcReply` ist tolerant gegenüber Fließtext. Der Server ruft das Modell
auf; Vorschläge gehen nur an die Spielleitung, automatische Antworten nur an
den fragenden Spieler, die Handlung als Notiz an die Spielleitung.

## GitHub Pages

`vite build --mode pages` setzt `__PAGES_BUILD__`. Dann nutzt die
Spielleitung einen Browser-Speicher (`localStorage`) statt des Servers, und die
Startseite leitet Spieler auf die eingegebene Server-Adresse weiter. Eine
direkte Verbindung von der HTTPS-Seite zum HTTP-Server im LAN ist durch
Mixed-Content- und Private-Network-Regeln der Browser ausgeschlossen.
