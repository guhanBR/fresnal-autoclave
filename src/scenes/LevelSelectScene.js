import Phaser from 'phaser';
import { LEVELS } from '../puzzles/puzzleData.js';
import { loadProgress } from '../utils/storage.js';
import { drawTechGrid, createIndustrialButton, formatTime } from '../utils/ui.js';
import { soundEngine } from '../utils/audio.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b10');
    drawTechGrid(this, 0x0ea5e9);

    this.add
      .text(480, 56, 'SELECT AUTOCLAVE CHAMBER', {
        fontFamily: 'Courier New, monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    const progress = loadProgress();

    for (let id = 1; id <= 4; id++) {
      const lvl = LEVELS[id];
      const unlocked = id <= progress.unlockedLevel;
      const completed = progress.completedLevels.includes(id);
      const bestScore = progress.bestScores[id] || 0;
      const bestTime = progress.bestTimes[id];

      const col = (id - 1) % 2;
      const row = Math.floor((id - 1) / 2);
      const cx = 270 + col * 420;
      const cy = 205 + row * 180;

      const card = this.add.rectangle(cx, cy, 380, 150, unlocked ? 0x0f172a : 0x0b0f17);
      card.setStrokeStyle(2, completed ? 0x22c55e : unlocked ? 0x0ea5e9 : 0x334155);

      this.add.text(cx - 170, cy - 58, `LEVEL 0${id}: ${lvl.name}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: unlocked ? '#f8fafc' : '#64748b'
      });

      this.add.text(cx - 170, cy - 40, lvl.subtitle, {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: unlocked ? '#94a3b8' : '#475569'
      });

      this.add.text(cx - 170, cy - 22, `DIFFICULTY: ${lvl.difficulty}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: unlocked ? lvl.difficultyColor : '#475569'
      });

      const statusStr = completed
        ? `COMPLETED  |  BEST: ${bestScore} PTS  (${bestTime !== null ? formatTime(bestTime) : '--:--'})`
        : unlocked
        ? 'STATUS: UNLOCKED — READY'
        : `LOCKED — COMPLETE CHAMBER 0${id - 1}`;

      this.add.text(cx - 170, cy - 4, statusStr, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: completed ? '#4ade80' : unlocked ? '#fbbf24' : '#64748b'
      });

      if (unlocked) {
        createIndustrialButton(this, cx, cy + 42, completed ? 'REPLAY CHAMBER' : 'ENTER CHAMBER', () => {
          soundEngine.startMusic();
          this.scene.start('GameScene', { levelId: id });
        }, { width: 220, height: 36, fontSize: '14px', bgColor: completed ? 0x15803d : 0x0369a1 });
      } else {
        this.add
          .text(cx, cy + 42, '[ ACCESS DENIED ]', {
            fontFamily: 'Courier New, monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ef4444'
          })
          .setOrigin(0.5);
      }
    }

    createIndustrialButton(this, 480, 575, 'BACK TO MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    }, { width: 260, height: 42 });
  }
}
