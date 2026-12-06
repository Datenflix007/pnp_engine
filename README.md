<img width="320" height="86" alt="image" src="https://github.com/user-attachments/assets/2c74d946-d7d6-4a64-be75-e5ae1079b5df" />

Digitale Spielleitung für Pen-&-Paper-Runden am echten Tisch. Ein Rechner im
WLAN ist der Spielserver; die Spielleitung bereitet Items, Charaktervorlagen,
NPCs und Karten vor, Mitspieler treten per QR-Code mit dem Handy bei und
verwalten dort ihren Charakter und ihr Inventar. Ein Fernseher oder Beamer
zeigt Karte, Abstimmungen und Handouts für alle. Würfel, Requisiten und das
Gespräch am Tisch bleiben analog.

```text
             ┌───────────────────────────────┐
             │  Server-PC (Node.js)          │   data/worlds/*.json   Welten
             │  Fastify + Socket.IO          │   data/session.json    laufende Runde
             │  liefert auch die Web-App aus │   data/ai.json         KI-Einstellungen
             └──────────────┬────────────────┘
                     WLAN / LAN
    ┌─────────────┬─────────┴──────────┬──────────────────┐
    │ #/gm        │ #/play             │ #/play           │ #/screen
    │ Spielleitung│ Handy Spieler A    │ Handy Spieler B  │ TV / Beamer
```

## Funktionen

**Vorbereitung (Editor)**

- **Itemsystem:** Kategorie, Seltenheit, Symbol, Gewicht, Wert, stapelbar,
  benutzbar/verbrauchbar, ausrüstbar mit Slot, Effekte (Heilung, Schaden, Geld,
  Attributbonus beim Tragen), geheime Notizen für die Spielleitung.
- **Charaktervorlagen:** Attribute (frei definierbar), Lebenspunkte, Startgeld,
  Inventarplätze, Startausrüstung, Fähigkeiten, Geheimwissen nur für den
  jeweiligen Spieler, Porträt (Emoji oder Bild).
- **Karten & Orte:** Kartenbild hochladen oder selbst zeichnen, Orte per
  Klick setzen und per Ziehen verschieben, Wege zwischen Orten, verborgene Orte,
  Beute pro Ort, Übergänge zu weiteren Karten (z. B. Dungeon-Ebenen).
- **Kartenzeichner** (Vollbild, im Browser):
  - 11 Vorlagen zum Loslegen: Inselreich, Küstenland, Flusstal, Stadtplan,
    Burg-Grundriss, Gewölbe, Wildnis, Sternenkarte, eine Mappa mundi nach Art der
    Ebstorfer und Hereforder Weltkarte und leere Flächen.
  - Über 130 Stempel im Stil mittelalterlicher Buchmalerei in sieben Gruppen
    (Natur, Bauten, Wasser, Wesen, Zierrat, Gewölbe, Zeichen), mit Suche.
    Streu-Pinsel setzt beim Ziehen viele Stempel mit zufälliger Größe und
    Richtung, auch gemischt (z. B. Laub- und Nadelbäume).
  - Gelände-Pinsel mit 16 Texturen (Land, Wiese, Wald, Gebirge, Schnee,
    Sumpf, Wasser, Lava, Steinboden, Holzdielen …), als Pinsel oder umrandete
    Fläche; gleiche Gelände verschmelzen mit Tintenkante, auf Meer entstehen
    Küstenlinien von selbst; Gelände-Radierer.
  - 13 Linienstile: Straße, Weg, Pfad, Fluss, Bach, Stadtmauer, Palisade,
    Hecke, Grenze, Reiseroute, Gewölbewand u. a.
  - Beschriftung mit sieben Schriften, Bogen, Drehung und Farbe.
  - Hintergründe, Rahmen (Buchmalerei, Kartenrand, Ranken, Gold …), Format,
    Quadrat- oder Sechseckraster.
  - Auswählen, Verschieben, Größe, Drehen, Spiegeln, Ebenenreihenfolge,
    Rückgängig/Wiederholen, Zoom und Verschieben, Tastenkürzel.
  - „Als Kartenbild übernehmen“ erzeugt ein SVG mit eingebetteten Schriften;
    die Zeichnung bleibt bearbeitbar. Vorhandene Orte werden beim Zeichnen
    eingeblendet.
