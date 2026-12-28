# LoopLab! Sound check

Open [the listening lab](https://johnfipps.github.io/looplab-public/listen/) in Chrome. Choose an instrument, press Play and switch with A and B. Both clips are rendered locally and played in sync, with equal full-clip RMS and shared peak headroom. Equal RMS is an approximation of perceived loudness. The lab does not access saved projects or change the classroom player.

A uses the production StudioAudio path with dry tracks, including the default 808 kit and synthesized electric piano. B uses the same mixer with original pre-rendered samples. The electric piano uses the sampled piano release because its decay is baked into the sound. The new drums are a different voicing, not a recreation of the original kit.

Each melodic instrument has five roots and three velocity layers. Each of four drums has three layers with three alternating takes. The repeated hits demonstrate alternation. The preview fetches just the selected bank unless you choose Keep all six offline. That option also saves the preview page and dependencies in its own service worker scope. Reopen the same URL with the trailing slash.

## Development measurements

Median milliseconds across three warm runs in headless Chromium. Each run schedules four bursts of 24 voices through a six-second stereo offline context at 44.1 kHz. Preparation includes context setup, generation or decode and buffer creation. Download is excluded. Render includes scheduling. A always runs first. Results depend on hardware and browser load.

| Instrument | Prep A | Prep B | Render A | Render B | Samples A (MiB) | Samples B (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| Drums | 23.6 | 38.0 | 128.6 | 135.1 | 0.29 | 3.25 |
| P-Bass | 40.7 | 42.5 | 123.2 | 131.4 | 1.09 | 3.85 |
| Piano | 121.6 | 31.1 | 118.2 | 124.2 | 1.09 | 3.85 |
| Rhodes | 13.1 | 47.6 | 233.5 | 122.1 | 0 | 3.85 |
| Electric guitar | 33.9 | 30.3 | 124.0 | 126.9 | 1.09 | 3.85 |
| Fuzz guitar | 45.2 | 55.8 | 108.0 | 122.1 | 1.09 | 3.85 |

These timings describe the first preview. Preview 02 softens the P-Bass and Rhodes attack and adds a harder fuzz clipping stage. Its six Ogg files total 895,311 bytes. All B banks together would hold about 22.5 MiB of decoded mono sample data. Figures exclude temporary buffers, rendered clips, effects, audio contexts, browser overhead and the rest of the app. The lab renders offline, so it cannot measure live MIDI latency or detect audio dropouts in the full studio.

On a classroom Chromebook run the test three times per instrument, compare the middle results, then disconnect Wi-Fi after saving offline and reopen the page. Prioritize piano and Rhodes for a live trial if the sound wins. Test live MIDI, voice limits and switching under sequencer load before replacing production sounds.

Rebuild banks from the repository root with `python tools/render-bank.py` using NumPy, SciPy and FFmpeg with libvorbis. Keep the sample order and timing in sync with dist/listen/engine.js.
