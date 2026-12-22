import { PITCH, GOAL, PHYS } from '../config.js';
import { clamp } from '../util.js';
import { Sfx } from '../systems/Audio.js';
import { CHAR_SCALE } from '../systems/Textures.js';
import { celebPose } from './celebrations.js';

// A footballer. Both the human and the AI drive it through the same `intent` object:
//   { mx, my, shoot, tackle, sprint, aim? }
export class Player {
  constructor(scene, o) {
    this.scene = scene;
    this.human = !!o.human;
    this.attackDir = o.attackDir;        // +1 attacks the right goal, -1 the left goal
    this.speedMult = o.speedMult || 1;
    this.power = o.power || 1;
    this.startX = o.startX;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.5).setScale(0.5).setDepth(1);
    this.sprite = scene.add.sprite(0, 0, o.texKey, 0).setScale(CHAR_SCALE);
    this.dirX = this.attackDir;
    this.dustT = 0;
    this.reset();
  }

  get attackX() { return this.attackDir > 0 ? PITCH.R : PITCH.L; }

  reset() {
    this.x = this.startX; this.y = PITCH.CY; this.vx = 0; this.vy = 0;
    this.fx = this.attackDir; this.fy = 0; this.dirX = this.attackDir;
    this.stamina = 100; this.staminaLock = false; this.regenDelay = 0; this.sprinting = false;
    this.kickCd = 0; this.tackleCd = 0; this.lunge = 0; this.lungeHit = false;
    this.stun = 0; this.noPickup = 0; this.recover = 0; this.kickAnim = 0; this.shootBuf = 0; this.aimMy = 0; this.aimOverride = null;
    this.celeb = null; this.celebT = 0; this.animT = 0; this.frozen = false;
    this.sprite.setRotation(0).setOrigin(0.5, 0.89).setFlipX(this.dirX < 0);
    this.sync(0);
  }

  celebrate(type) {
    this.celeb = type; this.celebT = 0;
    this.fx = this.attackDir; this.fy = 0; this.dirX = this.attackDir;
    if (type === 'slide') { this.vx = this.attackDir * 160; this.vy = 0; }
  }

  update(dt, intent, ball) {
    this.celebT += dt;
    if (this.celeb) {
      const k = Math.exp(-3 * dt); this.vx *= k; this.vy *= k;
      this.move(dt); this.sync(dt); return;
    }
    this.kickCd -= dt; this.tackleCd -= dt; this.stun -= dt; this.noPickup -= dt; this.recover -= dt; this.kickAnim -= dt; this.shootBuf -= dt;

    let mx = intent.mx || 0, my = intent.my || 0, mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    const disabled = this.frozen || this.stun > 0;
    if (disabled) { mx = my = 0; mag = 0; }
    if (mag > 0.15 && this.lunge <= 0) { this.fx = mx / mag; this.fy = my / mag; }
    if (Math.abs(this.fx) > 0.25) this.dirX = this.fx < 0 ? -1 : 1;

    // sprint & stamina (human and AI share identical rules)
    const wantSprint = intent.sprint && mag > 0.2 && !this.staminaLock && !disabled && this.lunge <= 0;
    if (wantSprint && this.stamina > 0) {
      this.sprinting = true;
      this.stamina = Math.max(0, this.stamina - PHYS.STAMINA_DRAIN * dt);
      this.regenDelay = 0.7;
      if (this.stamina <= 0) this.staminaLock = true;
    } else {
      this.sprinting = false;
      this.regenDelay -= dt;
      if (this.regenDelay <= 0) this.stamina = Math.min(100, this.stamina + PHYS.STAMINA_REGEN * dt);
    }
    if (this.staminaLock && this.stamina >= 25) this.staminaLock = false;

    // tackle lunge
    if (intent.tackle && !disabled && this.tackleCd <= 0 && this.lunge <= 0) {
      this.lunge = PHYS.LUNGE_T; this.lungeHit = false; this.tackleCd = PHYS.TACKLE_CD;
      Sfx.swoosh();
    }

    if (this.lunge > 0) {
      this.lunge -= dt;
      const k = 0.4 + 0.6 * Math.max(0, this.lunge) / PHYS.LUNGE_T;
      this.vx = this.fx * PHYS.LUNGE_SPEED * k; this.vy = this.fy * PHYS.LUNGE_SPEED * k;
      if (this.lunge <= 0) this.recover = PHYS.RECOVER;
    } else {
      let max = (this.sprinting ? PHYS.SPRINT : PHYS.RUN) * this.speedMult;
      if (this.recover > 0) max *= 0.55;
      const a = Math.min(1, PHYS.ACCEL * dt);
      this.vx += (mx * max - this.vx) * a; this.vy += (my * max - this.vy) * a;
    }
    this.move(dt);

    // shooting (buffered ~0.14s so a slightly early press still counts)
    if (intent.shoot) { this.shootBuf = 0.14; this.aimMy = intent.my || 0; this.aimOverride = intent.aim || null; }
    if (this.shootBuf > 0 && !disabled && this.kickCd <= 0 && this.lunge <= 0) this.tryShoot(ball);

    this.sync(dt);
  }

  move(dt) {
    this.x = clamp(this.x + this.vx * dt, PITCH.L + 12, PITCH.R - 12);
    this.y = clamp(this.y + this.vy * dt, PITCH.T + 8, PITCH.B - 3);
  }

  tryShoot(ball) {
    const d = Math.hypot(ball.x - this.x, ball.y - this.y);
    if (d > PHYS.KICK_RANGE) return; // out of reach; buffer expires on its own
    let dx, dy;
    if (this.aimOverride) { dx = this.aimOverride.x; dy = this.aimOverride.y; }
    else {
      const gy = PITCH.CY + clamp(this.aimMy, -1, 1) * GOAL.H * 0.38;
      dx = this.attackX - ball.x; dy = gy - ball.y;
    }
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const sp = PHYS.SHOT * this.power;
    ball.owner = null;
    ball.vx = dx * sp + this.vx * 0.25; ball.vy = dy * sp + this.vy * 0.25;
    ball.x = this.x + dx * 17; ball.y = this.y + dy * 12 + 2;
    this.fx = dx; this.fy = dy; if (Math.abs(dx) > 0.2) this.dirX = dx < 0 ? -1 : 1;
    this.kickCd = 0.35; this.kickAnim = 0.22; this.noPickup = 0.3; this.shootBuf = 0;
    Sfx.kick(this.power);
    this.scene.fxKick(ball.x, ball.y);
  }

  // Resolve an active tackle lunge against the opponent / ball.
  checkTackle(ball, opp) {
    if (this.lunge <= 0 || this.lungeHit) return;
    const dxo = opp.x - this.x, dyo = opp.y - this.y, d = Math.hypot(dxo, dyo) || 1;
    const front = (dxo * this.fx + dyo * this.fy) / d > -0.1;
    if (ball.owner === opp && d < PHYS.TACKLE_RANGE && front) {
      ball.owner = this; ball.vx = this.fx * 60; ball.vy = this.fy * 60;
      opp.stun = 0.5; opp.noPickup = 0.6; opp.lunge = 0; opp.vx += this.fx * 170; opp.vy += this.fy * 170;
      this.lungeHit = true; this.noPickup = 0;
      Sfx.tackle();
      this.scene.fxHit(ball.x, ball.y);
    } else if (!ball.owner && Math.hypot(ball.x - this.x, ball.y - this.y) < PHYS.TACKLE_RANGE - 4) {
      ball.owner = this; this.lungeHit = true; this.noPickup = 0;
      this.scene.fxHit(ball.x, ball.y);
    }
  }

  sync(dt) {
    const sp = Math.hypot(this.vx, this.vy);
    let frame = 0, dx = 0, dy = 0, rot = 0, sx = 1, oy = 0.89;
    if (this.celeb) {
      const p = celebPose(this.celeb, this.celebT, this.dirX);
      ({ dx, dy, rot, sx, frame, oy } = p);
    } else if (this.lunge > 0) frame = 6;
    else if (this.kickAnim > 0) frame = 5;
    else if (sp > 25) {
      this.animT += dt * (5 + sp / 22);
      frame = 1 + (Math.floor(this.animT) % 4);
      dy = -Math.abs(Math.sin(this.animT * Math.PI)) * 1.5;
    } else if (this.stun > 0) rot = Math.sin(this.stun * 40) * 0.12;

    const s = this.sprite;
    s.setFrame(frame).setFlipX(this.dirX < 0).setOrigin(0.5, oy);
    s.setRotation(rot).setScale(CHAR_SCALE * sx, CHAR_SCALE);
    // keep feet planted when origin moves up for flips
    const oyShift = oy === 0.89 ? 0 : -(0.89 - oy) * 72 * 0.8;
    s.setPosition(this.x + dx, this.y + dy + oyShift).setDepth(this.y);
    const h = clamp(1 + dy / 80, 0.5, 1);
    this.shadow.setPosition(this.x + dx * 0.9, this.y + 2).setScale(0.5 * h, 0.5 * h).setAlpha(0.5 * h);

    // sprint dust
    if (this.sprinting && dt > 0) {
      this.dustT -= dt;
      if (this.dustT <= 0) { this.dustT = 0.07; this.scene.fxDust(this.x - this.fx * 8, this.y); }
    }
  }
}
