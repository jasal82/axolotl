# Axel der Axolotl

Mobiles Jump'n'Run (HTML5 Canvas, ohne Build-Schritt). 13 Level in vier Jahreszeiten, Weltkarte, vier Bosse.

## Spielen
- `index.html` über einen Webserver öffnen (z. B. GitHub Pages), Handy quer halten.
- Als Web-App installierbar (Manifest + Service Worker): im Browser „Zum Startbildschirm hinzufügen“ startet das Spiel im Vollbild und offline.

## Steuerung
- Linke Bildschirmhälfte: frei platzierbarer Joystick (leicht ziehen = gehen, weit ziehen = rennen, nach unten = ducken).
- Rechte Hälfte antippen: springen (gedrückt halten = höher). Runde Taste B: Wirbelangriff, mit Blasenblume Blasen schießen.
- Einstellungen: alternativ feste Pfeiltasten, Musik/Effekte/Vibration.
- Tastatur: Pfeile/WASD, Shift rennen, Leertaste springen, X Aktion, P Pause.

## Aufbau
- `js/data.js` Level-Bausteine, Themen, Level, Story
- `js/audio.js` Chiptune-Synth und Effekte
- `js/art.js` Sprites, Kacheln und Hintergründe (prozedural, mit Outline)
- `js/game.js` Physik, Gegner, Bosse
- `js/render.js` Darstellung und HUD
- `js/main.js` Eingabe, Menüs, Weltkarte, Hauptschleife
