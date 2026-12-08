import Phaser from 'phaser';
import { drawTechGrid, createIndustrialButton } from '../utils/ui.js';
import { loadProgress, getTotalBestScore } from '../utils/storage.js';
import { soundEngine } from '../utils/audio.js';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b10');
    drawTechGrid(this, 0x0ea5e9);

    // Animated steam puffs in background
    this.time.addEvent({
      delay: 450,
      loop: true,
      callback: () => {
        const sx = Phaser.Math.Between(100, 860);
        const puff = this.add.image(sx, 620, 'steam_puff').setAlpha(0.35).setScale(2);
        this.tweens.add({
          targets: puff,
          y: 120,
          alpha: 0,
          scale: 4,
          duration: 3200,
          onComplete: () => puff.destroy()
        });
      }
    });

    // Decorative Autoclave Core emblem
    const core = this.add.image(480, 120, 'autoclave_core').setScale(1.6);
    this.tweens.add({
      targets: core,
      angle: 360,
      duration: 18000,
      repeat: -1
    });

    this.add
      .text(480, 205, 'FRESNAL AUTOCLAVE', {
        fontFamily: 'Courier New, monospace',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#38bdf8',
        stroke: '#020617',
        strokeThickness: 6
      })
      .setOrigin(0.5);

    this.add
      .text(480, 250, 'LOGIC & HARD', {
        fontFamily: 'Courier New, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f97316',
        letterSpacing: 6
      })
      .setOrigin(0.5);

    this.add
      .text(480, 282, 'Four Locked Chambers. Pure Deduction. Reactivate the Core.', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    const progress = loadProgress();
    const continueLvl = Math.min(4, progress.unlockedLevel || 1);

    createIndustrialButton(this, 480, 345, `START GAME (CHAMBER 0${continueLvl})`, () => {
      soundEngine.startMusic();
      this.scene.start('GameScene', { levelId: continueLvl });
    }, { width: 340, bgColor: 0x0369a1, hoverColor: 0x0284c7 });

    createIndustrialButton(this, 480, 405, 'LEVEL SELECTION', () => {
      soundEngine.startMusic();
      this.scene.start('LevelSelectScene');
    }, { width: 340 });

    createIndustrialButton(this, 480, 465, 'HOW TO PLAY', () => {
      this.scene.start('HowToPlayScene');
    }, { width: 340 });

    createIndustrialButton(this, 480, 525, 'SOUND & SETTINGS', () => {
      this.scene.start('SoundSettingsScene');
    }, { width: 340 });

    const completedCount = progress.completedLevels.length;
    const totalBest = getTotalBestScore();
    this.add
      .text(480, 595, `PROGRESS: ${completedCount}/4 CHAMBERS   |   BEST TOTAL: ${totalBest} PTS   |   [WASD] MOVE   [E] INTERACT`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#64748b'
      })
      .setOrigin(0.5);
  }
}
