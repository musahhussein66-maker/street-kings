# Street Kings ⚽👑

A fast, colourful, top-down 1v1 arcade street-football game inspired by neighbourhood pitches in Ghana.
Built with **HTML + CSS + JavaScript + Phaser 3**. No build step, no paid APIs, no external assets:
every sprite, texture and sound is generated procedurally at runtime.

## Run it locally

Phaser is vendored in `vendor/phaser.min.js`, so you only need any static web server
(ES modules don't work from `file://`).

```bash
# Option A - bundled zero-dependency Node server
npm start                      # -> http://localhost:8080

# Option B - anything else
python3 -m http.server 8080    # -> http://localhost:8080
npx serve .
```

(`npm install` is optional; it only re-fetches Phaser into `node_modules`. To refresh the vendored copy:
`cp node_modules/phaser/dist/phaser.min.js vendor/`.)

Open the URL on a computer or phone (same Wi-Fi: `http://<your-computer-ip>:8080`). Use landscape on phones.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD / Arrow keys | Virtual joystick (bottom-left) |
| Shoot (towards opponent goal; hold a direction to aim high/low) | Space | SHOOT |
| Tackle (lunge to win the ball) | E | TACKLE |
| Sprint (uses stamina) | Shift | SPRINT |
| Pause | Esc | Pause button (top-right) |

Joystick and buttons are tracked per-finger, so you can move and act at the same time.

## Rules

- 2-minute match; first to **3 goals** wins, otherwise the higher score wins (equal = draw).
- Positions and ball reset after each goal, followed by a 3-2-1 countdown.
- Coins are awarded after every match (result + goals + clean-sheet bonus, multiplied by difficulty).
- Spend coins in the **Shop** on jerseys, boots, hairstyles and goal celebrations. Cosmetics are purely visual.
- Progress (coins, unlocks, stats, settings) is stored in `localStorage` under `streetkings.save.v1`.

## AI difficulty

| Level | Behaviour |
|---|---|
| Easy | Slow, hesitates and stumbles, inaccurate weak shots, rarely tackles |
| Medium | Chases the ball, dribbles round you, shoots from range, tackles |
| Hard | Predicts the ball's path, stays goal-side when defending, presses and tackles, full speed |

The AI outputs the same `intent` object as a human (`mx, my, shoot, tackle, sprint`) and runs through the same
`Player` physics, stamina and cooldowns - it cannot teleport or cheat.

## Project structure

```
index.html, style.css      page shell + portrait "rotate your phone" notice
server.js                  tiny static server for `npm start`
vendor/phaser.min.js       Phaser 3.90
src/
  main.js                  Phaser game config
  config.js                pitch size, physics, rules, difficulty tables
  util.js                  helpers
  ui.js                    buttons, modals, text helpers
  data/items.js            shop catalogue
  systems/
    Textures.js            procedural art: pitch, buildings, palms, ball, characters
    Audio.js               WebAudio sound effects + mute
    Storage.js             localStorage save/load, coins, stats
    Input.js               keyboard + multitouch joystick/buttons -> intent
  entities/
    Player.js              movement, stamina, shoot, tackle, animation
    Ball.js                friction, bouncing, posts, dribble ownership
    AI.js                  AI brain producing intents
    celebrations.js        goal celebration poses
  scenes/                  Boot, Menu, Shop, Match (HUD, flow, overlays)
  net/NetworkAdapter.js    multiplayer seam (see below)
```

## Adding Firebase multiplayer later

The simulation is driven purely by per-player intents. For online play: write an adapter in `src/net/`
(see the sketch in `NetworkAdapter.js`) that sends the local intent and receives the remote one through
Firebase Realtime Database/Firestore, make one client the authority for ball/score, and use the remote
intent in `MatchScene.step()` instead of `AIController.decide()`. Multiplayer is intentionally **not** implemented yet.

## Performance notes

Static scenery is a single pre-rendered texture; only 2 players, 1 ball and small particle bursts are
updated per frame. Physics is simple analytic circle/line maths (no heavy engine) and delta time is clamped.

## Mobile layout notes

The canvas is fitted (aspect-ratio preserved, never cropped) to the *visible* viewport: `100dvh`, iPhone safe-area
insets (`env(safe-area-inset-*)`), and JS refits on `resize`, `orientationchange` and `visualViewport` changes (browser toolbar
collapsing/expanding). iPhone browsers don't support the Fullscreen API for web pages, so the menu's FULL button explains
"Add to Home Screen", which launches the game fullscreen.
