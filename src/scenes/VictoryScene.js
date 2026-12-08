import Phaser from 'phaser';
import { drawTechGrid, createIndustrialButton, formatTime } from '../utils/ui.js';
import { soundEngine } from '../utils/audio.js';
import { loadProgress } from '../utils/storage.js';

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('VictoryScene');
  }

  init(data) {
    this.totalScore = data.totalScore || 0;
    this.totalTime = data.totalTime || 0;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05080c');
    drawTechGrid(this, 0x4ade80);
    soundEngine.playVictory();

    // Celebratory steam/plasma particles
    this.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => {
        const px = Phaser.Math.Between(80, 880);
        const py = Phaser.Math.Between(100, 560);
        const dot = this.add.circle(px, py, Phaser.Math.Between(3, 6), Phaser.Utils.Array.GetRandom([0x38bdf8, 0x4ade80, 0xfbbf24]));
        this.tweens.add({
          targets: dot,
          alpha: 0,
          scale: 2.5,
          duration: 1100,
          onComplete: () => dot.destroy()
        });
      }
    });

    const core = this.add.image(480, 105, 'autoclave_core').setScale(1.4);
    this.tweens.add({ targets: core, angle: 360, duration: 10000, repeat: -1 });

    this.add
      .text(480, 185, 'CONGRATULATIONS!', {
        fontFamily: 'Courier New, monospace',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#4ade80'
      })
      .setOrigin(0.5);

    this.add
      .text(480, 230, 'YOU HAVE MASTERED THE FRESNAL AUTOCLAVE!', {
        fontFamily: 'Courier New, monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    const progress = loadProgress();
    const sumBest = Object.values(progress.bestScores).reduce((a, b) => a + b, 0);
    const displayScore = Math.max(this.totalScore, sumBest);
    const rating =
      displayScore >= 3600 ? 'S — GRAND ARCHITECT' : displayScore >= 2600 ? 'A — MASTER ENGINEER' : displayScore >= 1800 ? 'B — SENIOR TECHNICIAN' : 'C — SURVIVOR';

    this.add.rectangle(480, 355, 620, 200, 0x0f172a, 0.95).setStrokeStyle(2, 0x38bdf8);

    const bestBreakdown = [1, 2, 3, 4]
      .map((id) => `C0${id}: ${progress.bestScores[id] || 0}`)
      .join('  |  ');

    const lines = [
      'ALL FOUR CHAMBERS REACTIVATED — LABORATORY ESCAPED',
      '',
      `TOTAL SCORE:         ${displayScore} PTS`,
      `COMPLETION TIME:     ${formatTime(this.totalTime)}`,
      `PERFORMANCE RATING:  ${rating}`,
      `CHAMBER BESTS:       ${bestBreakdown}`
    ];

    this.add
      .text(480, 355, lines.join('\n'), {
        fontFamily: 'Courier New, monospace',
        fontSize: '16px',
        color: '#f8fafc',
        lineSpacing: 8,
        align: 'center'
      })
      .setOrigin(0.5);

    createIndustrialButton(this, 340, 515, 'PLAY AGAIN', () => {
      this.scene.start('GameScene', { levelId: 1 });
    }, { width: 240, bgColor: 0x0369a1 });

    createIndustrialButton(this, 620, 515, 'MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    }, { width: 240 });
  }
}
