import { PITCH, GOAL, PHYS } from '../config.js';
import { clamp } from '../util.js';

// Ball with friction, wall/post bouncing and an optional owner (dribbling).
export class Ball {
  constructor(scene) {
    this.scene = scene;
    this.r = PHYS.BALL_R;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.45).setScale(0.42).setDepth(1);
    this.sprite = scene.add.image(0, 0, 'ball').setScale(0.42);
    this.onHit = null; // (kind, strength) => void
    this.reset();
  }

  reset() {
    this.x = 480; this.y = PITCH.CY; this.vx = 0; this.vy = 0;
    this.owner = null; this.sq = 1; this.sprite.rotation = 0;
    this.sync();
  }

  get speed() { return Math.hypot(this.vx, this.vy); }

  update(dt) {
    const o = this.owner;
    if (o) {
      // Soft dribble: ball eases toward a point just ahead of the owner's feet.
      const tx = o.x + o.fx * 19, ty = o.y + o.fy * 15 + 2;
      const k = 1 - Math.exp(-22 * dt);
      this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
      this.vx = o.vx; this.vy = o.vy;
      if (Math.hypot(o.x - this.x, o.y - this.y) > 50) this.owner = null;
    } else {
      this.x += this.vx * dt; this.y += this.vy * dt;
      const f = Math.exp(-PHYS.FRIC * dt);
      this.vx *= f; this.vy *= f;
      if (this.speed < 6) { this.vx = 0; this.vy = 0; }
    }
    this.collide();
    const sp = this.speed;
    if (sp > PHYS.MAX_BALL) { this.vx *= PHYS.MAX_BALL / sp; this.vy *= PHYS.MAX_BALL / sp; }
    // rolling spin + squash recovery
    const dir = Math.abs(this.vx) > Math.abs(this.vy) ? Math.sign(this.vx) : Math.sign(this.vy);
    this.sprite.rotation += dir * Math.min(sp, 600) / (this.r * 1.1) * dt;
    this.sq += (1 - this.sq) * Math.min(1, 12 * dt);
    this.sync();
  }

  collide() {
    const { L, R, T, B, CY } = PITCH, r = this.r, GT = CY - GOAL.H / 2, GB = CY + GOAL.H / 2, REST = PHYS.REST;
    let impact = 0;

    // horizontal walls (goal mouth is open between GT and GB)
    if (this.x - r < L) {
      if (this.y < GT || this.y > GB) {
        this.x = L + r; if (this.vx < 0) { impact = Math.max(impact, -this.vx); this.vx = -this.vx * REST; }
      } else if (this.x - r < L - GOAL.D) {
        this.x = L - GOAL.D + r; if (this.vx < 0) { this.vx = -this.vx * 0.2; this.vy *= 0.5; }
      }
    }
    if (this.x + r > R) {
      if (this.y < GT || this.y > GB) {
        this.x = R - r; if (this.vx > 0) { impact = Math.max(impact, this.vx); this.vx = -this.vx * REST; }
      } else if (this.x + r > R + GOAL.D) {
        this.x = R + GOAL.D - r; if (this.vx > 0) { this.vx = -this.vx * 0.2; this.vy *= 0.5; }
      }
    }
    // vertical walls (inside goal pockets the limits are the net sides)
    const inField = this.x >= L && this.x <= R;
    const top = inField ? T + r : GT + r, bot = inField ? B - r : GB - r;
    if (this.y < top) { this.y = top; if (this.vy < 0) { impact = Math.max(impact, -this.vy); this.vy = -this.vy * REST; } }
    if (this.y > bot) { this.y = bot; if (this.vy > 0) { impact = Math.max(impact, this.vy); this.vy = -this.vy * REST; } }

    // goalposts
    for (const [px, py] of [[L, GT], [L, GB], [R, GT], [R, GB]]) {
      const dx = this.x - px, dy = this.y - py, d = Math.hypot(dx, dy), min = r + GOAL.POST;
      if (d < min && d > 0.001) {
        const nx = dx / d, ny = dy / d;
        this.x = px + nx * min; this.y = py + ny * min;
        const vn = this.vx * nx + this.vy * ny;
        if (vn < 0) {
          this.vx -= 1.7 * vn * nx; this.vy -= 1.7 * vn * ny;
          if (this.onHit) this.onHit('post', -vn);
          this.sq = 0.8;
        }
      }
    }
    if (impact > 60) {
      this.sq = clamp(1 - impact / 1400, 0.7, 1);
      if (this.onHit) this.onHit('wall', impact);
    }
  }

  sync() {
    this.sprite.setPosition(this.x, this.y - 3).setDepth(this.y + 2);
    this.sprite.setScale(0.42 * (2 - this.sq), 0.42 * this.sq);
    this.shadow.setPosition(this.x + 1, this.y + 8);
  }
}
