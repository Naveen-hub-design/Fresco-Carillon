# Fresco Carillon

A full-screen 2D Renaissance musical puzzle-platformer built with HTML5 Canvas, CSS, and modular Vanilla JavaScript.

Ascend sunlit dome scaffolds, strike bronze plaster-mosaic carillons in harmonic sequence, navigate unstable lime-plaster tiles and moving scaffolds, and awaken the acoustic gates across six architectural chambers.

## Features

- **Responsive & Full-Screen Gameplay**: Occupies `100vw × 100vh` without scrollbars, scales cleanly across desktop and laptop screens with `devicePixelRatio` sharpness and uniform aspect projection, and supports the browser Fullscreen API (`requestFullscreen()` / `exitFullscreen()`).
- **Rich Procedural Animations**:
  - 9 player animation states (`idle` breathing, `walk`, `run`, `jump`, `fall`, `land` squash-and-stretch, `strike`, `hurt`, `victory`) with smooth interpolation and flowing cape physics.
  - Swinging carillon bells with impact flashes, expanding sound-wave rings, floating musical note glyphs, and harmonic energy pulses.
  - Acoustic gate glow, resonance rings, and smooth opening transitions.
  - Flickering torch sconces, swaying Renaissance banners, stained-glass shimmer, sunlight shafts, parallax arches, and capped ambient dust/plaster particles.
  - Smooth camera follow with look-ahead easing and subtle impact shake.
- **Six Complete Playable Levels** with progressive mechanics, checkpoints, `localStorage` progression, and best clear times.
- **Original Web Audio API Synthesizer**: Synthesized bronze bell harmonics, echoing chimes, chord completions, discordant feedback, gate resonance, tile crack/collapse, footsteps, jump, landing, damage, and a multi-voice grand victory melody.

## Six-Level Campaign

1. **Level 1 — The First Chord** *(Very Easy)*: Beginner scaffold chamber introducing movement, jumping, interactive tutorials, and a 3-note C-major chord (`C4 → E4 → G4`).
2. **Level 2 — The Shattered Harmony** *(Easy)*: Split-lane scaffolds, 2-second collapsing tiles, drying lime plaster, West Gate (`D4 → F#4 → A4`), and Dual-Harmony Final Gate (`G4 → B4 → D5 → G5`).
3. **Level 3 — The Echoing Corridor** *(Medium)*: Long Renaissance echo corridor introducing echoing carillon nodes (`∿`) that repeat their chime and harmonic pulse, moving horizontal/vertical scaffold platforms, and two targets (`E4 → G4 → B4` and `D4 → F#4 → A4 → D5`).
4. **Level 4 — The Crumbling Dome** *(Medium-Hard)*: Vertical dome climb featuring faster `1.4s` amber-rimmed collapsing tiles, narrow ledges, moving scaffold lifts, telegraphed falling plaster debris, and timed musical sequence windows (`C4 → E4 → A4` and `F#4 → A4 → D5`).
5. **Level 5 — The Twin Harmonies** *(Hard)*: Two interconnected bell towers joined by a moving sky-bridge, guarded by swinging bronze pendulum hazards, requiring both tower networks (`C4 → G4 → E4` and `D4 → A4 → F#4 → D5`) to open the Combined Acoustic Gate.
6. **Level 6 — The Final Masterpiece** *(Very Hard)*: Grand Renaissance Dome combining Prelude (`C4 → E4 → G4`), unstable moving/collapsing crossings, Scherzo (`D4 → F#4 → A4 → D5`), and a timed echoing Master Chord (`G4 → B4 → D5 → G5`) to unlock the Grand Acoustic Gate and illuminate the entire dome (`THE HARMONY IS RESTORED`).

## Controls

- **Move Left / Right**: `A` / `D` or `←` / `→`
- **Jump**: `W`, `↑`, or `Space`
- **Strike Carillon Bell**: `E`, `F`, `Enter`, or **Left-Click** on a nearby bell
- **Pause / Resume**: `Esc` or `P`
- **Restart Level**: `R`
- **Mute / Unmute**: `M`
- **Fullscreen**: Click the Fullscreen button (`⛶`) in the Main Menu, HUD, or Settings, or press `F11`

## How to Run Locally

Because the game uses ES Modules (`<script type="module">`), serve the directory over a local HTTP server:

```bash
npx serve .
```

Or with Python:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` (or the port shown by your server) in a modern desktop browser.

## Automated Tests

Requires Node.js (v18+ recommended; verified on v24.14.0):

```bash
npm test
```

## Project Structure

```text
Fresco Carillon/
├── index.html
├── style.css
├── package.json
├── README.md
├── src/
│   ├── acousticGates.js
│   ├── audio.js
│   ├── camera.js
│   ├── carillon.js
│   ├── collapsingTiles.js
│   ├── collision.js
│   ├── game.js
│   ├── hazards.js
│   ├── hud.js
│   ├── input.js
│   ├── levels.js
│   ├── main.js
│   ├── musicalNotes.js
│   ├── particles.js
│   ├── physics.js
│   ├── plaster.js
│   ├── platforms.js
│   ├── player.js
│   └── progression.js
└── tests/
    └── verify_game.js
```
#Project Progress
Fresco-Carillon game development is in progress
Added project description
Updated project features
Added installation steps
Updated project structure
Improved HTML structure
Added navigation bar
Added homepage section
Styled navigation bar
Updated font styles
Added background styling
Added button styling
Improved page layout
Added responsive design
Updated image section
Added footer section
Fixed CSS issues
Improved homepage design
Updated README documentation
Fixed HTML issues
Final project improvements