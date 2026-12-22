import { Sfx } from './systems/Audio.js';

export const FONT = 'Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif';

export function txt(scene, x, y, s, size, color = '#ffffff', o = {}) {
  return scene.add.text(x, y, s, {
    fontFamily: o.font || FONT, fontSize: size + 'px', color,
    stroke: o.stroke ?? '#000000', strokeThickness: o.st ?? (o.stroke === '' ? 0 : Math.max(2, Math.round(size / 9))),
    align: o.align || 'center', wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.ls || 0,
    resolution: 2,
  }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
}

export function button(scene, x, y, w, h, label, o = {}) {
  const fill = o.fill ?? 0xffc300, size = o.size ?? 26;
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (f) => {
    g.clear();
    g.fillStyle(0x000000, 0.45).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
    g.fillStyle(f, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.fillStyle(0xffffff, 0.22).fillRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h * 0.38, 10);
    g.lineStyle(3, 0x111111, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  };
  draw(fill);
  const t = txt(scene, 0, -1, label, size, o.text ?? '#1a1a1a', { stroke: '', st: 0 });
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => { c.setScale(0.95); });
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => { c.setScale(1); Sfx.click(); if (o.cb) o.cb(); });
  c.setLabel = (s) => t.setText(s);
  c.setFill = (f) => draw(f);
  c.label = t;
  if (o.depth !== undefined) c.setDepth(o.depth);
  return c;
}

// Modal dialog with a title and body text; returns { container, close }.
export function modal(scene, title, body, o = {}) {
  const c = scene.add.container(0, 0).setDepth(o.depth ?? 500);
  const dim = scene.add.rectangle(480, 270, 960, 540, 0x000000, 0.72).setInteractive();
  const pw = o.w ?? 640, ph = o.h ?? 400;
  const panel = scene.add.graphics();
  panel.fillStyle(0x15152b, 1).fillRoundedRect(480 - pw / 2, 270 - ph / 2, pw, ph, 22);
  panel.lineStyle(5, 0xffc300, 1).strokeRoundedRect(480 - pw / 2, 270 - ph / 2, pw, ph, 22);
  const t = txt(scene, 480, 270 - ph / 2 + 36, title, 38, '#ffc300', { st: 5 });
  const b = txt(scene, 480, 270 + 6, body, o.size ?? 19, '#ffffff', { font: 'Arial, Helvetica, sans-serif', stroke: '', st: 0, ls: 6, wrap: pw - 70 });
  const close = () => c.destroy();
  const btn = button(scene, 480, 270 + ph / 2 - 40, 180, 52, 'CLOSE', { cb: close, size: 24 });
  c.add([dim, panel, t, b, btn]);
  return { container: c, close };
}
