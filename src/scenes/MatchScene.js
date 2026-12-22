import { W, H, PITCH, GOAL, PHYS, RULES, DIFFICULTY } from '../config.js';
import { Save } from '../systems/Storage.js';
import { Sfx } from '../systems/Audio.js';
import { findItem, OPPONENT_JERSEYS } from '../data/items.js';
import { buildLook, ensureCharTexture } from '../systems/Textures.js';
import { Ball } from '../entities/Ball.js';
import { Player } from '../entities/Player.js';
import { AIController } from '../entities/AI.js';
import { InputController } from '../systems/Input.js';
import { txt, button } from '../ui.js';
import { hexNum } from '../util.js';
import { LocalMatchAdapter } from '../net/NetworkAdapter.js';

const P1_X = PITCH.L + 210, P2_X = PITCH.R - 210;

export class MatchScene extends Phaser.Scene {
  constructor() { super('Match'); }

  init(data) { this.diffKey = (data && data.difficulty) || Save.data.settings.difficulty; }

  create() {
    this.cameras.main.setBackgroundColor('#000');
    this.cameras.main.fadeIn(250);
    this.add.image(0, 0, 'bg').setOrigin(0).setScale(0.5).setDepth(-10);
    this.palms();

    const eq = Save.data.equipped;
    const myJersey = findItem('jersey', eq.jersey);
    const myLook = buildLook(myJersey, findItem('boots', eq.boots), findItem('hair', eq.hair), '#8d5524', '#17110a');
    const rival = OPPONENT_JERSEYS.find((j) => j.main !== myJersey.main && j.trim !== myJersey.main) || OPPONENT_JERSEYS[1];
    const aiLook = buildLook(rival, { color: '#ffffff' }, { id: 'fade' }, '#5c3a1e', '#0d0a06');
    this.myJersey = myJersey; this.rivalJersey = rival;

    const diff = DIFFICULTY[this.diffKey];
    this.ball = new Ball(this);
    this.ball.onHit = (kind, s) => { if (kind === 'post') { Sfx.post(); this.fxHit(this.ball.x, this.ball.y); } else if (s > 120) Sfx.bounce(); };
    this.human = new Player(this, { human: true, attackDir: 1, startX: P1_X, texKey: ensureCharTexture(this, myLook) });
    this.ai = new Player(this, { human: false, attackDir: -1, startX: P2_X, texKey: ensureCharTexture(this, aiLook), speedMult: diff.speed, power: diff.power });
    this.aiCtl = new AIController(this.diffKey);
    this.net = new LocalMatchAdapter(this); // multiplayer seam: swap for a Firebase adapter later
    this.inputCtl = new InputController(this);

    this.marker = this.add.image(0, 0, 'marker').setScale(0.5).setDepth(5000);
    this.ring = this.add.ellipse(0, 0, 36, 14).setStrokeStyle(3, 0xffd60a, 0.9).setDepth(2);

    this.makeFx();
    this.buildHUD();
    this.buildOverlays();

    this.score = { you: 0, cpu: 0 };
    this.timeLeft = RULES.DURATION;
    this.mode = 'countdown';
    this.paused = false;
    this.resetPositions();
    this.startCountdown();
    this.refreshHUD(true);

    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.onHidden = () => { if (this.mode === 'playing' || this.mode === 'countdown') this.pause(); };
    this.game.events.on('hidden', this.onHidden);
    this.events.once('shutdown', () => this.game.events.off('hidden', this.onHidden));
  }

  palms() {
    [[44, 215, 1.0], [918, 215, 1.0], [30, 505, 0.85], [932, 505, 0.85]].forEach(([x, y, s], i) => {
      const p = this.add.image(x, y, 'palm').setOrigin(0.5, 1).setScale(s * 0.5 * 1.0).setDepth(y);
      this.tweens.add({ targets: p, angle: { from: -1.8, to: 1.8 }, yoyo: true, repeat: -1, duration: 2000 + i * 350, ease: 'Sine.inOut' });
    });
  }

