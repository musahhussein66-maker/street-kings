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

// ---- Keep the canvas fitted to the *visible* viewport (toolbar show/hide, rotation, safe areas).
function fitViewport() {
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight, w = vv ? vv.width : window.innerWidth;
  document.documentElement.style.setProperty('--vh', h * 0.01 + 'px');
  document.documentElement.style.setProperty('--vw', w * 0.01 + 'px');
  const g = document.getElementById('game');
  // Fallback for browsers without dvh: pin the container to the visual viewport height.
  if (!(window.CSS && CSS.supports && CSS.supports('height', '100dvh'))) {
    document.body.style.height = h + 'px'; g.style.bottom = 'auto'; g.style.height = h + 'px';
  }
  if (window.game && window.game.scale) window.game.scale.refresh();
}
let fitTimer;
const scheduleFit = () => { fitViewport(); clearTimeout(fitTimer); fitTimer = setTimeout(fitViewport, 120); setTimeout(fitViewport, 450); };
window.addEventListener('resize', scheduleFit);
window.addEventListener('orientationchange', scheduleFit);
window.addEventListener('pageshow', scheduleFit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleFit);
document.addEventListener('fullscreenchange', scheduleFit);
document.addEventListener('webkitfullscreenchange', scheduleFit);
scheduleFit();
