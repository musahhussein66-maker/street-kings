import { W, H, DIFFICULTY } from '../config.js';
import { Save } from '../systems/Storage.js';
import { Sfx } from '../systems/Audio.js';
import { ITEMS, findItem } from '../data/items.js';
import { buildLook, ensureCharTexture, CHAR_SCALE } from '../systems/Textures.js';
import { txt, button, modal } from '../ui.js';

export function equippedLook(scene) {
  const e = Save.data.equipped;
  const look = buildLook(findItem('jersey', e.jersey), findItem('boots', e.boots), findItem('hair', e.hair), '#8d5524', '#17110a');
  return { look, key: ensureCharTexture(scene, look) };
}

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.cameras.main.setBackgroundColor('#14102b');
    this.buildBackground();
    this.buildLogo();
    this.buildRunner();
    this.buildButtons();
    this.cameras.main.fadeIn(300);
  }

  buildBackground() {
    // gradient
    const g = this.add.graphics();
    g.fillGradientStyle(0x2a0a4a, 0x2a0a4a, 0xff6b1a, 0xff6b1a, 1).fillRect(0, 0, W, H);
    // rotating sunburst
    const rays = this.add.graphics({ x: 330, y: 300 });
    rays.fillStyle(0xffd60a, 0.1);
    for (let i = 0; i < 18; i++) {
      const a0 = (i / 18) * Math.PI * 2, a1 = a0 + Math.PI / 18;
      rays.beginPath(); rays.moveTo(0, 0); rays.lineTo(Math.cos(a0) * 900, Math.sin(a0) * 900); rays.lineTo(Math.cos(a1) * 900, Math.sin(a1) * 900); rays.closePath(); rays.fillPath();
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 60000, repeat: -1 });
    this.stripes = this.add.tileSprite(W / 2, H / 2, W, H, 'stripes').setAlpha(0.06).setScale(1 / 2).setTileScale(2);
    // skyline silhouette
    const sk = this.add.graphics().fillStyle(0x120a24, 0.9);
    let x = 0;
    while (x < W) { const w = 50 + Math.random() * 50, h = 40 + Math.random() * 70; sk.fillRect(x, H - 40 - h, w, h + 40); x += w + 4; }
    sk.fillStyle(0x0a0614, 1).fillRect(0, H - 34, W, 34);
    // palms at the sides
    [[40, H - 30, 0.9], [925, H - 30, 0.8]].forEach(([px, py, s], i) => {
      const p = this.add.image(px, py, 'palm').setOrigin(0.5, 1).setScale(s / 2 * 1.6).setTint(0x23103d);
      this.tweens.add({ targets: p, angle: { from: -2, to: 2 }, yoyo: true, duration: 2200 + i * 400, repeat: -1, ease: 'Sine.inOut' });
    });
    // bouncing footballs
    this.balls = [];
    for (let i = 0; i < 5; i++) {
      const b = this.add.image(Phaser.Math.Between(40, W - 40), Phaser.Math.Between(40, 300), 'ball').setScale(0.35 + Math.random() * 0.4).setAlpha(0.35);
      b.vx = (Math.random() - 0.5) * 90; b.vy = Math.random() * 60; b.rs = (Math.random() - 0.5) * 4;
      this.balls.push(b);
    }
  }

  buildLogo() {
    const cx = 300;
    const crown = this.add.image(cx, 62, 'crown').setScale(0.5);
    this.tweens.add({ targets: crown, y: 54, angle: { from: -4, to: 4 }, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.inOut' });
    const a = txt(this, cx, 132, 'STREET', 104, '#ffffff', { stroke: '#e4001b', st: 14 }).setAngle(-4);
    const b = txt(this, cx + 6, 230, 'KINGS', 124, '#ffd60a', { stroke: '#1b1b1b', st: 14 }).setAngle(-4);
    a.setShadow(5, 6, '#000', 0, true, true); b.setShadow(6, 7, '#000', 0, true, true);
    this.tweens.add({ targets: [a, b], scale: { from: 1, to: 1.04 }, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    txt(this, cx, 318, 'TAMALE STREET FOOTBALL', 22, '#ffffff', { stroke: '#0b5d2a', st: 6 });
    // Ghana-style tri-colour bar
    const bar = this.add.graphics();
    [0xce1126, 0xfcd116, 0x1b9e4b].forEach((c, i) => bar.fillStyle(c, 1).fillRect(cx - 120 + i * 80, 336, 80, 8));
  }

  buildRunner() {
    const { key } = equippedLook(this);
    this.runner = this.add.sprite(210, 452, key, 1).setScale(CHAR_SCALE * 1.7).setOrigin(0.5, 0.89);
    this.rball = this.add.image(280, 460, 'ball').setScale(0.5);
    this.rt = 0;
    this.add.image(210, 456, 'shadow').setScale(1.1, 1).setAlpha(0.4).setDepth(-1);
  }

  buildButtons() {
    const x = 735;
    button(this, x, 120, 330, 78, 'PLAY MATCH', { fill: 0xffc300, size: 40, cb: () => this.startMatch() });
    button(this, x, 205, 330, 56, 'SHOP', { fill: 0x2ec4b6, size: 28, cb: () => this.scene.start('Shop') });
    button(this, x, 272, 330, 56, 'HOW TO PLAY', { fill: 0xff7b9c, size: 28, cb: () => this.howTo() });
    button(this, x, 339, 330, 56, 'PLAYER STATS', { fill: 0x8ecae6, size: 28, cb: () => this.stats() });

    txt(this, x, 392, 'DIFFICULTY', 20, '#ffffff', { st: 4 });
    this.chips = [];
    ['easy', 'medium', 'hard'].forEach((k, i) => {
      const chip = button(this, x - 112 + i * 112, 432, 104, 46, DIFFICULTY[k].label, { size: 20, cb: () => this.setDifficulty(k) });
      chip.key = k; this.chips.push(chip);
    });
    this.refreshChips();

    // top row: sound + fullscreen, coins
    this.soundBtn = button(this, 52, 44, 76, 50, '', { fill: 0xffffff, size: 20, cb: () => this.toggleSound() });
    this.refreshSound();
    button(this, 140, 44, 76, 50, 'FULL', { fill: 0xffffff, size: 18, cb: () => this.fullscreen() });
    this.add.image(790, 44, 'coin').setScale(0.75);
    this.coinTxt = txt(this, 812, 44, String(Save.data.coins), 30, '#ffd60a', { ox: 0, st: 5 });
    txt(this, 480, H - 12, 'WASD / Arrows move  •  SPACE shoot  •  E tackle  •  SHIFT sprint', 13, '#ffffffaa', { st: 0, stroke: '', font: 'Arial, sans-serif' });
  }

  fullscreen() {
    if (this.scale.isFullscreen) { this.scale.stopFullscreen(); return; }
    if (this.sys.game.device.fullscreen.available) { this.scale.startFullscreen(); return; }
    // iPhone Safari/Chrome don't allow fullscreen for web pages; a home-screen app is fullscreen.
    modal(this, 'FULL SCREEN', 'Your browser does not allow fullscreen for web pages.\n\nOn iPhone: tap the Share button, choose "Add to Home Screen", then open Street Kings from your home screen for a true fullscreen game.\n\nTip: rotating the phone and scrolling the page hides the toolbar in some browsers.', { h: 380, size: 20 });
  }

  refreshChips() {
    const sel = Save.data.settings.difficulty;
    this.chips.forEach((c) => { c.setFill(c.key === sel ? 0xffc300 : 0x8a86a8); c.label.setColor(c.key === sel ? '#1a1a1a' : '#2a2744'); });
  }

  setDifficulty(k) { Save.setSetting('difficulty', k); this.refreshChips(); }

  refreshSound() { this.soundBtn.setLabel(Save.data.settings.sound ? 'SFX ON' : 'MUTED'); this.soundBtn.label.setFontSize(Save.data.settings.sound ? 17 : 18); }

  toggleSound() {
    const on = !Save.data.settings.sound;
    Save.setSetting('sound', on); Sfx.setMuted(!on); this.refreshSound();
    if (on) Sfx.click();
  }

  startMatch() {
    this.cameras.main.fadeOut(200);
    this.time.delayedCall(220, () => this.scene.start('Match', { difficulty: Save.data.settings.difficulty }));
  }

  howTo() {
    modal(this, 'HOW TO PLAY',
      'Score 3 goals before the 2:00 timer ends - or lead when time runs out.\n\n' +
      'KEYBOARD: WASD / Arrows = move  •  SPACE = shoot  •  E = tackle  •  SHIFT = sprint  •  ESC = pause\n\n' +
      'TOUCH: left joystick to move; SHOOT, TACKLE and SPRINT buttons on the right (use both thumbs together).\n\n' +
      'Stay close to the ball to dribble it. Sprint drains stamina and recovers slowly. Tackle when you are near the ball carrier. Win coins and spend them on cosmetics in the shop!',
      { h: 440, w: 700, size: 18 });
  }

  stats() {
    const s = Save.data.stats, m = s.matches || 0;
    const rate = m ? Math.round((s.wins / m) * 100) : 0;
    modal(this, 'PLAYER STATS',
      `Matches played: ${m}\nWins: ${s.wins}     Draws: ${s.draws}     Losses: ${s.losses}\nWin rate: ${rate}%\n\n` +
      `Goals scored: ${s.goalsFor}     Goals conceded: ${s.goalsAgainst}\nCurrent streak: ${s.streak}     Best streak: ${s.bestStreak}\n\nCoins: ${Save.data.coins}`,
      { h: 380, size: 22 });
  }

  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.stripes.tilePositionX += 18 * dt; this.stripes.tilePositionY += 18 * dt;
    for (const b of this.balls) {
      b.vy += 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rotation += b.rs * dt;
      if (b.y > H - 60) { b.y = H - 60; b.vy *= -0.85; if (Math.abs(b.vy) < 60) b.vy = -320; }
      if (b.x < 20 || b.x > W - 20) b.vx *= -1;
    }
    this.rt += dt;
    this.runner.setFrame(1 + (Math.floor(this.rt * 9) % 4));
    this.runner.y = 452 - Math.abs(Math.sin(this.rt * 9 * Math.PI)) * 3;
    this.rball.x = 262 + Math.sin(this.rt * 4.5) * 14;
    this.rball.y = 462 - Math.abs(Math.sin(this.rt * 9)) * 10;
    this.rball.rotation += dt * 8;
  }
}
