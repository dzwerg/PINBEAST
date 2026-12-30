# PINBEAST WEB v1.0.0
## DATENZWERGS EDELSCHROTT

[Im Browser spielen](https://dzwerg.github.io/PINBEAST/) · [Testbericht](TEST-REPORT.md) · [Entwicklung](HANDOFF.md)

Monophoner Modularsynthesizer mit einer vom VCS3 inspirierten Frontplatte. Die Klangerzeugung läuft lokal im AudioWorklet. Keine Installation, Samples oder externen Bibliotheken zur Laufzeit. GitHub Pages liefert die statischen Dateien aus.

### Erste Minute

1. Lautstärke niedrig einstellen, **Audio an** drücken und eine Taste halten. Die Computertasten A W S E D F T G Z H U J K spielen eine chromatische Oktave.
2. In **Amber Lead** verändert die horizontale Joystickbewegung die Filterfrequenz. Vertikal wird OSC 1 leicht verstimmt. Der zuletzt aufgesetzte Finger führt den Stick. Beim Loslassen übernimmt der verbleibende Finger.
3. OSC 1 mit **Wave** auf Pulse schalten. Einen weißen Pin zwischen Stick Y und Width 1 setzen und die Pulsbreite spielen.
4. Regler vertikal ziehen, mit Umschalt fein einstellen oder Pfeiltasten verwenden. Schalter lassen sich durch Antippen weiterschalten. Doppelklick auf kontinuierliche Regler lädt den Werkswert.
5. **Panic** löscht die klingende Stimme und den Hall. Die nächste Note aktiviert die Ausgabe wieder. Direkte Verbindungen zum Ausgang können auch ohne gedrückte Taste dauerhaft klingen.

### Patchen

Zeilen sind Quellen, Spalten Ziele. Farbe wählen und Buchse antippen. Die gleiche Farbe entfernt den Pin. Im Querformat passt sich das gesamte Instrument an Fensterhöhe und -breite an. Vollbild blendet bei unterstützten Browsern die Browserleisten aus. Im Smartphone-Hochformat bleiben die Tasten am unteren Rand erreichbar. Die Module sind untereinander angeordnet, das Steckfeld lässt sich seitlich verschieben.

| Pin | Widerstand | relativer Leitwert |
| --- | --- | --- |
| Weiß | 2,7 kΩ ±5 % | 0,952 bis 1,053 |
| Rot | 2,7 kΩ ±1 % | 0,990 bis 1,010 |
| Grün | 68 kΩ | 0,0397 |

Jeder Eingang summiert die Produkte aus Quellwert und 2700 Ω / R. Die Toleranz ist pro Buchse reproduzierbar. Grün eignet sich für feine Modulation. Jeder Weg braucht ein Sample. Begrenzte Zustände, Sättigung und Gleichspannungsfilter am Ausgang kontrollieren Rückkopplungen. Selbstschwingung und starke Pegeländerungen bleiben möglich.

**Ein Patch von Grund auf** beginnt mit Werk und Leeren. OSC 1 mit Ring A, OSC 2 mit Ring B und Ring Mod mit Filter in verbinden. Filter auf VCA in und Trapezoid auf VCA CV stecken. VCA mit Out L und Out R verbinden. Für Raum zusätzlich VCA auf Spring und die Spring-Zeile auf beide Ausgänge stecken. Bias öffnet den VCA unabhängig von der Hüllkurve.

Die Oszillatoren folgen im Audio-Bereich der Tastatur. Low schaltet auf eine feste tiefe Basisfrequenz, Tune und Fine bleiben aktiv. Sync setzt OSC 2 oder 3 beim Umlauf von OSC 1 zurück. Der Trigger folgt ohne Pin dem Tastengate. Mit Pin gilt die steigende Flanke am Eingang. Attack steigt an, On hält nach dem Loslassen, Decay fällt ab. Repeat durchläuft bei gehaltenem Trigger auch die Off-Pause. Pan gewichtet die beiden Ausgangsbusse.

### Speicher und Aufnahme

- 32 Werksklänge. Speichern überschreibt den gewählten lokalen Speicherplatz samt Matrix und MIDI-Zuweisungen. Werk lädt die Ausgangswerte in den Editor. Zum dauerhaften Zurücksetzen danach speichern. Vor einem Wechsel Änderungen sichern.
- Export und Import übertragen den aktuellen Klang als JSON. Import überschreibt den lokalen Platz erst nach Speichern. Klang variiert Parameter, Matrix erzeugt neue Verbindungen mit einem spielbaren Grundsignalweg.
- MIDI aktivieren und Browserzugriff erlauben. Learn drücken, Regler wählen und Controller bewegen. CC 1 und 11 liefern zusätzlich Wheel und Expression. Velocity steht als Matrixquelle zur Verfügung. Die letzte gehaltene Note hat Vorrang. Web MIDI erfordert Browserunterstützung.
- WAV startet die Stereoaufnahme. Stop lädt eine PCM-Datei mit 16 Bit und der Abtastrate des Audiokontexts herunter. Aufnahmen liegen bis zum Stop im Arbeitsspeicher. Für lange Sitzungen einzelne Takes speichern.

### Lokal ausführen

Im Projektordner mit Python 3 starten und [localhost](http://localhost:8173/) öffnen.

```sh
python3 -m http.server 8173 --directory web
```

Der Browser benötigt AudioWorklet und WebAssembly über HTTPS oder localhost. Der kompilierte Kern liegt in web/engine.wasm. Build und Tests stehen in [HANDOFF.md](HANDOFF.md).
