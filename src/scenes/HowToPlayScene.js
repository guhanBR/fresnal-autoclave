import Phaser from 'phaser';
import { drawTechGrid, createIndustrialButton } from '../utils/ui.js';

export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlayScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b10');
    drawTechGrid(this, 0x0ea5e9);

    this.add
      .text(480, 56, 'OPERATIONS MANUAL — HOW TO PLAY', {
        fontFamily: 'Courier New, monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    const panel = this.add.rectangle(480, 310, 820, 420, 0x0f172a, 0.95).setStrokeStyle(2, 0x334155);

    const lines = [
      'MOVEMENT & INTERACTION:',
      '  • Move Engineer:  W, A, S, D  or  Arrow Keys',
      '  • Interact:       Press E when near a Terminal, Switch, Keycard, Pipe Box, or Door',
      '  • Clue Log / Pause: Press L to review discovered clues  |  Press P to pause',
      '  • Puzzle Panels:  Use Mouse Clicks (and Keyboard 0-9 / Enter / Esc) inside modals',
      '',
      'CORE LOGIC PRINCIPLES:',
      '  • Read every Clue Terminal! No puzzle can be solved by random guessing.',
      '  • Watch out for Energy limits, Move limits, and Corrupted Logs (Level 3).',
      '  • Pipe Networks: Click pipes to rotate 90° and route cyan steam to all OUT nodes.',
      '  • Pressure Chambers: Balance F-Bar values without exceeding the red safety cap.',
      '  • Stuck? Click the HINT button in the top HUD for progressive clues.',
      '',
      'VICTORY CONDITION:',
      '  • Unlock and reactivate all 4 Chambers to master the FRESNAL AUTOCLAVE!'
    ];

    this.add.text(105, 130, lines.join('\n'), {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      color: '#e2e8f0',
      lineSpacing: 7
    });

    createIndustrialButton(this, 480, 575, 'BACK TO MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    }, { width: 260, height: 42 });
  }
}
