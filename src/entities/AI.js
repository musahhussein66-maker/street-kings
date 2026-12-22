import { PITCH, GOAL, PHYS, DIFFICULTY } from '../config.js';
import { clamp } from '../util.js';

// AI brain. It only produces an `intent` (same format as human input) - it cannot teleport,
// move faster than the Player physics allow, or touch the ball without being in range.
export class AIController {
  constructor(key) {
    this.d = DIFFICULTY[key] || DIFFICULTY.medium;
    this.t = 0.3; this.idle = 0;
    this.cur = { mx: 0, my: 0, shoot: false, tackle: false, sprint: false, aim: null };
  }

  decide(dt, me, opp, ball) {
    this.t -= dt; this.idle -= dt;
    if (this.t <= 0) { this.think(me, opp, ball); this.t = this.d.react * (0.8 + Math.random() * 0.5); }
    const out = { ...this.cur };
    this.cur.shoot = false; this.cur.tackle = false; // one-shot actions
    return out;
  }

  think(me, opp, ball) {
    const d = this.d, cur = this.cur, A = me.attackDir, goalX = me.attackX;
    const ownX = A > 0 ? PITCH.L : PITCH.R, cy = PITCH.CY;
    cur.sprint = false; cur.shoot = false; cur.tackle = false; cur.aim = null;

    if (this.idle > 0) { cur.mx = cur.my = 0; return; }
    if (Math.random() < d.mistake) { // stumble / lose concentration
      this.idle = 0.45;
      const a = Math.random() * Math.PI * 2; cur.mx = Math.cos(a) * 0.7; cur.my = Math.sin(a) * 0.7; return;
    }

    let tx, ty;
    const dOpp = Math.hypot(opp.x - me.x, opp.y - me.y);

    if (ball.owner === me) {
      tx = goalX; ty = cy;
      // dribble around a defender who is in front of us
      if (dOpp < 120 && (opp.x - me.x) * A > -20) {
        const side = me.y < opp.y ? -1 : 1;
        ty = clamp(me.y + side * 110, PITCH.T + 30, PITCH.B - 30); tx = me.x + A * 90;
      }
      const gx = goalX - me.x, gy = cy - me.y, dg = Math.hypot(gx, gy) || 1;
      const aligned = (me.fx * gx + me.fy * gy) / dg > 0.65;
      const pressured = d.defend === true && dOpp < 55 && dg < d.range + 60;
      if (dg < d.range && ((aligned && Math.random() < 0.6) || pressured)) {
        const aimY = cy + (Math.random() < 0.5 ? -1 : 1) * (GOAL.H / 2 - 24) * (0.3 + Math.random() * 0.7);
        let ax = goalX - ball.x, ay = aimY - ball.y; const al = Math.hypot(ax, ay) || 1;
        const err = (Math.random() - 0.5) * 2 * d.aimErr, c = Math.cos(err), s = Math.sin(err);
        ax /= al; ay /= al;
        cur.aim = { x: ax * c - ay * s, y: ax * s + ay * c };
        cur.shoot = true;
      }
      cur.sprint = d.sprint && me.stamina > 30 && dOpp > 100;
    } else if (ball.owner === opp) {
      if (d.defend === true || (d.defend && Math.abs(opp.x - ownX) < 400)) {
        // stay goal-side of the ball carrier, engage when close
        const vx = ownX - opp.x, vy = cy - opp.y, vl = Math.hypot(vx, vy) || 1;
        tx = opp.x + (vx / vl) * 60; ty = opp.y + (vy / vl) * 60;
        if (dOpp < 95) { tx = ball.x; ty = ball.y; }
      } else { tx = ball.x; ty = ball.y; }
      const db = Math.hypot(ball.x - me.x, ball.y - me.y);
      if (db < PHYS.TACKLE_RANGE + 6 && me.tackleCd <= 0 && Math.random() < d.tackleRate) {
        cur.tackle = true; tx = ball.x; ty = ball.y;
      }
      cur.sprint = d.sprint && me.stamina > 30 && Math.hypot(tx - me.x, ty - me.y) > 160;
    } else if (d.keeper && ball.speed > 200 && ball.vx * A < 0 && Math.random() < d.keeper && Math.abs(ball.x - ownX) < 520) {
      // a shot is heading for our goal: cover the lane like a keeper
      const t = Math.abs((ownX - ball.x) / (ball.vx || 1));
      const yAt = clamp(ball.y + ball.vy * Math.min(t, 1.2) * 0.8, cy - GOAL.H / 2 + 8, cy + GOAL.H / 2 - 8);
      tx = ownX + A * 40; ty = yAt;
      cur.sprint = me.stamina > 15;
    } else {
      let bx = ball.x, by = ball.y;
      if (d.predict) { // anticipate where the rolling ball will be
        const k = PHYS.FRIC, dist = Math.hypot(bx - me.x, by - me.y);
        const t = clamp(dist / (PHYS.RUN * d.speed + 40), 0, 1.4), f = (1 - Math.exp(-k * t)) / k;
        bx = clamp(bx + ball.vx * f, PITCH.L + 12, PITCH.R - 12); by = clamp(by + ball.vy * f, PITCH.T + 10, PITCH.B - 10);
      }
      tx = bx; ty = by;
      const dist = Math.hypot(tx - me.x, ty - me.y);
      if (dist > 70) { // approach so that we end up facing the opponent's goal
        const gx = goalX - bx, gy = cy - by, gl = Math.hypot(gx, gy) || 1;
        tx = bx - (gx / gl) * 22; ty = by - (gy / gl) * 22;
      }
      cur.sprint = d.sprint && me.stamina > 30 && dist > 150;
    }

    const dx = tx - me.x, dy = ty - me.y, dl = Math.hypot(dx, dy);
    if (dl < 5) { cur.mx = cur.my = 0; }
    else { const s = Math.min(1, dl / 25); cur.mx = (dx / dl) * s; cur.my = (dy / dl) * s; }
  }
}