  // ------------------------------------------------------------------ effects
  makeFx() {
    this.dust = this.add.particles(0, 0, 'dot', { emitting: false, lifespan: 380, speed: { min: 8, max: 35 }, scale: { start: 0.55, end: 0 }, alpha: { start: 0.45, end: 0 }, tint: 0xe6d3a8 }).setDepth(3);
    this.sparks = this.add.particles(0, 0, 'dot', { emitting: false, lifespan: 380, speed: { min: 80, max: 240 }, scale: { start: 0.7, end: 0 }, tint: [0xffd60a, 0xffffff, 0xff7b00] }).setDepth(4000);
    this.confetti = this.add.particles(0, 0, 'dot', {
      emitting: false, lifespan: 1700, speed: { min: 120, max: 420 }, angle: { min: 200, max: 340 }, gravityY: 520, rotate: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0.4 }, tint: [0xce1126, 0xfcd116, 0x1b9e4b, 0xffffff, 0x2f7bff, 0xff4da6],
    }).setDepth(4001);
  }
  fxDust(x, y) { this.dust.explode(1, x, y + 2); }
  fxKick(x, y) { this.sparks.explode(5, x, y); }
  fxHit(x, y) { this.sparks.explode(12, x, y); this.cameras.main.shake(90, 0.003); }

  // --------------------------------------------------------------------- HUD
  buildHUD() {
    const d = 1000;
    const g = this.add.graphics().setDepth(d);
    g.fillStyle(0x000000, 0.45).fillRoundedRect(480 - 168, 8, 336, 58, 16);
    g.fillStyle(0x15152b, 0.95).fillRoundedRect(480 - 168, 4, 336, 58, 16);
    g.lineStyle(3, 0xffc300, 1).strokeRoundedRect(480 - 168, 4, 336, 58, 16);
    g.fillStyle(hexNum(this.myJersey.main), 1).fillRoundedRect(480 - 160, 12, 12, 42, 5);
    g.fillStyle(hexNum(this.rivalJersey.main), 1).fillRoundedRect(480 + 148, 12, 12, 42, 5);
    txt(this, 480 - 118, 18, 'YOU', 17, '#fff', { st: 3 }).setDepth(d + 1);
    txt(this, 480 + 118, 18, 'CPU', 17, '#fff', { st: 3 }).setDepth(d + 1);
    this.sYou = txt(this, 480 - 118, 43, '0', 34, '#ffd60a', { st: 5 }).setDepth(d + 1);
    this.sCpu = txt(this, 480 + 118, 43, '0', 34, '#ffd60a', { st: 5 }).setDepth(d + 1);
    this.timeTxt = txt(this, 480, 34, '2:00', 34, '#ffffff', { st: 5 }).setDepth(d + 1);
    txt(this, 480, 57, 'FIRST TO 3', 10, '#ffc300', { st: 0, stroke: '' }).setDepth(d + 1);

    // stamina
    this.add.graphics().setDepth(d).fillStyle(0x000000, 0.45).fillRoundedRect(10, 8, 168, 38, 10);
    txt(this, 20, 17, 'SPRINT', 13, '#ffffff', { ox: 0, st: 3 }).setDepth(d + 1);
    this.stamBg = this.add.rectangle(20, 31, 148, 10, 0x222233).setOrigin(0, 0.5).setDepth(d + 1).setStrokeStyle(2, 0xffffff, 0.8);
    this.stamBar = this.add.rectangle(21, 31, 146, 8, 0x20c45a).setOrigin(0, 0.5).setDepth(d + 2);

    // pause button
    const pb = this.add.container(922, 34).setDepth(d + 1).setSize(52, 52).setInteractive({ useHandCursor: true });
    pb.add([this.add.circle(0, 2, 24, 0x000000, 0.4), this.add.circle(0, 0, 24, 0x15152b, 0.95).setStrokeStyle(3, 0xffc300),
      this.add.rectangle(-6, 0, 6, 20, 0xffffff), this.add.rectangle(6, 0, 6, 20, 0xffffff)]);
    pb.on('pointerup', () => { Sfx.click(); this.togglePause(); });

    // big centre texts
    this.bigTxt = txt(this, 480, 270, '', 130, '#ffd60a', { st: 14 }).setDepth(d + 5).setAlpha(0);
    this.subTxt = txt(this, 480, 360, '', 30, '#ffffff', { st: 6 }).setDepth(d + 5).setAlpha(0);
    this.flash = this.add.rectangle(480, 270, W, H, 0xffffff, 0).setDepth(d + 3);
  }

  refreshHUD(force) {
    const t = Math.max(0, Math.ceil(this.timeLeft));
    const str = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    if (force || str !== this._ts) { this._ts = str; this.timeTxt.setText(str); this.timeTxt.setColor(t <= 10 ? '#ff5a5a' : '#ffffff'); }
    if (force || this._sy !== this.score.you) { this._sy = this.score.you; this.sYou.setText(this.score.you); }
    if (force || this._sc !== this.score.cpu) { this._sc = this.score.cpu; this.sCpu.setText(this.score.cpu); }
    const s = this.human.stamina / 100;
    this.stamBar.width = Math.max(0.01, 146 * s);
    this.stamBar.setFillStyle(this.human.staminaLock ? 0xff4d4d : s < 0.3 ? 0xffb300 : 0x20c45a);
  }

  popText(str, color, size = 130, hold = 500) {
    const t = this.bigTxt;
    this.tweens.killTweensOf(t);
    t.setText(str).setColor(color).setFontSize(size).setAlpha(1).setScale(0.2);
    this.tweens.add({ targets: t, scale: 1, duration: 280, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: hold, duration: 250 });
  }

  // ----------------------------------------------------------------- overlays
  buildOverlays() {
    const d = 6000;
    // pause
    const c = this.add.container(0, 0).setDepth(d).setVisible(false);
    c.add(this.add.rectangle(480, 270, W, H, 0x000000, 0.7).setInteractive());
    const pg = this.add.graphics();
    pg.fillStyle(0x15152b, 1).fillRoundedRect(300, 70, 360, 400, 22).lineStyle(5, 0xffc300, 1).strokeRoundedRect(300, 70, 360, 400, 22);
    c.add(pg);
    c.add(txt(this, 480, 112, 'PAUSED', 50, '#ffc300', { st: 7 }));
    c.add(button(this, 480, 185, 260, 58, 'RESUME', { fill: 0x20c45a, text: '#fff', cb: () => this.resume() }));
    c.add(button(this, 480, 255, 260, 58, 'RESTART', { fill: 0xffc300, cb: () => this.restart() }));
    this.pSound = button(this, 480, 325, 260, 58, '', { fill: 0x8ecae6, cb: () => this.toggleSound() });
    c.add(this.pSound);
    c.add(button(this, 480, 395, 260, 58, 'MAIN MENU', { fill: 0xff6b6b, text: '#fff', cb: () => this.toMenu() }));
    this.pauseUI = c;
    this.refreshSoundBtn();

    // end of match
    const e = this.add.container(0, 0).setDepth(d).setVisible(false);
    e.add(this.add.rectangle(480, 270, W, H, 0x000000, 0.72).setInteractive());
    this.endG = this.add.graphics(); e.add(this.endG);
    this.endTitle = txt(this, 480, 112, '', 78, '#ffd60a', { st: 11 }); e.add(this.endTitle);
    this.endScore = txt(this, 480, 190, '', 46, '#ffffff', { st: 7 }); e.add(this.endScore);
    this.endInfo = txt(this, 480, 262, '', 20, '#ffffff', { st: 0, stroke: '', font: 'Arial, sans-serif', ls: 5 }); e.add(this.endInfo);
    this.endCoinIcon = this.add.image(0, 0, 'coin').setScale(0.9); e.add(this.endCoinIcon);
    this.endCoins = txt(this, 480, 330, '', 36, '#ffd60a', { st: 6 }); e.add(this.endCoins);
    e.add(button(this, 280, 425, 210, 62, 'REMATCH', { fill: 0x20c45a, text: '#fff', size: 30, cb: () => this.restart() }));
    e.add(button(this, 480, 425, 150, 62, 'SHOP', { fill: 0x2ec4b6, size: 28, cb: () => this.scene.start('Shop') }));
    e.add(button(this, 680, 425, 210, 62, 'MAIN MENU', { fill: 0xffc300, size: 24, cb: () => this.toMenu() }));
    this.endUI = e;
  }

  refreshSoundBtn() { this.pSound.setLabel(Save.data.settings.sound ? 'SOUND: ON' : 'SOUND: OFF'); }

  toggleSound() {
    const on = !Save.data.settings.sound;
    Save.setSetting('sound', on); Sfx.setMuted(!on); this.refreshSoundBtn(); if (on) Sfx.click();
  }

  // ------------------------------------------------------------- flow control
  togglePause() {
    if (this.mode === 'ended') return;
    if (this.paused) this.resume(); else this.pause();
  }

  pause() {
    if (this.paused || this.mode === 'ended') return;
    this.paused = true; this.pauseUI.setVisible(true);
    this.inputCtl.flush(); this.inputCtl.touch.enabled = false;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false; this.pauseUI.setVisible(false);
    this.inputCtl.touch.enabled = true;
  }

  restart() { this.scene.restart({ difficulty: this.diffKey }); }
  toMenu() { this.scene.start('Menu'); }

  resetPositions() {
    this.human.reset(); this.ai.reset(); this.ball.reset();
    this.aiCtl.t = 0.4; this.aiCtl.idle = 0;
    this.human.sprite.setAlpha(1);
  }

  startCountdown() {
    this.mode = 'countdown';
    this.cd = RULES.COUNTDOWN + 0.99; this.cdLast = -1;
  }

  // ------------------------------------------------------------------- update
  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.marker.setPosition(this.human.x, this.human.y - 66 + Math.sin(this.time.now / 160) * 4);
    this.ring.setPosition(this.human.x, this.human.y + 3);
    this.refreshHUD();
    if (this.paused || this.mode === 'ended-wait') return;

    const intent = this.inputCtl.getIntent();
    const idle = { mx: 0, my: 0 };

    if (this.mode === 'countdown') {
      this.cd -= dt;
      const n = Math.ceil(this.cd - 0.99 + 0.0001);
      const shown = this.cd > 0.99 ? Math.ceil(this.cd - 0.99) : 0;
      if (shown !== this.cdLast) {
        this.cdLast = shown;
        if (shown > 0) { this.popText(String(shown), '#ffd60a', 150, 600); Sfx.beep(false); }
        else { this.popText('GO!', '#4cff8a', 130, 450); Sfx.beep(true); Sfx.whistle(); }
      }
      this.human.update(dt, idle, this.ball); this.ai.update(dt, idle, this.ball);
      this.ball.update(dt);
      if (this.cd <= 0) this.mode = 'playing';
      return;
    }

    if (this.mode === 'playing') {
      this.timeLeft -= dt;
      const aiIntent = this.aiCtl.decide(dt, this.ai, this.human, this.ball);
      this.step(dt, intent, aiIntent);
      this.checkGoal();
      if (this.mode === 'playing' && this.timeLeft <= 0) { this.timeLeft = 0; this.endMatch(true); }
    } else if (this.mode === 'goal') {
      this.human.update(dt, idle, this.ball); this.ai.update(dt, idle, this.ball);
      this.ball.update(dt);
      this.goalT -= dt;
      if (this.goalT <= 0) {
        if (this.score.you >= RULES.GOALS_TO_WIN || this.score.cpu >= RULES.GOALS_TO_WIN) this.endMatch(false);
        else { this.resetPositions(); this.startCountdown(); }
      }
    } else if (this.mode === 'ended') {
      this.human.update(dt, idle, this.ball); this.ai.update(dt, idle, this.ball);
      this.ball.update(dt);
    }
  }

  step(dt, hIntent, aIntent) {
    const h = this.human, a = this.ai, b = this.ball;
    h.update(dt, hIntent, b);
    a.update(dt, aIntent, b);
    h.checkTackle(b, a); a.checkTackle(b, h);
    this.separate(h, a);
    this.possession(h, a);
    this.possession(a, h);
    b.update(dt);
  }

  separate(p, q) {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), min = 26;
    if (d < min && d > 0.01) {
      const push = (min - d) / 2, nx = dx / d, ny = dy / d;
      p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push;
      // bumping a dribbler can jostle the ball loose
    }
  }

  possession(p, other) {
    const b = this.ball;
    if (b.owner || p.noPickup > 0 || p.stun > 0) return;
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
    if (d >= PHYS.PICK_RANGE) return;
    if (b.speed < 430) { b.owner = p; return; }
    // fast shot hits a defender: deflect
    const nx = dx / (d || 1), ny = dy / (d || 1), vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx = (b.vx - 1.5 * vn * nx) * 0.6; b.vy = (b.vy - 1.5 * vn * ny) * 0.6; p.noPickup = 0.2; Sfx.bounce(); this.fxKick(b.x, b.y); }
  }

  checkGoal() {
    const b = this.ball, { L, R, CY } = PITCH, GT = CY - GOAL.H / 2, GB = CY + GOAL.H / 2;
    if (b.y < GT || b.y > GB) return;
    if (b.x > R + b.r) this.onGoal('you');
    else if (b.x < L - b.r) this.onGoal('cpu');
  }

  onGoal(who) {
    this.mode = 'goal'; this.goalT = RULES.GOAL_PAUSE;
    this.score[who]++;
    this.ball.owner = null;
    this.ball.vx *= 0.35; this.ball.vy *= 0.35;
    const scorer = who === 'you' ? this.human : this.ai, loser = who === 'you' ? this.ai : this.human;
    scorer.celebrate(who === 'you' ? Save.data.equipped.celebration : 'jump');
    loser.vx = loser.vy = 0;
    Sfx.goal();
    this.cameras.main.shake(260, 0.007);
    this.flash.setAlpha(0.55); this.tweens.add({ targets: this.flash, alpha: 0, duration: 400 });
    this.confetti.explode(60, scorer.x, scorer.y - 20);
    this.popText('GOAL!', who === 'you' ? '#ffd60a' : '#ff6b6b', 140, 1500);
    this.subTxt.setText(who === 'you' ? 'WHAT A STRIKE!' : 'CPU SCORES!').setAlpha(1);
    this.tweens.add({ targets: this.subTxt, alpha: 0, delay: 1500, duration: 300 });
    this.refreshHUD(true);
  }

  endMatch(byTime) {
    this.mode = 'ended';
    const y = this.score.you, c = this.score.cpu;
    const result = y > c ? 'win' : y < c ? 'loss' : 'draw';
    const diff = DIFFICULTY[this.diffKey];
    const base = result === 'win' ? 50 : result === 'draw' ? 25 : 10;
    const goalBonus = y * 10, clean = c === 0 ? 15 : 0;
    const coins = Math.round((base + goalBonus + clean) * diff.coinMult);
    Save.recordMatch(result, y, c, coins);
    this.inputCtl.flush(); this.inputCtl.touch.enabled = false;
    if (byTime) Sfx.whistle();
    this.ball.owner = null;
    this.human.frozen = this.ai.frozen = true;
    if (result === 'win') this.human.celebrate(Save.data.equipped.celebration);

    this.time.delayedCall(byTime ? 900 : 200, () => {
      if (result === 'win') Sfx.win(); else if (result === 'loss') Sfx.lose(); else Sfx.whistle();
      const title = result === 'win' ? 'VICTORY!' : result === 'loss' ? 'DEFEAT' : 'DRAW';
      const col = result === 'win' ? '#ffd60a' : result === 'loss' ? '#ff6b6b' : '#8ecae6';
      this.endG.clear();
      this.endG.fillStyle(0x15152b, 1).fillRoundedRect(150, 40, 660, 420, 24).lineStyle(6, Phaser.Display.Color.HexStringToColor(col).color, 1).strokeRoundedRect(150, 40, 660, 420, 24);
      this.endTitle.setText(title).setColor(col);
      this.endScore.setText(`YOU ${y} - ${c} CPU`);
      this.endInfo.setText(`${byTime ? 'Full time' : 'First to ' + RULES.GOALS_TO_WIN + ' goals'}  •  ${diff.label}\n` +
        `Result ${base}  +  Goals ${goalBonus}${clean ? '  +  Clean sheet ' + clean : ''}  ×${diff.coinMult}`);
      this.endCoins.setText('+0');
      this.endCoinIcon.setPosition(400, 330);
      this.endUI.setVisible(true);
      this.endTitle.setScale(0.3); this.tweens.add({ targets: this.endTitle, scale: 1, duration: 400, ease: 'Back.out' });
      const o = { v: 0 };
      this.tweens.add({ targets: o, v: coins, duration: 900, delay: 300, onUpdate: () => this.endCoins.setText('+' + Math.round(o.v)), onComplete: () => Sfx.coin() });
    });
  }
}
