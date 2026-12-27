# Pixel Dash

A dependency-free, 16-bit style side-scrolling platformer. All pixel art and chiptune sound are generated in code. It runs as a static site and plays on iPhone Safari with multi-touch on-screen controls.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | Left / Right buttons | Arrow keys or A / D |
| Jump (hold for higher) | JUMP | Space, Up, or W |
| Run | RUN | Shift |
| Pause | II button | P or Esc |

Stomp walkers and bats, avoid spiky enemies (they can't be stomped), collect coins, and reach the cardboard box. There are 3 levels and 3 lives.

## Play on iPhone

1. Open the hosted URL in Safari.
2. Rotate the phone to landscape (a hint appears in portrait).
3. Tap **TAP TO PLAY**. Sound starts after this tap, as iOS requires.
4. Optional: Share > **Add to Home Screen** for a full-screen app-like view.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Tests (Node 18+, no dependencies):

```sh
node --test tests/*.test.js
```

## Host on GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to `main`, folder `/ (root)`, and save.
4. After a minute the game is live at `https://<user>.github.io/<repo>/`.

## Project structure

```
index.html      page, canvas, touch overlay, start and rotate screens
style.css       safe-area layout, touch and pixelated rendering rules
js/physics.js   pure run/jump physics and tile collision (also used by tests)
js/levels.js    tile-map levels and parser
js/sprites.js   pixel art generated in code
js/audio.js     Web Audio chiptune SFX and music
js/input.js     Pointer Events multi-touch and keyboard input
js/game.js      game loop, camera, enemies, HUD, state machine
tests/          node:test unit tests
```
