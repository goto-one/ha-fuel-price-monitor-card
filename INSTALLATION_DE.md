# Fuel Price Monitor Card – deutsche Anleitung

[English README](README.md) · [Versionshistorie](CHANGELOG.md)

Die Card fasst deine vorhandenen Kraftstoffpreissensoren in einer schnellen Dashboard-Übersicht zusammen. Sie ist unabhängig von der verwendeten Integration und benötigt keine zusätzlichen Custom Cards, Hilfsentitäten, externen Bildquellen oder API-Schlüssel. Die Preise stammen aus deinen bereits eingerichteten Home-Assistant-Entitäten, beispielsweise Tankerkönig.

<p align="center">
  <img src="docs/screenshots/dark-mode.webp" width="46%" alt="Dunkles Theme mit E10 und Preisverlauf" valign="top" />
  <img src="docs/screenshots/light-mode.webp" width="46%" alt="Helles Theme mit Dieselpreisen" valign="top" />
</p>

*Echte HA-Screenshots der v0.1.7. Dunkle Ansicht: Ausschnitt aus der Editor-Vorschau. Die Preise sind Momentaufnahmen, keine aktuellen Live-Angebote.*

## Installation

### Über HACS (empfohlen)

1. **HACS** öffnen und nach **Fuel Price Monitor Card** suchen.
2. Den Repository-Eintrag öffnen, die Card herunterladen und das Dashboard neu laden.
3. Dashboard bearbeiten und über **Karte hinzufügen** die Fuel Price Monitor Card auswählen.

