# Quickstart: Spielabend in 5 Minuten

## 1. Server starten

Auf dem Rechner, der als Spielserver dient (Node.js 22.22+ installiert):

- Windows: `quickstart.bat` doppelklicken
- macOS/Linux: `./quickstart.sh`

Beim ersten Start fragt Windows evtl. nach der Firewall: Zugriff im **privaten**
Netzwerk erlauben. Im Konsolenfenster stehen danach Adressen und PIN:

```text
  Spielleitung:   http://192.168.178.42:3000/#/gm
  Spieler (WLAN): http://192.168.178.42:3000
  Leinwand/TV:    http://192.168.178.42:3000/#/screen
  Spielleiter-PIN: 4821
```

Die PIN bleibt gleich (gespeichert in `data/gm-pin.txt`) oder wird über
`PNP_ENGINE_GM_PIN` festgelegt.

## 2. Vorbereiten

`…/#/gm` öffnen, PIN eingeben, Reiter **Vorbereitung**. Beim ersten Start gibt
es die Beispielwelt „Das Geheimnis von Ravenhill“. Unter **Bearbeiten**:

| Reiter            | Was du dort machst                                                      |
| ----------------- | ----------------------------------------------------------------------- |
| Allgemein         | Name, Währung, Attribute (z. B. Stärke, Geschick …)                     |
| Items             | Gegenstände mit Effekten, stapelbar, ausrüstbar, verbrauchbar           |
| Charaktervorlagen | Werte, LP, Startausrüstung, Fähigkeiten, Geheimwissen                   |
| NPCs              | Persönlichkeit, Ziele, Geheimnisse, Platzierung, KI-Autoantwort         |
| Karten & Orte     | Bild hochladen, Orte per Klick setzen, ziehen, Wege, verborgen, Beute   |
| Handouts          | Texte und Bilder für die Leinwand                                       |
| Ereignisse        | Abstimmungen, Quicktime-Events, Proben, Countdowns für den Schnellstart |

Alles speichert automatisch. Unterwegs ohne Server? Die GitHub-Pages-Version
der App kann dieselben Editoren offline – danach exportieren und am Server
importieren.

## 3. Runde starten

Bei der Welt **▶ Runde starten**. Auf dem Fernseher/Beamer `…/#/screen` öffnen
(Doppelklick = Vollbild). Mitspieler scannen den QR-Code, geben ihren Namen ein
und wählen einen Charakter.

## 4. Spielen

Live-Ansicht der Spielleitung:

- **Links:** Lobby, Leinwand-Modus, Regeln (Bewegung, Tauschen, LP sichtbar),
  Spielstand sichern, Runde beenden.
- **Mitte:** Karte – Ort anklicken → aufdecken, Gruppe hierher, NPC platzieren,
  Beute verteilen, Kartenübergang.
- **Rechts:** Helden (LP ±, Items, Zustände), NPCs (sprechen, KI-Vorschlag),
  Ereignisse (Schnellstart, Ergebnisse aufdecken), Chat & Würfel.

## 5. KI-NPCs (optional)

Reiter **Einstellungen**:

- **Ollama** (kostenlos, lokal): [ollama.com](https://ollama.com) installieren,
  `ollama pull llama3.2`, Anbieter „Ollama“, Modell `llama3.2`.
- **OpenAI-kompatibel / Anthropic:** API-Schlüssel eintragen (kein Abo-Login –
  ein ChatGPT-/Claude-Abo enthält keinen API-Zugang).

Speichern → Verbindung testen. Danach im NPC-Panel „🤖 Vorschlag“ nutzen oder
bei einem NPC „KI antwortet automatisch“ einschalten.

## Probleme?

- **Handy erreicht den Server nicht:** gleiches WLAN? Gäste-WLAN trennt Geräte
  oft voneinander. Firewall für Node.js im privaten Netz freigeben.
- **Falsche Adresse im QR-Code:** Werden mehrere Netzwerkkarten erkannt, zeigt
  _Einstellungen_ alle Adressen an.
- **Server neu gestartet:** Die laufende Runde wird aus `data/session.json`
  wiederhergestellt; Spieler verbinden sich automatisch neu.
