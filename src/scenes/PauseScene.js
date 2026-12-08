import Phaser from 'phaser';
import { createIndustrialButton } from '../utils/ui.js';
import { soundEngine } from '../utils/audio.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.levelId = data.levelId || 1;
  }

  create() {
    this.add.rectangle(480, 320, 960, 640, 0x020617, 0.8);
    this.add.rectangle(480, 320, 420, 360, 0x0f172a).setStrokeStyle(3, 0x0ea5e9);

    this.add
      .text(480, 185, 'SYSTEM PAUSED', {
        fontFamily: 'Courier New, monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    createIndustrialButton(this, 480, 260, 'RESUME', () => {
      this.scene.stop();
      this.scene.resume('GameScene');
    }, { width: 280, bgColor: 0x0369a1 });

    createIndustrialButton(this, 480, 325, 'RESTART LEVEL', () => {
      this.scene.stop();
      this.scene.stop('GameScene');
      this.scene.start('GameScene', { levelId: this.levelId });
    }, { width: 280 });

    const sfxBtn = createIndustrialButton(
      this,
      480,
      390,
      `SOUND: ${soundEngine.soundEnabled ? 'ON' : 'OFF'}`,
      () => {
        soundEngine.setSoundEnabled(!soundEngine.soundEnabled);
        sfxBtn.txt.setText(`SOUND: ${soundEngine.soundEnabled ? 'ON' : 'OFF'}`);
      },
      { width: 280 }
    );

    createIndustrialButton(this, 480, 455, 'RETURN TO MAIN MENU', () => {
      this.scene.stop();
      this.scene.stop('GameScene');
      this.scene.start('MainMenuScene');
    }, { width: 280, borderColor: 0xef4444 });

    this.input.keyboard.on('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        this.scene.stop();
        this.scene.resume('GameScene');
      }
    });
  }
}