- **NPCs:** Beschreibung, Persönlichkeit, Ziele, Geheimnisse, Platzierung auf
  einem Ort, optional KI-gesteuert.
- **Beziehungsnetz:** Figuren, NPCs, Orte, Gegenstände und frei anlegbare
  Gruppen (Fraktionen, Orden …) als Netzwerk; Beziehungen typisiert
  (verbündet, Spannung, gehört zu, kennt, besitzt/hütet), mit Notiz und
  optional geheim. Knoten frei verschiebbar oder automatisch anordnen.
- **Kapitel / Akte:** das Abenteuer in Abschnitte gliedern – je mit Einleitung,
  Startkarte, freigeschalteten Quests und Handout oder Titelkarte für die
  Leinwand, dazu ein Ablaufzettel für die Spielleitung.
- **Quests:** Haupt- und Nebenquests mit Auftraggeber (NPC), Zielen (optional
  oder verborgen bis zum Aufdecken) und Belohnung in Geld und Gegenständen.
- **Darstellung pro Welt:** Schrift für Überschriften (Fraktur, Unziale,
  Kapitalis, Fantasy, Buchdruck …) und Fließtext, Grundschriftgröße, Farbpalette
  (Fresko, Pergament, Nacht, Wald, Eis, Glut), eigene Haupt- und Akzentfarbe,
  Leinwand-Hintergrund (auch eigenes Bild) und die Bezeichnung der Abschnitte
  („Kapitel“, „Akt“, „Episode“ …). Die Vorschau wirkt sofort beim Bearbeiten und
  gilt in der Runde für Spielleitung, Handys und Leinwand.
- **Handouts** (Briefe, Aushänge, Bilder) und **Ereignisvorlagen**.
- Welten exportieren/importieren als `.pnpworld.json`.

**Spieltisch (Spielleitung während der Runde)**

Aufgebaut wie ein virtueller Spieltisch (vgl. Foundry VTT, Owlbear Rodeo): die
Karte füllt die Mitte, darüber die Szenenleiste mit Kapiteln und Uhren, rechts
die Seitenleiste mit Helden, NPCs, Quests, Ereignissen und Chat. Einladen (QR),
Leinwand und Rundeneinstellungen sind Ausklappmenüs in der Szenenleiste; ein
angeklickter Ort öffnet ein schwebendes Feld zum Aufdecken, Bewegen und Verteilen.

- Lobby mit QR-Code, Beitritt öffnen/schließen, Spieler entfernen.
- Helden verwalten: LP, Geld, Zustände, Items geben/nehmen, weitere Charaktere
  aus Vorlagen.
- Karte steuern: Orte aufdecken, Gruppe oder einzelne Figuren bewegen, NPCs
  platzieren, Beute verteilen, Karte wechseln, Bewegung für Spieler freigeben.
- **Ereignisse:** Abstimmungen (offen oder geheim), **Quicktime-Events**
  (Hämmern, Reaktion, Symbolsequenz), Proben (digital oder mit echtem Würfel,
  Attribut + Ausrüstung werden eingerechnet, Schwierigkeit optional geheim),
  Countdowns. Ergebnisse gezielt aufdecken.
- **Kapitel starten:** wechselt Karte, schaltet die Quests frei, zeigt die
  Titelkarte auf der Leinwand und meldet es im Chat.
- **Quests live:** Status setzen, Ziele abhaken, verborgene Ziele aufdecken,
  Belohnung mit einem Klick an alle Helden verteilen.
- Beziehungsnetz live (umschaltbar mit der Karte): wer wird gespielt, Haltung
  und Sichtbarkeit der NPCs, wer hält sich gerade wo auf.
- Leinwand steuern: Lobby, Karte, Handout, großer Text, Ereignis, Heldengruppe,
  Kapitel-Titel, Questbuch, Schwarz.
- Chat an alle oder geheim an einzelne Spieler, verdeckte Würfe, Spielstand sichern.
- **Vollbild-Knopf** in Spielleitung, Spieler-Ansicht und auf der Leinwand
  (auf dem iPhone erlaubt Safari Webseiten kein Vollbild – dort hilft „Zum
  Home-Bildschirm“).

