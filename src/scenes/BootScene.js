import { Save } from '../systems/Storage.js';
import { Sfx } from '../systems/Audio.js';
import { createBaseTextures } from '../systems/Textures.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    Save.load();
    Sfx.setMuted(!Save.data.settings.sound);
    createBaseTextures(this);
    this.scene.start('Menu');
  }
}
