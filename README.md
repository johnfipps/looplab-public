# LoopLab!

A browser-based step sequencer for making beats in the music classroom. Choose **Load Demo Song** to hear HippoHoppo.

## Run locally

With Node.js installed, run:

```sh
npx --yes http-server dist -a 127.0.0.1 -p 8080
```

Open http://localhost:8080 in Chrome. Use localhost for local Web MIDI and service worker support. Project saves live in your browser. Use **SAVE** to keep a portable copy.

## Test

```sh
npm test
```

The static site lives in `dist/`. No build step is required. The bundled MP3 encoder's license and notices live in `dist/vendor/`.

Fonts are bundled locally for offline use; their OFL notices are in `dist/vendor/fonts/`.

Keyboard: Tab enters a musical grid, arrow keys move between cells, and Enter or Space toggles a step or piano-roll note. Piano keys play while Enter or Space is held. Ctrl/Cmd+Z undoes an edit. Escape silences the studio when focus is outside an editable field or dialog.

### Piano Roll → Music Tools

Open Music Tools and choose a key and scale. Highlight marks scale tones and gives the root a brighter stripe. Snap applies to drawn roots and the note you drag, preserving intervals. MIDI performances and existing notes stay as played. Draw offers single notes, triads, power chords and sevenths. Ghost notes show other melodic tracks in dashed outlines.

Turn on Select and drag a box, then turn Select off to drag the group. Shift-drag to resize, transpose by semitones or duplicate immediately after the selection. Velocity lane lets you drag each note's bar independently, including notes in a chord. Humanize uses Feel to vary velocity and slightly delay selected attacks while keeping their written positions. Undo to compare.

The panel starts closed. Closing it leaves tools active. Choose Single note to exit chord drawing. Tool settings are session controls. Edits to notes, including humanized timing, are saved in the project.

### Audio Engine 2.0

The studio uses [Sound Check](docs/sound-check.md) Preview 02 for P-Bass, Rhodes, piano, electric guitar, fuzz guitar and the 808 kick, snare, closed hat and crash. Three velocity layers respond to drawing and MIDI. Each of the four drums rotates through three takes. Other kits, open hats and the original plucked bass keep their own sounds. Existing projects use the upgraded voices automatically.

The offline installer caches the six compressed banks (895,311 bytes combined). Only selected instruments are decoded. Switching the last track away from a bank releases the pool reference. A pending export can keep that bank alive until rendering finishes. Live and offline players share samples and use separate drum counters. If loading fails the original engine covers the affected instrument. Reselect the instrument after switching away, or reload to retry.

To test on a Chromebook, open the studio online first, allow the service worker to install, then reopen offline. Try light and hard notes on P-Bass and repeated snare hits on MiniLab pad 2. Check a busy song, instrument switching, and export with the actual classroom hardware.
