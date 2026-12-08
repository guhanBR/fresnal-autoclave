import Phaser from 'phaser';
import { generateAllTextures } from '../utils/textures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.add
      .text(480, 320, 'INITIALIZING FRESNAL AUTOCLAVE...', {
        fontFamily: 'Courier New, monospace',
        fontSize: '16px',
        color: '#38bdf8'
      })
      .setOrigin(0.5);
    generateAllTextures(this);
    this.scene.start('MainMenuScene');
  }
}
