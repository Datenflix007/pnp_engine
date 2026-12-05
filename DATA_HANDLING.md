# pnp_engine – Daten- und Datenschutzgrenzen

Stand: 05.12.2026 · Geltungsbereich: lokale Entwicklung, Spielbetrieb und Export

## Grundsatz

Eine pnp_engine-Installation ist local first. Namen, Charaktere, geheime
Hinweise, Nachrichten, Spielstände, hochgeladene Bilder und KI-Schlüssel bleiben
auf dem Spielserver in dessen Datenordner und werden nicht in Git eingecheckt.

## Datenklassen und Ablage

| Klasse            | Inhalt                                            | Ablage                              | Git             |
| ----------------- | ------------------------------------------------- | ----------------------------------- | --------------- |
| Quellcode         | Server, Web-App, gemeinsames Modell               | Workspace                           | versioniert     |
| Demo-Welt         | „Das Geheimnis von Ravenhill“, fiktiv, anonym     | `packages/shared/src/demo-world.ts` | versioniert     |
| Welten            | vorbereitete Kampagnen inkl. eingebetteter Bilder | `data/worlds/*.json`                | ignoriert       |
| Laufende Runde    | Spieler, Inventare, Nachrichten, Reconnect-Tokens | `data/session.json`                 | ignoriert       |
| Archiv            | beendete Runden                                   | `data/archive/*.json`               | ignoriert       |
| Zugangsdaten      | Spielleiter-PIN, KI-API-Schlüssel                 | `data/gm-pin.txt`, `data/ai.json`   | ignoriert       |
| Browser (offline) | auf GitHub Pages bearbeitete Welten               | `localStorage` des Browsers         | –               |
| Exporte           | `*.pnpworld.json`, Spielstand-Sicherungen         | wo die Spielleitung sie ablegt      | nicht committen |

`data/` ist vollständig per `.gitignore` ausgeschlossen.

## Regeln

1. Keine echten Spielernamen, Chatverläufe, Spielstände oder privaten Bilder in
   Commits, Issues oder Logs.
2. API-Schlüssel nur über die Einstellungen der Spielleitung eintragen. Der
   Server speichert sie in `data/ai.json` und gibt sie nie an Browser heraus
   (die Spielleitung sieht nur „Schlüssel gespeichert“).
3. Die Spielleiter-PIN steht im Konsolenfenster und in `data/gm-pin.txt`; sie
   wird nicht in URLs oder QR-Codes eingebettet. Die PIN schützt vor
   versehentlichem Zugriff im Heimnetz, nicht vor Angreifern im selben WLAN.
4. Reconnect-Tokens der Spieler liegen in `data/session.json` und im
   `localStorage` des jeweiligen Handys, nie in URLs oder Projektionen.
5. Exporte und Spielstand-Sicherungen können Geheimnisse enthalten und werden
   bewusst manuell weitergegeben.

## KI-Anbieter

Ist ein Cloud-Anbieter (OpenAI-kompatibel, Anthropic) eingestellt, sendet der
Server für einen NPC-Vorschlag dessen Beschreibung, Persönlichkeit, Ziele und
Geheimnisse, den aktuellen Ort, die Namen und Konzepte der anwesenden Helden
und die letzten Nachrichten an diesen NPC an den Anbieter. Wer das vermeiden
will, nutzt Ollama lokal auf dem Server-PC.

## Server- und Clientgrenzen

Daten werden serverseitig nach Rolle reduziert (siehe
[ARCHITECTURE.md](ARCHITECTURE.md#projektionen-und-geheimhaltung)). Ausgeblendete
Bedienelemente sind keine Zugriffskontrolle; jede Aktion wird im Reducer gegen
die Rolle des Sockets geprüft.

## Protokoll

Der Server schreibt nur Startmeldung und Fehler von KI-Aufrufen auf die
Konsole – keine Nachrichten, Namen oder Tokens.
