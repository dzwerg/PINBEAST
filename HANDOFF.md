# PINBEAST WEB v1.0.0 · Entwicklungsplan
1. WP01 · C++17 Voice, C-ABI, statische Web-App, separater Zustand und Routing.
2. WP02 · Monophone Synthese, Modulation, Stereo.
3. WP03 · 16×16 Leitwertmatrix mit expliziter Sample-Verzögerung.
4. Instrument, MIDI, Speicher, Recorder und Touch.
5. Native und Browser-Abnahme, Git und GitHub Pages.

## Verlauf
WP01 · Erstes freistehendes WASM kompiliert. Keine Laufzeitbibliothek erforderlich.

WP02/03 · Stereo-ABI geprüft. Voice::tick liest die vorherige Quellzeile. Matrix::pin speichert nur aktive Kanten. VCS3 als Gestaltungsvorgabe mit eigener Beschriftung und der vorgegebenen modernen Belegung.

WP04 · 37 Parameter, 32 Speicherplätze, MIDI Learn, Touch und Stereo-WAV integriert. Der Panic-Befehl setzt auch Filter und Delay-Speicher zurück.
WP05 · Native Tests, WASM-Lasttest und Chromium-Prüfung abgeschlossen. GitHub hat den Branch gh-pages automatisch aktiviert. Die Pages-API hatte den direkten Einrichtungsversuch mit HTTP 403 abgewiesen. Die Veröffentlichung funktioniert über den Branch.

## Dateien und Schnittstellen

- engine.cpp enthält beast::Voice und den schmalen C-Adapter. matrix.h summiert aktive Verbindungen. Keine dynamische Speicherreservierung in tick(). Je Instanz einen initialisierten Voice-Zustand verwenden.
- web/state.mjs definiert Parameterreihenfolge, Wertebereiche, Presets und JSON-Prüfung. Das Schema v1 enthält p[37], pins[256] in Zeilenfolge und learn als CC-zu-Parameter-Zuordnung. Änderungen an der Reihenfolge erfordern Migration. Die vollständigen Zeilen- und Spaltennamen stehen in sources und targets.
- web/app.js verarbeitet Eingaben. web/audio.mjs verwaltet AudioContext, Downloads und WAV. web/worklet.js übersetzt Nachrichten an Blockgrenzen und entflechtet die Stereoausgabe.
- init(rate) liefert den Puffer für maximal 1024 Stereo-Frames. Vor render(n) alle Parameter mit param(index,value) setzen. clearPins() vor dem Einspielen aktiver connectPin(index,color)-Kanten aufrufen. key(note,velocity) verwendet MIDI-Noten und normierte Velocity, null beendet die Note. stick erwartet ±1, cc zwei Werte von 0 bis 1. Nach reset() Parameter und Pins erneut laden.

## Build und Prüfung

Verwendet wurden Zig 0.13.0 als Clang-Frontend, GCC, Node 24, Python mit Playwright und Chromium unter /usr/bin/chromium. Der Webserver muss für den letzten Aufruf separat laufen.

```sh
make -B CXXW='zig c++ -fno-sanitize=all -fno-stack-protector'
g++ -std=c++17 -O2 -fsanitize=undefined tests/native.cpp -o /tmp/pinbeast-test
/tmp/pinbeast-test
node tests/check.mjs
python3 tests/browser.py
```

Für eine neue Veröffentlichung zuerst den geprüften Stand auf main committen und pushen. Nur web/ wird ausgeliefert. Im sauberen Checkout nach git fetch origin kann ein Commit mit dem Baum von HEAD:web und dem vorherigen Pages-Commit als Eltern erstellt werden.

```sh
site=$(git commit-tree HEAD:web -p origin/gh-pages -m 'Update PINBEAST WEB')
git push origin "$site:refs/heads/gh-pages"
```

## Portierung

Für Linux, Windows und macOS den DSP mit einem C++17-Compiler auf Basis von Clang oder GCC bauen. Für MSVC die drei Compiler-Intrinsics durch entsprechende cmath-Funktionen ersetzen. Für VST3, AU und AUv3 je Plugin-Instanz einen eigenen Voice-Zustand statt des globalen Web-Adapters verwenden. Hostblöcke aufteilen, Automation an Ereignisgrenzen anwenden, Parameter-IDs stabil halten und Audioausgabe in das Hostformat kopieren. Für MPC, Move und OP-1 Field zuerst verfügbare SDKs, Ausführungsrechte, Speicher und Controller prüfen. Diese Hardwareziele und Plugin-Formate sind keine ausgelieferten Builds. Das Federhallmodell nutzt zwei bedämpfte dispersive Verzögerungsleitungen. Es ist keine vermessene VCS3-Schaltungsnachbildung.

## Fit-to-Screen

Die Frontplatte nutzt dynamische Viewport-Einheiten. Die Matrix berechnet ihre Zellkante aus der kleineren verfügbaren Containerdimension nach Abzug der Beschriftungen. Auf breiten Displays stehen die Regler in zwei Gruppen nebeneinander, bei einem Seitenverhältnis bis 3:2 in sechs Reihen. Die Spielhilfe öffnet sich als Dialog. Vollbild benötigt Browserunterstützung und eine Benutzeraktion.

Bei laufendem Webserver mit python3 tests/layout.py http://localhost:8173 prüfen. SCREENSHOTS legt das Ausgabeverzeichnis fest.
