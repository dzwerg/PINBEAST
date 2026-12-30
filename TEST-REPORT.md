# PINBEAST WEB v1.0.0 · Testbericht

## Ergebnis

Die automatisierten Prüfungen bestanden lokal. Der Chromium-Test bestand zusätzlich auf [GitHub Pages](https://dzwerg.github.io/PINBEAST/). Der Deployment-Run für den Pages-Commit 158507a meldete success. Lokale und abgerufene engine.wasm hatten denselben SHA-256-Wert `e3d547844a005a037ee69761c09ae237b05fed594346bbc0f4597c4f149d7e59`.

## DSP

- tests/native.cpp mit GCC, C++17 und UndefinedBehaviorSanitizer prüfte alle 256 Positionen in drei Farben auf Ziel und Widerstandsbereich, die Phasenfolge des wiederholten Trapezoids, einen isolierten linken Ausgang und A4. 439 positive Nulldurchgänge in der ersten Sekunde lagen innerhalb der Toleranz von einem Durchgang.
- tests/check.mjs prüfte den kompilierten WASM-Kern. Alle 32 Werksklänge lieferten ein Signal und nach JSON-Rundlauf denselben Spitzenwert in einer neuen Instanz. Ein ungültiges Pin-Array wurde abgelehnt.
- Differenzprüfungen deckten die vier Wellenformen aller drei Oszillatoren, PWM, Sync, beide Rauschfarben, Ringmodulation mit einem und zwei Eingängen, LP/HP/BP, VCA-Steuerung, Federhallausklang und Pan ab. Sie messen Signalenergie und ersetzen keinen Hörvergleich.
- Alle 256 weißen Pins gleichzeitig, maximale Resonanz und maximale Hallzeit über je zehn Audiosekunden sowie 200 deterministische Zufallsbelegungen über je 0,5 Sekunden blieben endlich und unter der geprüften Grenze von 0,851. Das schließt hörbare Selbstschwingung ausdrücklich ein.

| Belegung | kHz | Peak absolut | ms Rechenzeit pro Audiosekunde |
| --- | ---: | ---: | ---: |
| Amber Lead | 48 | 0,283 | 11,6 |
| 256 Pins | 44,1 | 0,300 | 34,9 |
| 256 Pins | 48 | 0,308 | 52,0 |
| 256 Pins | 96 | 0,368 | 84,5 |
| 256 Pins | 192 | 0,410 | 143,7 |

Gemessen wurde die verstrichene Zeit der render-Aufrufe mit 128 Frames in Node 24 auf dem Cloud-Rechner. Ein früherer Durchlauf mit 256 Pins bei 48 kHz benötigte 27,9 ms/s. Die Zahlen hängen von der Systemlast ab und enthalten weder UI noch Audiotreiber. Eine Garantie für unterbrechungsfreien Betrieb auf einzelnen Mobilgeräten lässt sich daraus nicht ableiten.

## Browser

tests/browser.py verwendete Chromium mit Playwright. Die Live-Prüfung erzeugte eine nicht stumme Stereo-WAV mit 39.680 Frames bei 44,1 kHz. Nach Panic war die zweite Aufnahme stumm. Weitere Prüfungen umfassten MIDI-Note und CC 74 über simulierten Web-MIDI-Eingang, Learn, grüne Pins, Speichern, beide Zufallsschalter, Leeren, bytegleichen JSON-Reexport nach Import, Wiederherstellung eines Reglers nach Reload, zwei gleichzeitige Touchpunkte am Joystick, Rückkehr zur Mitte, Reglerziehen und Tastenfreigabe. Bei 320, 390, 768 und 1024 Pixel Breite blieb die Seite innerhalb des Viewports. Das Steckfeld scrollt auf schmalen Geräten intern.

Der Cloud-Proxy wurde vom Test-Chromium zunächst mit ERR_CERT_AUTHORITY_INVALID abgewiesen. Nur für den isolierten Live-Test wurde TEST_PROXY=1 gesetzt. Der normale Abruf per curl und der lokale Browsertest benötigten keine Ausnahmeregel. Die Web-App verändert keine Zertifikatsprüfung.

## Offene Geräteprüfungen

Keine physischen MIDI-Controller, Touchgeräte oder Audiomonitore standen für einen Praxistest zur Verfügung. Safari, Firefox, reale Ausgangslatenz, Langzeitaufnahmen und subjektiver Klang wurden nicht geprüft. Die Anleitung zur Wiederholung steht in HANDOFF.md.

## Layout-Update · Fit-to-Screen

tests/layout.py prüft in Chromium Fenstermaße, die Trefferflächen der Bedienelemente, Textüberlauf und jede der 256 Zellproportionen. Die Screenshots wurden visuell kontrolliert. Für alle folgenden Querformate waren beide Scrollrichtungen überflüssig. Die Größen sind auf CSS-Pixel gerundet.

| Fenster | Zellkante |
| --- | ---: |
| 1280 × 720 | 24 |
| 1366 × 768 | 26 |
| 1920 × 1080 | 36 |
| 1920 × 1200 | 40 |
| 2560 × 1440 | 48 |
| 1024 × 768 | 25 |
| 1180 × 820 | 27 |
| 1366 × 1024 | 34 |
| 1280 × 600 | 18 |
| 844 × 390 und 667 × 375 | 12 |

Alle 37 Regler, 25 Tasten, Pins und übrigen Bedienelemente waren im Querformat am Mittelpunkt erreichbar. Vollbild ein/aus, Spielhilfe und Setzen des letzten Pins bestanden. Der Funktionstest tests/browser.py bestand weiterhin. Die iPad-Größen sind simulierte Viewports, keine Safari-Hardwaretests. Sehr kleine Querformate ergeben entsprechend kleine Touchziele. Bei 390 × 844 greift das scrollbare Hochformat mit 29-Pixel-Zellen.
