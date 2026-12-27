# Pixel Dash

A dependency-free, 32-bit style side-scrolling platformer starring an upright black cat with glowing eyes. All art (shaded sprites, tiles, 3-layer parallax backgrounds) and chiptune sound are generated in code, with no image files. It runs as a static site and plays on iPhone Safari with multi-touch on-screen controls.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | Left / Right buttons | Arrow keys or A / D |
| Jump (hold for higher) | JUMP | Space, Up, or W |
| Run | RUN | Shift |
| Throw yarn (needs a yarn power-up) | YARN | C or F |
| Pause | II button | P or Esc |

Stomp walkers and bats, avoid spiky enemies (they can't be stomped), collect coins, and reach the cardboard box at the end of each level. The cat hops in and the box closes to clear the level. There are 3 levels and 3 lives.

## Power-ups

| Item | Effect |
| --- | --- |
| Fish | The cat grows big. A hit while big shrinks it instead of ending the run. |
| Cat bell | A 10 second shield bubble. Enemies cannot hurt you, and a HUD bar shows the time left (it blinks near the end). Picking up another bell refreshes the timer. |
| Ball of yarn | Unlocks the YARN button (C or F on keyboard). Thrown yarn bounces along the ground, turns at walls and defeats enemies it hits. |

Power-ups carry across levels and reset when you lose a life.

## Art

Sprites are drawn in code at twice the logical resolution (a 512x288 canvas over the 256x144 game grid), so hitboxes and physics are unchanged. Shading, rim light, and gradients give a 32-bit look to the cat, items, enemies, tiles, and the three scrolling background layers per level theme.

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

Tests (Node 18+, no dependencies; physics, levels, and power-up logic):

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
js/powerups.js  fish, bell shield, and yarn logic (also used by tests)
js/sprites.js   32-bit style art generated in code
js/audio.js     Web Audio chiptune SFX and music
js/input.js     Pointer Events multi-touch and keyboard input
js/game.js      game loop, camera, enemies, HUD, state machine
tests/          node:test unit tests
```
