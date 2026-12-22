import { W, H } from '../config.js';
import { Save } from '../systems/Storage.js';
import { Sfx } from '../systems/Audio.js';
import { CATEGORIES, ITEMS, findItem } from '../data/items.js';
import { buildLook, ensureCharTexture, CHAR_SCALE } from '../systems/Textures.js';
import { celebPose } from '../entities/celebrations.js';
import { txt, button } from '../ui.js';

const COLS = 4, CARD_W = 146, CARD_H = 158;

export class ShopScene extends Phaser.Scene {
  constructor() { super('Shop'); }

  create() {
    this.cat = 'jersey';
    this.previewCeleb = false;
    this.cameras.main.setBackgroundColor('#14102b');
    const g = this.add.graphics();
    g.fillGradientStyle(0x2a0a4a, 0x2a0a4a, 0x0e5a6a, 0x0e5a6a, 1).fillRect(0, 0, W, H);
    this.add.tileSprite(W / 2, H / 2, W, H, 'stripes').setAlpha(0.04).setTileScale(2);

    txt(this, 480, 34, 'THE SHOP', 46, '#ffd60a', { st: 7 });
    button(this, 90, 36, 140, 50, '< BACK', { fill: 0xffffff, size: 22, cb: () => this.scene.start('Menu') });
    this.add.image(790, 36, 'coin').setScale(0.8);
    this.coinTxt = txt(this, 814, 36, '', 32, '#ffd60a', { ox: 0, st: 5 });

    // preview panel
    const pg = this.add.graphics();
    pg.fillStyle(0x000000, 0.35).fillRoundedRect(24, 80, 258, 430, 18);
    pg.lineStyle(4, 0xffc300, 1).strokeRoundedRect(24, 80, 258, 430, 18);
    this.add.ellipse(153, 330, 130, 26, 0x000000, 0.35);
    this.preview = this.add.sprite(153, 332, 'dot', 0).setOrigin(0.5, 0.89);
    this.previewName = txt(this, 153, 108, 'YOUR LOOK', 26, '#fff', { st: 4 });
    this.previewHint = txt(this, 153, 452, 'Cosmetics only - no gameplay advantages', 14, '#ffffffcc', { st: 0, stroke: '', font: 'Arial, sans-serif', wrap: 220 });
    this.pt = 0;

    // tabs
    this.tabs = [];
    CATEGORIES.forEach((c, i) => {
      const t = button(this, 365 + i * 155 + 0, 100, 148, 44, c.label, { size: c.label.length > 9 ? 17 : 21, cb: () => { this.cat = c.key; this.render(); } });
      t.key = c.key; this.tabs.push(t);
    });

    this.cards = this.add.container(0, 0);
    this.toast = txt(this, 600, 520, '', 22, '#ffffff', { st: 4 }).setDepth(50).setAlpha(0);
    this.render();
  }

  look(over = {}) {
    const e = { ...Save.data.equipped, ...over };
    return buildLook(findItem('jersey', e.jersey), findItem('boots', e.boots), findItem('hair', e.hair), '#8d5524', '#17110a');
  }

