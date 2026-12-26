<h1><img src="docs/assets/brand/logo-lupe.svg" alt="" width="40" height="40"> EnerLens Card</h1>

Eine **hoch-konfigurative** Energiefluss-Karte für Home Assistant. PV, Netz,
Haus und Batterie in fünf Anordnungen — dazu optional eine Aufschlüsselung,
woraus der Hauswert und die PV-Anteile eigentlich bestehen.

**Ausführliche Dokumentation und viele Live-Demos: <https://wawersich.github.io/enerlens-card/de/index.html>**

*[English version of this page](README.md)*

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-de-dark.svg">
  <img src="docs/images/card-de-light.svg" alt="EnerLens Card" width="690">
</picture>

## Was sie anders macht

- **Fünf Anordnungen:** Kreuz, zwei um 45° gedrehte Quadrate oder zwei Dreiecke,
  mit geschwungenen oder geraden Linien.
- **Mehrere PV-Quellen:** Dach, West, Balkon — jede mit eigenem Anteil am Ring
  und auf Wunsch eigener Zeile; kein Summen-Helfer nötig.
- **Verbraucher als Aufschlüsselung:** Liste und Ring zeigen, woraus der
  Hauswert besteht; der Rest fasst zusammen, was nicht einzeln gemessen wird.
- **Mittelwerte:** 2 und 15 Minuten, frei einstellbar, beruhigen das Bild,
  ohne die Zahlen zu verfälschen.
- **Energie statt Leistung:** Heute, Gestern, 24 h, Woche, Monat, Jahr, 365 Tage und mehr —
  aus der Statistik der Leistungssensoren, ohne Energie-Sensoren.
- **Beide Richtungen auf einen Blick:** Ein Tipp auf Netz oder Batterie zeigt
  Bezug und Einspeisung bzw. Entladen und Laden in einem Diagramm, bei der
  Batterie mit dem Ladestand darunter.
- **Quick-Buttons im Kopf:** Glättung, Leistung/Energie, PV-Skala und
  Listenumfang mit einem Tipp — zum Weiterschalten oder aufgeklappt, in drei
  Darstellungen.
- **Bewegung nach Wahl:** Punkte in sieben Designs, Anzahl, Größe und Tempo
  einstellbar; der Ring überholt, blendet über oder springt.
- **Zusatzwerte an den Verbrauchern:** Ring, zwei Balken und Füllung je Zeile —
  der Ladestand des Autos an der Wallbox, das Warmwasser der Wärmepumpe, der
  Fortschritt des 3D-Druckers. Zeilen lassen sich oben oder unten anpinnen, in
  der Liste halten und hervorheben; der Rest ebenso
  ([mehr](https://wawersich.github.io/enerlens-card/de/consumers.html)).
- **Mehr in der Liste:** Werte als Text unter dem Verbraucher — die kWh von
  heute, eine Temperatur, ein Status —, eine kleine Verlaufslinie der letzten
  Stunden und ein Rahmen in der Farbe der Zeile, für Verbraucher und PV-Zeilen
  getrennt. Die Liste kann im Bogen stehen, die Linien kommen radial aus ihrem
  Kreis ([mehr](https://wawersich.github.io/enerlens-card/de/consumers.html)).
- **Zusatzwerte an den Knoten:** Tagesertrag, Autarkie, Restenergie und alles
  andere, was eine Entität hergibt.
- **Netzausfall:** rote Leiste und durchgestrichener Netz-Knoten statt „0 W“.
- **Alles im Editor:** fast jede Einstellung ist ein Klick, die Karte live
  daneben — auch die Farben.

Ausprobieren lässt sich das alles auf der
[Homepage](https://wawersich.github.io/enerlens-card/de/index.html): Die
Karten dort sind keine Bilder, sondern die echte Karte mit ausgedachten Werten.

## Installation

### Marketplace (HACS)

Seit Home Assistant 2026.11 heißt HACS *Marketplace* (*Einstellungen →
Marketplace*); in älteren Versionen gelten dieselben Schritte in HACS.

1. Im Marketplace nach *EnerLens* suchen, installieren, Browser neu laden
2. Der Marketplace trägt die Ressource
   `/local/community/enerlens-card/enerlens-card.js` selbst ein (HACS vor
   2026.11: `/hacsfiles/enerlens-card/enerlens-card.js`); erscheint die Karte
   nicht, unter *Einstellungen → Dashboards → Ressourcen* nachsehen

### Von Hand

1. `enerlens-card.js` aus dem letzten Release herunterladen
2. Nach `config/www/` kopieren
3. Unter *Einstellungen → Dashboards → Ressourcen* eintragen:
   `/local/enerlens-card.js` als *JavaScript-Modul*

## Erste Schritte

Im Dashboard *Karte hinzufügen* → *EnerLens*. Der Editor führt durch alles
Weitere; YAML braucht es nicht. Wer es trotzdem vorzieht:

```yaml
type: custom:enerlens-card
entities:
  solar: sensor.pv_leistung
  grid: sensor.netz_leistung
  house: sensor.hausverbrauch
```

## Dokumentation

Die vollständige Anleitung — Einrichtung, alle Funktionen und alle Optionen —
steht auf der [Homepage](https://wawersich.github.io/enerlens-card/de/index.html).

## Verwandte Projekte

- [Heat Pump Lens Card](https://github.com/jsiegele/heatpump-lens-card) von
  jsiegele: eine Wärmepumpe als Live-Flussbild im Stil von EnerLens. Ein
  unabhängiges Projekt; Fragen und Probleme bitte dort melden.

## Lizenz

MIT
