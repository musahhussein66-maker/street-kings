// Visual-only goal celebration poses. Returns offsets for a sprite at time t (seconds).
// dir = +1 facing right, -1 facing left.
export function celebPose(type, t, dir = 1) {
  const p = { dx: 0, dy: 0, rot: 0, sx: 1, frame: 0, oy: 0.89 };
  switch (type) {
    case 'flip': {
      const q = (t % 1.5) / 1.5;
      p.dy = -Math.sin(q * Math.PI) * 52;
      p.rot = -q * Math.PI * 2 * dir;
      p.frame = 2; p.oy = 0.6;
      break;
    }
    case 'dance':
      p.rot = Math.sin(t * 14) * 0.16;
      p.dx = Math.sin(t * 7) * 7;
      p.dy = -Math.abs(Math.sin(t * 7)) * 5;
      p.frame = 1 + (Math.floor(t * 10) % 4);
      break;
    case 'slide':
      p.dx = (1 - Math.exp(-t * 3.5)) * 55 * dir;
      p.frame = t < 1.1 ? 6 : 0;
      break;
    case 'flex':
      p.sx = 1 + 0.12 * Math.abs(Math.sin(t * 6));
      p.rot = Math.sin(t * 6) * 0.05;
      p.frame = 0;
      break;
    default: // fist pump jump
      p.dy = -Math.abs(Math.sin(t * 8)) * 24;
      p.frame = p.dy < -6 ? 5 : 0;
  }
  return p;
}