  render() {
    this.cards.removeAll(true);
    this.coinTxt.setText(String(Save.data.coins));
    this.tabs.forEach((t) => { const on = t.key === this.cat; t.setFill(on ? 0xffc300 : 0x8a86a8); t.label.setColor(on ? '#1a1a1a' : '#2a2744'); });
    this.setPreview(this.look());
    const eq = Save.data.equipped;
    ITEMS[this.cat].forEach((item, i) => {
      const col = i % COLS, row = Math.floor(i / COLS);
      const x = 297 + col * (CARD_W + 8) + CARD_W / 2, y = 140 + row * (CARD_H + 10) + CARD_H / 2 + 8;
      const owned = Save.owns(this.cat, item.id), equipped = eq[this.cat] === item.id;
      const c = this.add.container(x, y);
      const bg = this.add.graphics();
      bg.fillStyle(0x000000, 0.4).fillRoundedRect(-CARD_W / 2, -CARD_H / 2 + 4, CARD_W, CARD_H, 14);
      bg.fillStyle(equipped ? 0x1b6b3a : 0x26224a, 1).fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 14);
      bg.lineStyle(3, equipped ? 0x4cff8a : owned ? 0xffc300 : 0x5a557f, 1).strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 14);
      c.add(bg);
      // icon
      const over = { [this.cat]: item.id };
      if (this.cat === 'celebration') delete over.celebration;
      const key = ensureCharTexture(this, this.look(over));
      c.add(this.add.sprite(0, 14 - 18, key, this.cat === 'celebration' ? 5 : 0).setOrigin(0.5, 0.89).setScale(CHAR_SCALE * 1.15).setY(14));
      c.add(txt(this, 0, -CARD_H / 2 + 16, item.name, 16, '#ffffff', { st: 3, wrap: CARD_W - 10 }));
      if (this.cat === 'celebration') c.add(txt(this, 0, 20, item.id === 'jump' ? 'JUMP' : item.id.toUpperCase(), 14, '#ffd60a', { st: 3 }));
      const status = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : String(item.price);
      c.add(txt(this, owned ? 0 : 8, CARD_H / 2 - 20, status, 20, equipped ? '#4cff8a' : owned ? '#ffc300' : '#ffd60a', { st: 4 }));
      if (!owned) c.add(this.add.image(-(String(item.price).length * 6) + 1, CARD_H / 2 - 20, 'coin').setScale(0.5));
      c.setSize(CARD_W, CARD_H).setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { if (this.cat !== 'celebration') this.setPreview(this.look({ [this.cat]: item.id })); this.hover = item; this.previewName.setText(item.name.toUpperCase()); });
      c.on('pointerout', () => { this.hover = null; this.previewName.setText('YOUR LOOK'); this.setPreview(this.look()); });
      c.on('pointerup', () => this.onCard(item));
      this.cards.add(c);
    });
  }

  setPreview(look) {
    this.preview.setTexture(ensureCharTexture(this, look)).setScale(CHAR_SCALE * 3.1);
  }

  onCard(item) {
    const cat = this.cat;
    if (Save.owns(cat, item.id)) {
      Save.equip(cat, item.id); Sfx.click();
      if (cat === 'celebration') { this.celebType = item.id; this.celebT = 0; }
      this.say('Equipped ' + item.name, '#4cff8a');
    } else if (Save.buy(cat, item)) {
      Save.equip(cat, item.id); Sfx.coin();
      if (cat === 'celebration') { this.celebType = item.id; this.celebT = 0; }
      this.say('Bought ' + item.name + '!', '#ffd60a');
    } else {
      Sfx.deny(); this.say('Not enough coins - play more matches!', '#ff6b6b');
      this.tweens.add({ targets: this.coinTxt, x: this.coinTxt.x + 6, yoyo: true, repeat: 3, duration: 40 });
    }
    this.render();
  }

  say(msg, color) {
    this.toast.setText(msg).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({ targets: this.toast, alpha: 0, delay: 1200, duration: 500 });
  }

  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.pt += dt;
    const sp = this.preview;
    if (this.celebType && this.celebT !== undefined) {
      this.celebT += dt;
      const p = celebPose(this.celebType, this.celebT, 1);
      sp.setFrame(p.frame).setOrigin(0.5, p.oy).setRotation(p.rot).setPosition(153 + p.dx * 2.5, 332 + p.dy * 2.5 - (p.oy === 0.89 ? 0 : (0.89 - p.oy) * 72 * 2.5));
      if (this.celebT > 3.2) { this.celebType = null; }
    } else {
      sp.setOrigin(0.5, 0.89).setRotation(0).setPosition(153, 332).setFrame(Math.floor(this.pt * 2) % 2 === 0 ? 0 : 0);
      sp.setFrame(0);
    }
  }
}
