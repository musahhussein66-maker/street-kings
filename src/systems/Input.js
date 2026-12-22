import { W, H } from '../config.js';

const BASE_DEFAULT = { x: 125, y: 415 };
const STICK_R = 62;

// Virtual joystick + 3 action buttons with true multitouch (each finger tracked by pointer id).
export class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.enabled = true;
    this.visible = false;
    this.stick = { id: null, x: 0, y: 0, mag: 0 };
    this.base = { ...BASE_DEFAULT };
    this.buttons = {
      shoot: { x: 850, y: 425, r: 46, color: 0xff4d2e, label: 'SHOOT', id: null, queued: false },
      tackle: { x: 742, y: 462, r: 36, color: 0x2f7bff, label: 'TACKLE', id: null, queued: false },
      sprint: { x: 782, y: 352, r: 36, color: 0x20c45a, label: 'SPRINT', id: null, queued: false },
    };

    scene.input.addPointer(3);
    this.g = scene.add.graphics().setDepth(900).setVisible(false);
    this.labels = {};
    for (const [k, b] of Object.entries(this.buttons)) {
      this.labels[k] = scene.add.text(b.x, b.y, b.label, {
        fontFamily: 'Impact, "Arial Black", sans-serif', fontSize: b.r > 40 ? '19px' : '14px', color: '#fff', stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(901).setVisible(false);
    }

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
    scene.game.events.on('blur', this.reset, this);
    scene.events.once('shutdown', () => scene.game.events.off('blur', this.reset, this));

    // Show on touch devices right away; otherwise reveal on first touch.
    if (scene.sys.game.device.input.touch) this.setVisible(true);
  }

  setVisible(v) {
    this.visible = v;
    this.g.setVisible(v);
    Object.values(this.labels).forEach((l) => l.setVisible(v));
    this.draw();
  }

  get state() { return this.stick; }

  consume(name) { const b = this.buttons[name]; const q = b.queued; b.queued = false; return q; }
  held(name) { return this.buttons[name].id !== null; }

  reset() {
    this.stick.id = null; this.stick.x = this.stick.y = this.stick.mag = 0;
    this.base = { ...BASE_DEFAULT };
    for (const b of Object.values(this.buttons)) { b.id = null; b.queued = false; }
    this.draw();
  }

  onDown(p) {
    if (p.wasTouch && !this.visible) this.setVisible(true);
    if (!this.visible || !this.enabled || !p.wasTouch && !this.visible) return;
    for (const [k, b] of Object.entries(this.buttons)) {
      if (b.id === null && Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 16) {
        b.id = p.id;
        if (k !== 'sprint') b.queued = true;
        this.draw();
        return;
      }
    }
    if (this.stick.id === null && p.x < 420 && p.y > 170) {
      this.stick.id = p.id;
      this.base = { x: Math.max(80, Math.min(360, p.x)), y: Math.max(230, Math.min(H - 70, p.y)) };
      this.updateStick(p);
    }
  }

  onMove(p) { if (p.id === this.stick.id) this.updateStick(p); }

  onUp(p) {
    if (p.id === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = this.stick.mag = 0; this.base = { ...BASE_DEFAULT }; }
    for (const b of Object.values(this.buttons)) if (b.id === p.id) b.id = null;
    this.draw();
  }

  updateStick(p) {
    let dx = (p.x - this.base.x) / STICK_R, dy = (p.y - this.base.y) / STICK_R;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    const mag = Math.min(1, m);
    if (mag < 0.12) { this.stick.x = this.stick.y = this.stick.mag = 0; }
    else { this.stick.x = dx; this.stick.y = dy; this.stick.mag = mag; }
    this.draw();
  }

  draw() {
    const g = this.g; g.clear();
    if (!this.visible) return;
    const active = this.stick.id !== null;
    g.fillStyle(0xffffff, active ? 0.18 : 0.12).fillCircle(this.base.x, this.base.y, STICK_R);
    g.lineStyle(4, 0xffffff, 0.45).strokeCircle(this.base.x, this.base.y, STICK_R);
    g.fillStyle(0xffffff, active ? 0.65 : 0.4).fillCircle(this.base.x + this.stick.x * STICK_R * 0.8, this.base.y + this.stick.y * STICK_R * 0.8, 28);
    for (const b of Object.values(this.buttons)) {
      const down = b.id !== null;
      g.fillStyle(0x000000, 0.35).fillCircle(b.x, b.y + 3, b.r);
      g.fillStyle(b.color, down ? 0.95 : 0.6).fillCircle(b.x, b.y, b.r * (down ? 0.94 : 1));
      g.lineStyle(4, 0xffffff, down ? 0.95 : 0.55).strokeCircle(b.x, b.y, b.r * (down ? 0.94 : 1));
    }
  }
}

// Unified human input: keyboard + touch -> intent
export class InputController {
  constructor(scene) {
    const kb = scene.input.keyboard;
    this.JustDown = Phaser.Input.Keyboard.JustDown;
    this.k = kb.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT',
      w: 'W', a: 'A', s: 'S', d: 'D', space: 'SPACE', tackle: 'E', shift: 'SHIFT',
    });
    this.touch = new TouchControls(scene);
  }

  getIntent() {
    const k = this.k;
    let mx = 0, my = 0;
    if (k.left.isDown || k.a.isDown) mx -= 1;
    if (k.right.isDown || k.d.isDown) mx += 1;
    if (k.up.isDown || k.w.isDown) my -= 1;
    if (k.down.isDown || k.s.isDown) my += 1;
    const t = this.touch.state;
    if (t.mag > 0) { mx = t.x * t.mag; my = t.y * t.mag; }
    const space = this.JustDown(k.space), tk = this.JustDown(k.tackle);
    return {
      mx, my,
      shoot: space || this.touch.consume('shoot'),
      tackle: tk || this.touch.consume('tackle'),
      sprint: k.shift.isDown || this.touch.held('sprint'),
    };
  }

  flush() { this.touch.reset(); }
}
