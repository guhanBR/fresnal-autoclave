import Phaser from 'phaser';
import { LEVELS } from '../puzzles/puzzleData.js';
import { PuzzleModal } from '../puzzles/PuzzleModal.js';
import { soundEngine } from '../utils/audio.js';
import { recordLevelCompletion } from '../utils/storage.js';
import { createIndustrialButton, formatTime } from '../utils/ui.js';

const TILE_SIZE = 32;
const MAP_OFFSET_Y = 64;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.levelId = data.levelId || 1;
    this.totalScoreCarry = data.totalScoreCarry || 0;
    this.totalTimeCarry = data.totalTimeCarry || 0;
  }

  create() {
    this.levelData = LEVELS[this.levelId];
    this.cameras.main.setBackgroundColor('#05080c');
    this.cameras.main.fadeIn(350, 0, 0, 0);

    this.modal = new PuzzleModal(this);
    this.score = 200;
    this.energy = this.levelData.startEnergy;
    this.elapsedSeconds = 0;
    this.hintIndex = 0;
    this.hintsUsed = 0;
    this.discoveredClues = [];
    this.inventory = new Set();
    this.flags = {
      pipesSolved: false,
      switchesSolved: false,
      mathSolved: false,
      pressureSolved: false,
      cipherSolved: false
    };
    this.switchProgress = {};
    this.levelCompleted = false;

    // Build tilemap floor & walls
    this.buildEnvironment();

    // Build interactive objects
    this.interactiveObjects = [];
    this.buildObjects();

    // Build player
    const startX = this.levelData.playerStart.x * TILE_SIZE + TILE_SIZE / 2;
    const startY = this.levelData.playerStart.y * TILE_SIZE + TILE_SIZE / 2 + MAP_OFFSET_Y;
    this.player = this.physics.add.sprite(startX, startY, 'player_down_0');
    this.player.setDepth(20);
    this.player.body.setSize(20, 20);
    this.player.body.setOffset(6, 10);
    this.playerDir = 'down';
    this.walkTimer = 0;
    this.walkFrame = 0;

    this.physics.add.collider(this.player, this.wallGroup);
    this.physics.add.collider(this.player, this.doorColliderGroup);

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');
    this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);

    // Build HUD & Bottom Bar
    this.buildHUD();

    // Timer
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (!this.levelCompleted && !this.scene.isPaused()) {
          this.elapsedSeconds++;
          this.timerText.setText(formatTime(this.elapsedSeconds));
        }
      }
    });

    // Ambient steam vents
    this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => {
        if (this.levelData.vents && this.levelData.vents.length > 0) {
          const vent = Phaser.Utils.Array.GetRandom(this.levelData.vents);
          const puff = this.add
            .image(vent.x * TILE_SIZE + 16, vent.y * TILE_SIZE + 16 + MAP_OFFSET_Y, 'steam_puff')
            .setDepth(15)
            .setAlpha(0.65);
          this.tweens.add({
            targets: puff,
            y: puff.y - 26,
            alpha: 0,
            scale: 2.2,
            duration: 1200,
            onComplete: () => puff.destroy()
          });
        }
      }
    });

    this.showToast(`CHAMBER 0${this.levelId}: ${this.levelData.name}`, '#38bdf8');
  }

  buildEnvironment() {
    const floorKey = `floor_${this.levelId}`;
    const wallKey = `wall_${this.levelId}`;

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 30; x++) {
        this.add
          .image(x * TILE_SIZE + 16, y * TILE_SIZE + 16 + MAP_OFFSET_Y, floorKey)
          .setDepth(0);
      }
    }

    this.wallGroup = this.physics.add.staticGroup();
    this.doorColliderGroup = this.physics.add.staticGroup();

    this.levelData.walls.forEach((w) => {
      const wall = this.wallGroup.create(w.x * TILE_SIZE + 16, w.y * TILE_SIZE + 16 + MAP_OFFSET_Y, wallKey);
      wall.setDepth(10);
      wall.refreshBody();
    });

    (this.levelData.crates || []).forEach((c) => {
      const crate = this.wallGroup.create(c.x * TILE_SIZE + 16, c.y * TILE_SIZE + 16 + MAP_OFFSET_Y, 'crate');
      crate.setDepth(10);
      crate.refreshBody();
    });

    (this.levelData.vents || []).forEach((v) => {
      this.add.image(v.x * TILE_SIZE + 16, v.y * TILE_SIZE + 16 + MAP_OFFSET_Y, 'steam_vent').setDepth(2);
    });
  }

  buildObjects() {
    this.levelData.objects.forEach((obj) => {
      const px = obj.x * TILE_SIZE + 16;
      const py = obj.y * TILE_SIZE + 16 + MAP_OFFSET_Y;

      let sprite;
      if (obj.type === 'door') {
        sprite = this.doorColliderGroup.create(px + 16, py, 'door_locked');
        sprite.setDepth(12);
        sprite.refreshBody();
      } else if (obj.type === 'switch') {
        sprite = this.add.image(px, py, 'switch_off').setDepth(8);
      } else if (obj.type === 'autoclave_core') {
        sprite = this.add.image(px + 16, py + 8, 'autoclave_core').setDepth(12);
        this.tweens.add({
          targets: sprite,
          scale: { from: 0.96, to: 1.04 },
          duration: 1200,
          yoyo: true,
          repeat: -1
        });
      } else {
        sprite = this.add.image(px, py, obj.type).setDepth(8);
      }

      // Floating subtle label for switches/symbols
      if (obj.type === 'switch' && obj.switchId) {
        this.add
          .text(px, py - 22, obj.switchId, {
            fontFamily: 'Courier New, monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fbbf24'
          })
          .setOrigin(0.5)
          .setDepth(15);
      } else if (obj.type === 'symbol_pedestal' && obj.symbol) {
        this.add
          .text(px, py - 22, obj.symbol, {
            fontFamily: 'Courier New, monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#38bdf8'
          })
          .setOrigin(0.5)
          .setDepth(15);
      }

      this.interactiveObjects.push({
        data: obj,
        sprite,
        x: obj.type === 'door' || obj.type === 'autoclave_core' ? px + 16 : px,
        y: py,
        collected: false,
        solved: false,
        active: false
      });
    });
  }

  buildHUD() {
    // Top HUD background
    this.add.rectangle(480, 32, 960, 64, 0x0b1120).setDepth(100);
    this.add.rectangle(480, 63, 960, 2, 0x0ea5e9).setDepth(100);

    this.add
      .text(18, 12, `CHAMBER 0${this.levelId}: ${this.levelData.name}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setDepth(101);

    this.add
      .text(18, 34, `DIFFICULTY: ${this.levelData.difficulty}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: this.levelData.difficultyColor
      })
      .setDepth(101);

    this.scoreText = this.add
      .text(390, 22, `SCORE: ${this.score}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#4ade80'
      })
      .setDepth(101);

    this.energyText = this.add
      .text(535, 22, `ENERGY: ${this.energy}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setDepth(101);

    this.timerText = this.add
      .text(675, 22, '00:00', {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#e2e8f0'
      })
      .setDepth(101);

    const hintBtn = createIndustrialButton(this, 795, 32, 'HINT', () => this.showNextHint(), {
      width: 90,
      height: 36,
      fontSize: '14px',
      bgColor: 0x312e81,
      borderColor: 0xa855f7
    });
    hintBtn.container.setDepth(102);

    const pauseBtn = createIndustrialButton(this, 900, 32, 'PAUSE', () => this.openPause(), {
      width: 96,
      height: 36,
      fontSize: '14px',
      bgColor: 0x334155
    });
    pauseBtn.container.setDepth(102);

    // Bottom Status Bar
    this.add.rectangle(480, 608, 960, 64, 0x0b1120).setDepth(100);
    this.add.rectangle(480, 577, 960, 2, 0x1e293b).setDepth(100);

    this.promptText = this.add
      .text(20, 596, 'Explore the chamber. Press [E] near terminals, switches, or doors.', {
        fontFamily: 'Courier New, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e2e8f0'
      })
      .setDepth(101);

    this.toastText = this.add
      .text(480, 92, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: '#020617',
        padding: { x: 14, y: 6 }
      })
      .setOrigin(0.5)
      .setDepth(150)
      .setAlpha(0);
  }

  showToast(msg, color = '#38bdf8') {
    this.toastText.setText(msg).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: 2000,
      duration: 500
    });
  }

  addScore(pts) {
    this.score = Math.max(0, this.score + pts);
    this.scoreText.setText(`SCORE: ${this.score}`);
  }

  useEnergy(amount) {
    this.energy = Math.max(0, this.energy - amount);
    this.energyText.setText(`ENERGY: ${this.energy}`);
    if (this.energy <= 20) {
      this.energyText.setColor('#ef4444');
    }
    if (this.energy === 0 && !this.levelCompleted) {
      this.levelCompleted = true;
      this.modal.close();
      soundEngine.playError();
      this.showToast('ENERGY DEPLETED! REBOOTING CHAMBER...', '#ef4444');
      this.time.delayedCall(1200, () => {
        this.scene.restart({
          levelId: this.levelId,
          totalScoreCarry: this.totalScoreCarry,
          totalTimeCarry: this.totalTimeCarry
        });
      });
    }
  }

  showNextHint() {
    if (this.modal.isOpen) return;
    const hints = this.levelData.hints || [];
    const idx = Math.min(this.hintIndex, hints.length - 1);
    this.hintsUsed++;
    this.hintIndex = Math.min(hints.length - 1, this.hintIndex + 1);
    this.addScore(-20);
    soundEngine.playClue();
    this.modal.showClueModal(`HINT ${idx + 1} / ${hints.length}`, [
      hints[idx],
      '',
      '(Hint penalty: -20 pts. Hints become more specific each time.)'
    ]);
  }

  openPause() {
    if (this.modal.isOpen || this.levelCompleted) return;
    this.scene.pause();
    this.scene.launch('PauseScene', { levelId: this.levelId });
  }

  openClueLog() {
    if (this.modal.isOpen || this.levelCompleted) return;
    soundEngine.playClue();
    if (this.discoveredClues.length === 0) {
      this.modal.showClueModal('CHAMBER CLUE LOG [L]', [
        'No terminal logs recorded yet.',
        'Explore the chamber and press [E] at Clue Terminals.'
      ]);
      return;
    }
    const summary = this.discoveredClues.flatMap((c) => [`[${c.title}]`, ...c.text.slice(0, 3), '']);
    this.modal.showClueModal('CHAMBER CLUE LOG [L]', summary.slice(0, 14));
  }

  update(time, delta) {
    if (Phaser.Input.Keyboard.JustDown(this.keyP)) {
      this.openPause();
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyL) && !this.modal.isOpen) {
      this.openClueLog();
      return;
    }

    if (this.modal.isOpen || this.levelCompleted) {
      this.player.setVelocity(0, 0);
      return;
    }

    // Movement
    const speed = 175;
    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      vx = -speed;
      this.playerDir = 'left';
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      vx = speed;
      this.playerDir = 'right';
    }

    if (this.cursors.up.isDown || this.wasd.W.isDown) {
      vy = -speed;
      if (vx === 0) this.playerDir = 'up';
    } else if (this.cursors.down.isDown || this.wasd.S.isDown) {
      vy = speed;
      if (vx === 0) this.playerDir = 'down';
    }

    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    this.player.setVelocity(vx, vy);

    if (vx !== 0 || vy !== 0) {
      this.walkTimer += delta;
      if (this.walkTimer > 150) {
        this.walkTimer = 0;
        this.walkFrame = 1 - this.walkFrame;
      }
      this.player.setTexture(`player_${this.playerDir}_${this.walkFrame}`);
    } else {
      this.player.setTexture(`player_${this.playerDir}_0`);
    }

    // Find nearest interactive object
    const nearest = this.findNearestInteractable();
    if (nearest) {
      this.promptText.setText(`[E] ${nearest.data.label}`).setColor('#38bdf8');
      if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
        this.interactWith(nearest);
      }
    } else {
      this.promptText.setText('Explore the chamber. Press [E] near terminals, switches, or doors.').setColor('#94a3b8');
    }
  }

  findNearestInteractable() {
    let best = null;
    let bestDist = 52;
    for (const item of this.interactiveObjects) {
      if (item.collected) continue;
      if (item.data.type === 'door' && item.solved) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  interactWith(item) {
    const d = item.data;

    // Check prerequisite key or flag
    if (d.requiresKey && !this.inventory.has(d.requiresKey)) {
      soundEngine.playError();
      this.showToast('LOCKED: Find the Junction Keycard first!', '#f87171');
      return;
    }
    if (d.requiresFlag && !this.flags[d.requiresFlag]) {
      soundEngine.playError();
      this.showToast('SYSTEM LOCKED: Complete the prerequisite stage first!', '#f87171');
      return;
    }

    if (d.type === 'terminal') {
      soundEngine.playClue();
      if (!this.discoveredClues.some((c) => c.title === d.title)) {
        this.discoveredClues.push({ title: d.title, text: d.text });
      }
      this.modal.showClueModal(d.title, d.text);
      return;
    }

    if (d.type === 'keycard') {
      item.collected = true;
      item.sprite.destroy();
      this.inventory.add(d.id);
      soundEngine.playPickup();
      this.addScore(100);
      this.showToast(`COLLECTED: ${d.itemName}!`, '#4ade80');
      return;
    }

    if (d.type === 'symbol_pedestal') {
      if (d.puzzleId) {
        this.openPuzzleById(d.puzzleId, item);
      } else {
        soundEngine.playClue();
        this.modal.showClueModal(`PEDESTAL: ${d.symbolName} (${d.symbol})`, [d.clueText]);
      }
      return;
    }

    if (d.type === 'pipe_console' || d.type === 'pressure_unit') {
      if (item.solved) {
        this.showToast('SYSTEM ALREADY CALIBRATED.', '#4ade80');
        return;
      }
      this.openPuzzleById(d.puzzleId, item);
      return;
    }

    if (d.type === 'switch') {
      if (d.puzzleId) {
        if (item.solved) {
          this.showToast('VALVE MULTIPLIER ALREADY UNLOCKED.', '#4ade80');
          return;
        }
        this.openPuzzleById(d.puzzleId, item);
        return;
      }
      this.handleSwitchToggle(item);
      return;
    }

    if (d.type === 'door') {
      if (d.puzzleId) {
        this.openPuzzleById(d.puzzleId, item);
      } else {
        // Prerequisite flag already verified above!
        this.unlockDoor(item);
      }
      return;
    }

    if (d.type === 'autoclave_core') {
      this.completeLevel();
    }
  }

  handleSwitchToggle(item) {
    const groupName = item.data.switchGroup;
    const groupCfg = this.levelData.switchGroups[groupName];
    if (this.flags[groupCfg.rewardFlag]) {
      this.showToast('SWITCH SEQUENCE ALREADY LOCKED IN.', '#4ade80');
      return;
    }

    if (!this.switchProgress[groupName]) {
      this.switchProgress[groupName] = [];
    }
    const seq = this.switchProgress[groupName];
    if (seq.includes(item.data.switchId)) return;

    const expectedNext = groupCfg.order[seq.length];
    if (item.data.switchId === expectedNext) {
      seq.push(item.data.switchId);
      item.active = true;
      item.sprite.setTexture('switch_on');
      soundEngine.playSwitch(true);
      this.addScore(50);

      if (seq.length === groupCfg.order.length) {
        this.flags[groupCfg.rewardFlag] = true;
        soundEngine.playSuccess();
        this.showToast('SWITCH SEQUENCE VERIFIED!', '#4ade80');
      } else {
        this.showToast(`SWITCH ${item.data.switchId} ARMED (${seq.length}/${groupCfg.order.length})`, '#4ade80');
      }
    } else {
      // Wrong order -> reset group
      soundEngine.playError();
      this.useEnergy(10);
      this.switchProgress[groupName] = [];
      this.interactiveObjects.forEach((o) => {
        if (o.data.switchGroup === groupName) {
          o.active = false;
          o.sprite.setTexture('switch_off');
        }
      });
      this.showToast('WRONG SWITCH ORDER! SEQUENCE RESET (-10 ENERGY)', '#ef4444');
    }
  }

  openPuzzleById(puzzleId, item) {
    const puzzle = this.levelData.puzzles[puzzleId];
    if (!puzzle) return;

    if (puzzle.requiresFlags) {
      for (const req of puzzle.requiresFlags) {
        if (!this.flags[req]) {
          soundEngine.playError();
          this.showToast('POWER MISSING: Activate Steam Pipes & Switches first!', '#f87171');
          return;
        }
      }
    }

    if (puzzle.kind === 'pipes') {
      this.modal.showPipeModal(puzzle, () => {
        item.solved = true;
        this.flags.pipesSolved = true;
        this.addScore(250);
        this.showToast('STEAM PIPES ROUTED!', '#4ade80');
      });
    } else if (puzzle.kind === 'code') {
      this.modal.showCodeModal(
        puzzle,
        () => {
          item.solved = true;
          if (item.data.type === 'door') {
            this.unlockDoor(item);
          } else {
            this.flags.mathSolved = true;
            item.sprite.setTexture('switch_on');
            this.addScore(200);
            this.showToast('VALVE MULTIPLIER UNLOCKED!', '#4ade80');
          }
        },
        () => this.useEnergy(10)
      );
    } else if (puzzle.kind === 'pressure') {
      this.modal.showPressureModal(
        puzzle,
        () => {
          item.solved = true;
          this.flags.pressureSolved = true;
          this.addScore(350);
          this.showToast('PRESSURE CHAMBERS BALANCED!', '#4ade80');
        },
        () => this.useEnergy(15)
      );
    } else if (puzzle.kind === 'cipher') {
      this.modal.showCipherModal(
        puzzle,
        () => {
          item.solved = true;
          this.flags.cipherSolved = true;
          this.addScore(350);
          if (item.data.type === 'door') {
            this.unlockDoor(item);
          } else {
            this.showToast('MASTER CIPHER DECODED! ARM REACTOR SWITCHES!', '#4ade80');
          }
        },
        () => this.useEnergy(15)
      );
    }
  }

  unlockDoor(doorItem) {
    doorItem.solved = true;
    doorItem.sprite.setTexture('door_unlocked');
    doorItem.sprite.body.enable = false;
    soundEngine.playDoorUnlock();
    this.addScore(150);
    this.showToast('SECURITY DOOR UNLOCKED! PROCEED TO THE CORE.', '#4ade80');
  }

  completeLevel() {
    if (this.levelCompleted) return;
    this.levelCompleted = true;
    soundEngine.playSuccess();

    const energyBonus = this.energy * 3;
    const timeBonus = Math.max(0, 300 - this.elapsedSeconds);
    const finalLevelScore = this.score + energyBonus + timeBonus;

    recordLevelCompletion(this.levelId, finalLevelScore, this.elapsedSeconds);

    const newTotalScore = this.totalScoreCarry + finalLevelScore;
    const newTotalTime = this.totalTimeCarry + this.elapsedSeconds;

    if (this.levelId < 4) {
      this.scene.start('LevelCompleteScene', {
        levelId: this.levelId,
        score: finalLevelScore,
        timeSeconds: this.elapsedSeconds,
        energyBonus,
        timeBonus,
        totalScoreCarry: newTotalScore,
        totalTimeCarry: newTotalTime
      });
    } else {
      this.scene.start('VictoryScene', {
        totalScore: newTotalScore,
        totalTime: newTotalTime,
        finalLevelScore
      });
    }
  }
}