**Spieler (Handy)**

- Beitreten mit Name und Wahl eines vorbereiteten Charakters; Wiederverbinden
  automatisch.
- Charakterbogen mit effektiven Attributen, Fähigkeiten, Geheimnis, Notizen.
- **Inventar:** benutzen, anlegen/ablegen, wegwerfen, an Mitspieler übergeben,
  Geld übergeben.
- **Questbuch** mit aktuellem Kapitel, offenen und erledigten Aufträgen.
- Karte mit aufgedeckten Orten, Figuren und NPCs; selbst gehen, wenn erlaubt.
- Ereignisse erscheinen als Vollbild (mit Vibration), Chat mit Spielleitung,
  Gruppe und NPCs.
- **Würfelbecher:** Würfel antippen sammelt sie (z. B. 2W6 + 1W8 + 1), ein
  Wurf erscheint als Karte mit allen Einzelwürfen; verdeckt möglich.

**KI-NPCs (optional)**

Die Spielleitung kann für einen NPC einen Vorschlag anfordern („Situation:
Die Gruppe bedroht ihn mit dem Schwert“) und erhält wörtliche Rede, Handlung und
Haltungsänderung – zum Übernehmen, Bearbeiten oder Verwerfen. NPCs mit
„KI antwortet automatisch“ beantworten Spieler-Nachrichten selbstständig.
Unterstützt werden:

| Anbieter               | Kosten           | Hinweis                                                |
| ---------------------- | ---------------- | ------------------------------------------------------ |
| Ollama                 | kostenlos, lokal | auf dem Server-PC installieren, `ollama pull llama3.2` |
| OpenAI-kompatibel      | API-Abrechnung   | auch LM Studio, OpenRouter u. a. über die Basis-URL    |
| Anthropic (Claude-API) | API-Abrechnung   | API-Schlüssel aus der Anthropic Console                |

Ein ChatGPT-Plus- oder Claude-Pro-Abo enthält **keinen** API-Zugang; dafür ist
ein eigener API-Schlüssel nötig. Der Schlüssel liegt nur auf dem Server
(`data/ai.json`) und wird nie an Browser geschickt.

## Mitgelieferte Welten

