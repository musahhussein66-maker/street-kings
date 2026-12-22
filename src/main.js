import { W, H } from './config.js';
import { Sfx } from './systems/Audio.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { MatchScene } from './scenes/MatchScene.js';

// Browsers require a user gesture before audio can start.
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => Sfx.init(), { passive: true }));

window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#0d0d14',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, powerPreference: 'low-power', roundPixels: false },
  fps: { target: 60 },
  input: { activePointers: 4 },
  scene: [BootScene, MenuScene, ShopScene, MatchScene],
});
