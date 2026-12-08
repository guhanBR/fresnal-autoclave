import Phaser from 'phaser';
import { LEVELS } from '../puzzles/puzzleData.js';
import { drawTechGrid, createIndustrialButton, formatTime } from '../utils/ui.js';

export class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelCompleteScene');
  }

  init(data) {
    this.dataPayload = data;
  }

  create() {
    const { levelId, score, timeSeconds, energyBonus, timeBonus, totalScoreCarry, totalTimeCarry } = this.dataPayload;
    const lvl = LEVELS[levelId];

    this.cameras.main.setBackgroundColor('#070b10');
    drawTechGrid(this, 0x22c55e);

    this.add
      .text(480, 105, `CHAMBER 0${levelId} REACTIVATED!`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#4ade80'
      })
      .setOrigin(0.5);

    this.add
      .text(480, 148, `${lvl.name} (${lvl.difficulty}) — CLEARED`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    this.add.rectangle(480, 300, 520, 210, 0x0f172a).setStrokeStyle(2, 0x22c55e);

    const stats = [
      `TIME TAKEN:        ${formatTime(timeSeconds)}`,
      `ENERGY BONUS:      +${energyBonus} PTS`,
      `SPEED BONUS:       +${timeBonus} PTS`,
      `CHAMBER SCORE:     ${score} PTS`,
      '',
      `CHAMBER 0${levelId + 1} IS NOW UNLOCKED!`
    ];

    this.add
      .text(480, 300, stats.join('\n'), {
        fontFamily: 'Courier New, monospace',
        fontSize: '17px',
        color: '#e2e8f0',
        lineSpacing: 8,
        align: 'center'
      })
      .setOrigin(0.5);

    createIndustrialButton(this, 480, 460, `NEXT: CHAMBER 0${levelId + 1}`, () => {
      this.scene.start('GameScene', {
        levelId: levelId + 1,
        totalScoreCarry,
        totalTimeCarry
      });
    }, { width: 320, bgColor: 0x15803d, hoverColor: 0x16a34a, borderColor: 0x4ade80 });

    createIndustrialButton(this, 480, 525, 'MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    }, { width: 240 });
  }
}