- **Thesaurus Magistri Naumburgensis** – „Der Schatz des Naumburger Meisters“,
  aufbereitet aus [pnp_thesaurusMagistriNaumburgensis](https://github.com/Datenflix007/pnp_thesaurusMagistriNaumburgensis):
  8 spielbare Figuren aus den Charakterakten, Bürgermeister, Fraternitas und
  weitere NPCs (KI-fähig), Karten von Altstadt, Dom-Grundriss, Weinkeller und
  Messtischblatt, alle Handouts und Rätselblätter (Lösungen nur in den
  Spielleiter-Notizen), Proben im W6-System (Wurf ≤ Eigenschaft), Uhren für
  Ansehen, Zugang Dom, Archiv-Goodwill und die geheime Fraternitas-Uhr.
- **Das Siegel der Sternenkrone** – eigene High-Fantasy-Welt, die zeigt, was
  technisch geht: drei Akte und ein Epilog mit Kartenwechsel (Hafenstadt
  Morhaven, Nebelwald, Sternenfeste – alle Karten als gezeichnete SVGs),
  sieben Haupt- und Nebenquests mit verborgenen Zielen und Belohnungen, fünf
  Heldinnen und Helden mit Geheimnissen, die ineinandergreifen, acht NPCs
  (fünf antworten per KI, einer ist der verborgene Verräter), 25 Gegenstände
  mit Effekten (Heilung, Schaden, Attributboni, Gold), eine geheime
  Dämmerungs-Uhr, Ereignisvorlagen aller Arten (Abstimmungen, drei QTE-Arten,
  Proben mit 1W20, verdeckte Schwierigkeit, Countdowns), Fraktionen im
  Beziehungsnetz und eine eigene Darstellung (Nacht-Palette, Unziale, „Akt“).
  Erzeugt von `tools/worlds/build-sternenkrone.mjs`.
- **Das Geheimnis von Ravenhill** – kleine Demo.

Welten im Ordner `worlds/` werden beim Serverstart ergänzt, falls sie im
Datenordner noch fehlen (bestehende werden nie überschrieben).

## Schnellstart

Voraussetzung: Node.js 22.22 oder neuer.

- **Windows:** `quickstart.bat` doppelklicken.
- **macOS/Linux:** `./quickstart.sh`

Oder manuell:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm start
```

Das Konsolenfenster zeigt danach die Adressen und die **Spielleiter-PIN**:

```text
  Spielleitung:   http://192.168.178.42:3000/#/gm
  Spieler (WLAN): http://192.168.178.42:3000
  Leinwand/TV:    http://192.168.178.42:3000/#/screen
  Spielleiter-PIN: 4821
```

**Handys kommen nicht rein?** Unter Windows einmal `netzwerk-freigeben.bat`
ausführen (fragt nach Administratorrechten). Das Skript legt eine Freigabe für
den Spielport an (nur lokales Netz) und entfernt Sperrregeln, die Windows für
Node.js angelegt hat, wenn die Firewall-Abfrage beim ersten Start abgebrochen
wurde. `quickstart.bat` bietet das beim Start automatisch an. Test am Handy:
`http://<Adresse>:3000/health` muss `{"status":"ok"}` zeigen.

Ablauf am Spielabend: Spielleitung öffnen → PIN → **Vorbereitung** → Welt
„▶ Runde starten“ → Leinwand auf dem TV öffnen → Mitspieler scannen den QR-Code.
Eine Schritt-für-Schritt-Anleitung steht in [QUICKSTART.md](QUICKSTART.md).

## GitHub Pages

Der Workflow `.github/workflows/pages.yml` veröffentlicht die App auf GitHub
Pages (einmalig unter _Settings › Pages › Source_ „GitHub Actions“ wählen).
Dort gilt:

- **Vorbereiten geht offline:** Alle Editoren laufen im Browser, Welten werden
  im Browser gespeichert und als Datei exportiert. Am Spielserver importiert
  die Spielleitung die Datei unter _Vorbereitung › Importieren_.
- **Mitspielen leitet zum Server weiter:** Spieler geben auf der Pages-Seite die
  Adresse des Servers ein (z. B. `192.168.178.42:3000`) und landen dann auf der
  vom Server ausgelieferten App.

Warum nicht direkt? Eine HTTPS-Seite darf keine unverschlüsselte Verbindung zu
einem Gerät im Heimnetz aufbauen (Mixed Content, Private Network Access). Der
Server liefert deshalb dieselbe App selbst aus; der QR-Code auf der Leinwand
führt direkt dorthin.

## Entwicklung

```sh
pnpm run check      # Format, Lint, Build, Typen, Tests
pnpm run dev        # Server (node --watch) + Vite-Dev-Server mit Proxy
pnpm run build:pages
```

| Variable              | Standard        | Zweck                                         |
| --------------------- | --------------- | --------------------------------------------- |
| `PNP_ENGINE_HOST`     | `0.0.0.0`       | Bindeadresse                                  |
| `PNP_ENGINE_PORT`     | `3000`          | Port                                          |
| `PNP_ENGINE_DATA_DIR` | `data`          | Datenordner (relativ zum Repo oder absolut)   |
| `PNP_ENGINE_GM_PIN`   | erzeugt         | feste Spielleiter-PIN statt `data/gm-pin.txt` |
| `PNP_ENGINE_WEB_DIR`  | `apps/web/dist` | gebaute Web-App                               |

```text
apps/
  server/     Fastify + Socket.IO, JSON-Speicher, KI-Anbindung
  web/        React-App: Start, Spielleitung (#/gm), Spieler (#/play), Leinwand (#/screen)
packages/
  shared/     Domänenmodell, reiner Reducer, Projektionen, Würfel, Socket-Vertrag, Demo-Welt
```

Architektur und Sicherheitsmodell: [ARCHITECTURE.md](ARCHITECTURE.md) ·
Datenablage: [DATA_HANDLING.md](DATA_HANDLING.md) · Ursprüngliches Konzept:
[konzept.md](konzept.md).
