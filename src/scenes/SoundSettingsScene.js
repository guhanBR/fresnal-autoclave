import Phaser from 'phaser';
import { drawTechGrid, createIndustrialButton } from '../utils/ui.js';
import { soundEngine } from '../utils/audio.js';
import { resetProgress } from '../utils/storage.js';

export class SoundSettingsScene extends Phaser.Scene {
  constructor() {
    super('SoundSettingsScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b10');
    drawTechGrid(this, 0x0ea5e9);

    this.add
      .text(480, 60, 'AUDIO & SYSTEM SETTINGS', {
        fontFamily: 'Courier New, monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);

    const statusMsg = this.add
      .text(480, 505, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '14px',
        color: '#4ade80'
      })
      .setOrigin(0.5);

    const sfxBtn = createIndustrialButton(
      this,
      480,
      190,
      `SOUND EFFECTS: ${soundEngine.soundEnabled ? 'ON' : 'OFF'}`,
      () => {
        soundEngine.setSoundEnabled(!soundEngine.soundEnabled);
        sfxBtn.txt.setText(`SOUND EFFECTS: ${soundEngine.soundEnabled ? 'ON' : 'OFF'}`);
      },
      { width: 340 }
    );

    const musicBtn = createIndustrialButton(
      this,
      480,
      250,
      `AMBIENT MUSIC: ${soundEngine.musicEnabled ? 'ON' : 'OFF'}`,
      () => {
        soundEngine.setMusicEnabled(!soundEngine.musicEnabled);
        musicBtn.txt.setText(`AMBIENT MUSIC: ${soundEngine.musicEnabled ? 'ON' : 'OFF'}`);
      },
      { width: 340 }
    );

    const sfxVolBtn = createIndustrialButton(
      this,
      480,
      308,
      `SFX VOLUME: ${Math.round(soundEngine.sfxVolume * 100)}%`,
      () => {
        const next = soundEngine.sfxVolume >= 0.95 ? 0.25 : Math.min(1, soundEngine.sfxVolume + 0.25);
        soundEngine.setSfxVolume(next);
        sfxVolBtn.txt.setText(`SFX VOLUME: ${Math.round(soundEngine.sfxVolume * 100)}%`);
      },
      { width: 340, height: 38, fontSize: '15px' }
    );

    let confirmReset = false;
    const resetBtn = createIndustrialButton(
      this,
      480,
      360,
      'RESET SAVED PROGRESS',
      () => {
        if (!confirmReset) {
          confirmReset = true;
          resetBtn.txt.setText('CLICK AGAIN TO CONFIRM RESET');
          resetBtn.rect.setFillStyle(0x991b1b);
        } else {
          resetProgress();
          confirmReset = false;
          resetBtn.txt.setText('RESET SAVED PROGRESS');
          resetBtn.rect.setFillStyle(0x1e293b);
          statusMsg.setText('All local progress cleared. Chamber 01 is now active.');
        }
      },
      { width: 340, borderColor: 0xef4444 }
    );

    createIndustrialButton(this, 480, 575, 'BACK TO MAIN MENU', () => {
      this.scene.start('MainMenuScene');
    }, { width: 260, height: 42 });
  }
}