Die Card wurde über [PR #17006](https://github.com/hacs/default/pull/17006) in den offiziellen HACS-Katalog aufgenommen. Die Aktualisierung des Katalogs kann etwas dauern. Falls sie noch nicht sichtbar ist, kann `https://github.com/goto-one/ha-fuel-price-monitor-card` weiterhin als benutzerdefiniertes Dashboard-Repository hinzugefügt werden. Bestehende HACS-Installationen können normal aktualisiert werden.

Pro Card genügt eine Dashboard-Ressource. Den HACS-Pfad `/hacsfiles/ha-fuel-price-monitor-card/fuel-price-monitor-card.js` (ggf. mit Cache-Parameter) beibehalten; keine zusätzliche `/local/`-Ressource für dieselbe Card anlegen.

### Manuell

1. `fuel-price-monitor-card.js` aus dem Release herunterladen und nach `/config/www/` kopieren. Beim erstmaligen Anlegen des Ordners `www` ist gegebenenfalls ein HA-Neustart nötig.
2. Unter **Einstellungen → Dashboards → Ressourcen** eine Ressource hinzufügen. Gegebenenfalls im Benutzerprofil den erweiterten Modus aktivieren.
3. URL `/local/fuel-price-monitor-card.js?v=0.2.5`, Typ **JavaScript-Modul** auswählen.
4. Browser neu laden und die Karte zum Dashboard hinzufügen.

Du brauchst nur diese eine JS-Datei. Die Logos und alle weiteren Bestandteile sind bereits enthalten.

## In wenigen Schritten einrichten

### 1. Tankstellen hinzufügen

Kartentitel festlegen, **Tankstelle hinzufügen** wählen und die gewünschten Tankstellen in der bevorzugten Reihenfolge anlegen. Mit den Pfeilen kannst du die Reihenfolge ändern. Immer nur eine Tankstelle wird zur Bearbeitung aufgeklappt.

![Tankstellenübersicht](docs/screenshots/editor-overview.webp)

### 2. Preissensoren und optionale Angaben

![Tankstelle bearbeiten](docs/screenshots/editor-station.webp)

| Einstellung | Bedeutung |
| --- | --- |
| Kraftstoffsorte | Frei benennbar, z. B. E10, E5, Diesel oder HVO100. Gleiche Bezeichnung für vergleichbare Sorten verwenden. |
| Preisentität | Vorhandenen Sensor mit dem Kraftstoffpreis auswählen. |
| Weitere Kraftstoffsorte | Nur hinzufügen, wenn du mehrere Sorten anzeigen möchtest. |
| Tankstellenname | Automatischen Namen bei Bedarf überschreiben. |
| Statusentität | Optional: Sensor für geöffnet/geschlossen auswählen. |
| Markenlogo | Automatische Erkennung oder manuelle Markenauswahl. |
| Weitere Sensoren finden | Passende Preis- und Statussensoren am selben HA-Gerät vorschlagen lassen. Vorschläge werden nur auf Wunsch übernommen. |

Ein Preissensor pro Tankstelle reicht aus. Es müssen weder alle Kraftstoffsorten noch Öffnungszeiten konfiguriert werden. Über die erweiterten Einstellungen sind eigene Statuswerte und ein lokaler Bildpfad möglich. Für Tankerkönig funktionieren die üblichen Statuswerte normalerweise automatisch.

### 3. Preisanzeige und Graph

![Preisanzeige und Preisverlauf](docs/screenshots/editor-display-history.webp)

- **Preisanzeige:** Spalten, Reihenfolge, Logos, Bestpreisrahmen, optional Status und Preisdifferenz. Geschlossene Tankstellen können ausgegraut und vom Bestpreis ausgeschlossen werden.
- **Preisverlauf:** Graph ein-/ausschalten, einzelne oder mehrere Tankstellen vergleichen, Standardzeitraum wählen. Tagesminimum und -maximum, Kennzahlen und Legende lassen sich ein- und ausblenden.
- **Erweiterte Graph-Einstellungen:** Individueller Standardzeitraum, Datenquelle, Höhe, Linienstärke und automatische oder manuelle Y-Achse.

### 4. Design anpassen

![Design und Sprache](docs/screenshots/editor-design.webp)

Hintergrundfarbe und Deckkraft, Rahmen, Schatten und Rundung sind individuell einstellbar. Unter **Farben und Linien** kannst du den Bestpreisrahmen und die Graphfarben ändern. **Standarddesign wiederherstellen** setzt ausschließlich das Design zurück. Die Sensoren und Graph-Einstellungen bleiben erhalten.

Die Card unterstützt zehn Sprachen: Deutsch, Englisch, Französisch, Spanisch, Italienisch, Portugiesisch (europäische Variante), Türkisch, Tschechisch, Niederländisch und Polnisch. Unter **Erweiterte Einstellungen → Sprache** kannst du sie direkt auswählen oder automatisch aus Home Assistant übernehmen. Eigene Titel, Tankstellennamen, Kraftstoffbezeichnungen und Entitäten bleiben erhalten. Nicht unterstützte Sprachen verwenden Englisch. Preise und Datumsangaben werden entsprechend der Sprache formatiert; die Einheit des Sensors bleibt erhalten.

**Darstellungsmodus:** Unter **Design** zwischen **Automatisch**, **Hell** und **Dunkel** wählen. Automatisch folgt Home Assistant; Hell und Dunkel erzwingen nur die passende Schrift- und Bedienpalette. Hintergrundtransparenz, Rahmen und Schatten bleiben separat einstellbar.

<p align="center"><img src="docs/screenshots/v0.2.5-theme-dropdown.png" width="390" alt="Darstellungsmodus im Editor: Automatisch, Hell und Dunkel" /></p>

*Offline-Browser-Vorschau der neuen Einstellung.*

## Im Alltag bedienen

| Anzeige oder Aktion | Bedeutung |
| --- | --- |
| Grüner Rahmen (Standard) | Günstigster verfügbarer Preis; Gleichstände werden ebenfalls hervorgehoben. |
| Geschlossen seit 21:00 Uhr | Nachgewiesene Schließzeit aus der HA-Historie; der letzte gültige Preis wird bei fehlendem Live-Wert ausgegraut angezeigt. |
| Blaues Doppelhäkchen | Für den Graphen ausgewählte Tankstelle. |
| Tankstellenkachel anklicken | Preisverlauf der Station auswählen. |
| Zeitraum oben rechts | 24 Stunden, 7, 14, 30 Tage, 0,5 Jahr, 1 Jahr oder Max direkt auswählen. |
| Aktuellen Wert unter dem Graphen anklicken | Öffnet das native HA-Entitätsfenster mit dem normalen Sensorverlauf. |

Die gewählte Zeitspanne bleibt beim Wechsel von Tankstelle oder Kraftstoff erhalten. Nach dem Neuladen gilt wieder der konfigurierte Standard. Bei nur einer Kraftstoffsorte entfällt eine unnötige Kraftstoffauswahl. Ist der Graph aus, wird keine Graph-Historie abgefragt. Für bestätigte geschlossene Tankstellen kann die Card dennoch eine separate, zeitlich begrenzte Recorder-Abfrage ausführen.

## Preise nach Ladenschluss

Wenn du eine Statusentität für geöffnet/geschlossen zugeordnet hast, ergänzt die Card bei nachgewiesenem Ladenschluss die Uhrzeit, z. B. **Geschlossen seit 21:00 Uhr**. Seit Mitternacht erscheint bei Bedarf „gestern“, bei länger zurückliegenden Schließungen das Datum. Die Zeitzone stammt aus Home Assistant. Ist die Schließzeit nicht zuverlässig nachweisbar, bleibt die Anzeige „Geschlossen“.

Liefert eine geschlossene Tankstelle weiterhin einen gültigen Preis, bleibt dieser erhalten. Wechselt der Preissensor auf `unavailable` oder `unknown`, verwendet die Card den letzten gültigen Rohwert aus dem Recorder. Bei bekannter Schließzeit werden spätere Werte nicht als Ersatz verwendet. Die Card fragt bei bestätigten Schließungen die letzten sieben Tage ab, unabhängig vom Graph-Zeitraum, und hält das Ergebnis fünf Minuten im Cache. Ohne gültigen Wert bleibt der Strich stehen. Historische Ersatzpreise werden ausgegraut dargestellt, auch wenn die Kachelausgrauung deaktiviert ist. Sie beeinflussen weder den Bestpreisvergleich noch Min-/Max-Werte. Beim Wiederöffnen wird der historische Ersatz sofort entfernt. Es gibt keine geschätzten Öffnungszeiten oder externen Abfragen. Bestehende Einstellungen bleiben erhalten.

## Gut zu wissen

Die Preise kommen ausschließlich aus deinen HA-Entitäten. Die Card selbst fragt keine externen Dienste ab. Je nach Zeitraum und Recorder-Einstellungen verwendet der Graph echte Preisänderungen, Stunden- oder Tagesstatistiken. 0,5 Jahr entspricht 182 Tagen, 1 Jahr 365 Tagen. Bei diesen langen Zeiträumen und Max verwendet die Card für ältere Daten Tagesstatistiken und für gestern/heute Stundenstatistiken, sofern verfügbar. Im Automatikmodus ergänzt sie verfügbare Rohdaten vor und nach den Statistiken. Max beginnt beim ältesten verfügbaren Datenpunkt der dargestellten Sensoren; gelöschte Recorder-Daten können nicht wiederhergestellt werden. Tages- und Stundenmittelwerte müssen nicht jedes echte Tagesmaximum erreichen. Fehlende Werte werden optisch mit dem zuletzt bekannten Preis fortgeschrieben; tatsächliche Min-/Max-Werte und der aktuelle Sensorwert werden nicht verändert; die Anzeige bei geschlossenen Tankstellen kann bei fehlendem Live-Wert einen historischen Ersatzpreis verwenden. Für den laufenden Tag berücksichtigen die gezeichneten Min-/Max-Referenzlinien auch die beobachteten Grenzen des Vortages. Weitere technische Einzelheiten stehen im [Konfigurationshandbuch](docs/CONFIGURATION.md#history-and-recorder).

Bei bekannten Marken werden die eingebetteten Logos bevorzugt. Du brauchst keine separaten Logodateien. Eigene lokale Bilder (z. B. `/local/logos/meine-tankstelle.webp`) sind optional; bei Ladefehlern greift die Card auf verfügbare integrierte Logos oder das generische Tankstellensymbol zurück.

## Update von einer älteren Version

Bei HACS über die normale Update-Funktion aktualisieren. Bei manueller Installation die vorhandene JS-Datei ersetzen und die bestehende Ressource auf `?v=0.2.5` ändern. Keine zweite Ressource für dieselbe Card anlegen. Browser anschließend mit `Strg+F5` neu laden. Bestehende Tankstellen und Sensorzuordnungen bleiben erhalten. Die früheren getrennten Min-/Max-/Band-Schalter werden auf den gemeinsamen Schalter migriert. Die alten Standardzeiträume 3 bzw. 90 Tage werden auf 7 bzw. 182 Tage umgestellt. Andere individuelle Standardwerte bleiben auswählbar.

## Hilfe bei Problemen

- **Kein Preis:** Entität und numerischen Zustand unter Entwicklerwerkzeuge → Zustände prüfen.
- **Kein Öffnungsstatus:** Die passende Statusentität zuordnen und den Rohzustand prüfen.
- **Kein passendes Logo:** Marke manuell wählen. Bei älteren Versionen zuerst auf v0.1.7 aktualisieren.
- **Fehlende Historie:** Recorder-Aufbewahrung, Ausschlüsse und Statistikfähigkeit des Sensors prüfen.
- **Alte Version sichtbar:** Browser-Cache aktualisieren und doppelte Ressourcen entfernen.

Die Code-Lizenz ist MIT. Die separat zu betrachtenden Markenlogos und vorhandenen Quellenangaben sind unter [LOGO-SOURCES.txt](LOGO-SOURCES.txt) dokumentiert. Die Weiterverbreitungsrechte sind nicht für alle Logos unabhängig bestätigt.
