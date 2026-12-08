import { evaluatePipeFlow, getPipeConnections } from './puzzleData.js';
import { soundEngine } from '../utils/audio.js';

/**
 * Reusable interactive Phaser UI modal for Terminals, Pipe Grids, Code Locks,
 * Pressure Balancers, and Symbol Ciphers.
 */
export class PuzzleModal {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.isOpen = false;
    this.keyHandler = null;
  }

  close() {
    if (this.keyHandler) {
      this.scene.input.keyboard.off('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    this.isOpen = false;
  }

  createBase(title, subtitle, width = 680, height = 470) {
    this.close();
    this.isOpen = true;
    const cx = 480;
    const cy = 320;

    const root = this.scene.add.container(0, 0).setDepth(200);
    this.container = root;

    // Dim backdrop
    const backdrop = this.scene.add.rectangle(480, 320, 960, 640, 0x020617, 0.82).setInteractive();
    root.add(backdrop);

    // Panel outer frame
    const frame = this.scene.add.rectangle(cx, cy, width, height, 0x0f172a, 0.98);
    frame.setStrokeStyle(3, 0x0ea5e9);
    root.add(frame);

    // Header bar
    const header = this.scene.add.rectangle(cx, cy - height / 2 + 26, width - 6, 46, 0x1e293b);
    root.add(header);

    const titleText = this.scene.add
      .text(cx - width / 2 + 20, cy - height / 2 + 14, title, {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#38bdf8'
      });
    root.add(titleText);

    // Close button [X]
    const closeBtn = this.scene.add
      .text(cx + width / 2 - 34, cy - height / 2 + 12, '[X]', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f87171',
        backgroundColor: '#334155',
        padding: { x: 6, y: 3 }
      })
      .setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      soundEngine.playClick();
      this.close();
    });
    root.add(closeBtn);

    if (subtitle) {
      const subText = this.scene.add
        .text(cx, cy - height / 2 + 64, subtitle, {
          fontFamily: 'Courier New, monospace',
          fontSize: '13px',
          color: '#cbd5e1',
          wordWrap: { width: width - 48 },
          align: 'center'
        })
        .setOrigin(0.5, 0);
      root.add(subText);
    }

    // Escape key closes modal
    this.keyHandler = (e) => {
      if (e.key === 'Escape') {
        soundEngine.playClick();
        this.close();
      }
    };
    this.scene.input.keyboard.on('keydown', this.keyHandler);

    return { root, cx, cy, width, height };
  }

  showClueModal(title, lines) {
    const { root, cx, cy } = this.createBase(title, null, 640, 380);
    const body = this.scene.add
      .text(cx - 285, cy - 110, lines.join('\n'), {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        color: '#e2e8f0',
        lineSpacing: 7,
        wordWrap: { width: 570 }
      });
    root.add(body);

    const okBtn = this.makeButton(cx, cy + 140, 'ACKNOWLEDGE [ESC]', 0x0284c7, () => {
      this.close();
    });
    root.add(okBtn);

    const footerHint = this.scene.add
      .text(cx, cy + 172, 'Press ESC or click [X] to return to chamber', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#64748b'
      })
      .setOrigin(0.5);
    root.add(footerHint);
  }

  showPipeModal(puzzle, onSolve) {
    const rows = puzzle.grid.length;
    const cols = puzzle.grid[0].length;
    const gridData = puzzle.grid.map((r) => r.map((c) => ({ ...c })));

    const { root, cx, cy } = this.createBase(puzzle.title, puzzle.subtitle, 660, 510);

    const tileSize = rows === 5 ? 62 : 74;
    const startX = cx - ((cols - 1) * tileSize) / 2;
    const startY = cy - ((rows - 1) * tileSize) / 2 + 24;

    const statusText = this.scene.add
      .text(cx, cy + 215, 'CLICK PIPES TO ROTATE 90° | ROUTE STEAM TO ALL OUTLETS', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5);
    root.add(statusText);

    const pipeGraphics = this.scene.add.graphics();
    root.add(pipeGraphics);

    const drawGrid = () => {
      pipeGraphics.clear();
      const flow = evaluatePipeFlow(gridData);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = gridData[r][c];
          const tx = startX + c * tileSize;
          const ty = startY + r * tileSize;
          const half = tileSize / 2 - 3;
          const isPowered = flow.powered.has(`${r},${c}`);

          // Cell background
          const bgColor =
            cell.type === 'blocked'
              ? 0x1e1b18
              : isPowered
              ? 0x0c4a6e
              : 0x1e293b;
          pipeGraphics.fillStyle(bgColor, 1);
          pipeGraphics.fillRect(tx - half, ty - half, half * 2, half * 2);
          pipeGraphics.lineStyle(
            cell.required ? 2.5 : 1.5,
            cell.required ? (isPowered ? 0x22c55e : 0xf59e0b) : cell.fixed ? 0x475569 : 0x334155
          );
          pipeGraphics.strokeRect(tx - half, ty - half, half * 2, half * 2);

          if (cell.type === 'blocked') {
            pipeGraphics.lineStyle(2, 0x451a03);
            pipeGraphics.lineBetween(tx - half + 6, ty - half + 6, tx + half - 6, ty + half - 6);
            pipeGraphics.lineBetween(tx + half - 6, ty - half + 6, tx - half + 6, ty + half - 6);
            continue;
          }

          // Draw pipe arms
          const conn = getPipeConnections(cell);
          const pipeColor = isPowered ? 0x38bdf8 : 0x64748b;
          const armW = Math.floor(tileSize * 0.24);
          pipeGraphics.fillStyle(pipeColor, 1);

          // Center hub
          pipeGraphics.fillRect(tx - armW / 2, ty - armW / 2, armW, armW);

          if (conn[0]) pipeGraphics.fillRect(tx - armW / 2, ty - half, armW, half); // Top
          if (conn[1]) pipeGraphics.fillRect(tx, ty - armW / 2, half, armW); // Right
          if (conn[2]) pipeGraphics.fillRect(tx - armW / 2, ty, armW, half); // Bottom
          if (conn[3]) pipeGraphics.fillRect(tx - half, ty - armW / 2, half, armW); // Left

          // Special node markers
          if (cell.type === 'source') {
            pipeGraphics.fillStyle(0x22c55e, 1);
            pipeGraphics.fillCircle(tx, ty, 10);
          } else if (cell.type === 'sink') {
            pipeGraphics.fillStyle(isPowered ? 0x22c55e : 0xf97316, 1);
            pipeGraphics.fillCircle(tx, ty, 10);
          } else if (cell.required) {
            pipeGraphics.lineStyle(2, isPowered ? 0x4ade80 : 0xfbbf24);
            pipeGraphics.strokeCircle(tx, ty, 12);
          }
        }
      }

      if (flow.solved) {
        statusText.setText('STEAM PRESSURE VERIFIED! MANIFOLD ONLINE!');
        statusText.setColor('#4ade80');
        soundEngine.playSuccess();
        soundEngine.playSteam();
        this.scene.time.delayedCall(650, () => {
          this.close();
          onSolve();
        });
      } else {
        statusText.setText(`OUTLETS PRESSURIZED: ${flow.sinksReached}/${flow.totalSinks}`);
      }
    };

    // Interactive hitboxes for non-fixed tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = gridData[r][c];
        const tx = startX + c * tileSize;
        const ty = startY + r * tileSize;
        if (!cell.fixed && cell.type !== 'blocked') {
          const hit = this.scene.add
            .rectangle(tx, ty, tileSize - 6, tileSize - 6, 0xffffff, 0)
            .setInteractive({ useHandCursor: true });
          hit.on('pointerdown', () => {
            if (evaluatePipeFlow(gridData).solved) return;
            cell.rot = (cell.rot + 1) % 4;
            soundEngine.playPipeRotate();
            drawGrid();
          });
          root.add(hit);
        }
        if (cell.type === 'source') {
          root.add(
            this.scene.add
              .text(tx, ty - 22, 'IN', { fontFamily: 'Courier New', fontSize: '11px', color: '#4ade80', fontStyle: 'bold' })
              .setOrigin(0.5)
          );
        } else if (cell.type === 'sink') {
          root.add(
            this.scene.add
              .text(tx, ty - 22, 'OUT', { fontFamily: 'Courier New', fontSize: '11px', color: '#fb923c', fontStyle: 'bold' })
              .setOrigin(0.5)
          );
        } else if (cell.required) {
          root.add(
            this.scene.add
              .text(tx, ty - 22, 'SENSOR', { fontFamily: 'Courier New', fontSize: '10px', color: '#fbbf24', fontStyle: 'bold' })
              .setOrigin(0.5)
          );
        }
      }
    }

    drawGrid();
  }

  showCodeModal(puzzle, onSolve, onFailAttempt) {
    const { root, cx, cy } = this.createBase(puzzle.title, puzzle.subtitle, 500, 440);
    let input = '';
    let attemptsLeft = puzzle.maxAttempts || 5;

    const displayBg = this.scene.add.rectangle(cx, cy - 80, 260, 52, 0x020617).setStrokeStyle(2, 0x38bdf8);
    root.add(displayBg);

    const displayText = this.scene.add
      .text(cx, cy - 80, '_ '.repeat(puzzle.codeLength).trim(), {
        fontFamily: 'Courier New, monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);
    root.add(displayText);

    const statusText = this.scene.add
      .text(cx, cy - 36, `ATTEMPTS REMAINING: ${attemptsLeft}  |  [ESC] CANCEL`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        color: '#fbbf24'
      })
      .setOrigin(0.5);
    root.add(statusText);

    const refreshDisplay = () => {
      const padded = input.padEnd(puzzle.codeLength, '_').split('').join(' ');
      displayText.setText(padded);
    };

    const submit = () => {
      if (input.length < puzzle.codeLength) return;
      if (input === puzzle.answer) {
        statusText.setText('ACCESS GRANTED!').setColor('#4ade80');
        soundEngine.playSuccess();
        this.scene.time.delayedCall(500, () => {
          this.close();
          onSolve();
        });
      } else {
        attemptsLeft--;
        soundEngine.playError();
        if (onFailAttempt) onFailAttempt();
        input = '';
        refreshDisplay();
        if (attemptsLeft <= 0) {
          statusText.setText('SECURITY LOCKOUT! RESETTING PANEL...').setColor('#ef4444');
          this.scene.time.delayedCall(800, () => this.close());
        } else {
          statusText.setText(`INVALID CODE! ATTEMPTS LEFT: ${attemptsLeft}`).setColor('#f87171');
        }
      }
    };

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];
    keys.forEach((k, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = cx - 80 + col * 80;
      const by = cy + 20 + row * 48;
      const bg = k === 'OK' ? 0x16a34a : k === 'CLR' ? 0xb91c1c : 0x334155;
      const btn = this.makeButton(bx, by, k, bg, () => {
        if (k === 'CLR') {
          input = '';
          refreshDisplay();
        } else if (k === 'OK') {
          submit();
        } else if (input.length < puzzle.codeLength) {
          input += k;
          refreshDisplay();
        }
      }, 68, 38);
      root.add(btn);
    });

    const prevHandler = this.keyHandler;
    this.scene.input.keyboard.off('keydown', prevHandler);
    this.keyHandler = (e) => {
      if (e.key === 'Escape') {
        soundEngine.playClick();
        this.close();
      } else if (/^[0-9]$/.test(e.key) && input.length < puzzle.codeLength) {
        soundEngine.playClick();
        input += e.key;
        refreshDisplay();
      } else if (e.key === 'Backspace') {
        soundEngine.playClick();
        input = input.slice(0, -1);
        refreshDisplay();
      } else if (e.key === 'Enter') {
        submit();
      }
    };
    this.scene.input.keyboard.on('keydown', this.keyHandler);
  }

  showPressureModal(puzzle, onSolve, onOverflow) {
    const { root, cx, cy } = this.createBase(puzzle.title, puzzle.subtitle, 740, 500);

    let pressures = [...puzzle.initial];
    let movesLeft = puzzle.maxMoves;
    let energyLeft = puzzle.energyBudget;
    let locked = false;

    const statsText = this.scene.add
      .text(cx, cy - 150, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8'
      })
      .setOrigin(0.5);
    root.add(statsText);

    const statusText = this.scene.add
      .text(cx, cy + 215, 'BALANCE ALL THREE CHAMBERS TO EXACT TARGETS', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5);
    root.add(statusText);

    const gaugeGfx = this.scene.add.graphics();
    root.add(gaugeGfx);

    const labels = ['CHAMBER A', 'CHAMBER B', 'CHAMBER C'];
    const valTexts = labels.map((lbl, i) => {
      const gx = cx - 180 + i * 180;
      root.add(
        this.scene.add
          .text(gx, cy - 115, lbl, { fontFamily: 'Courier New', fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0' })
          .setOrigin(0.5)
      );
      const t = this.scene.add
        .text(gx, cy + 45, '', { fontFamily: 'Courier New', fontSize: '13px', color: '#cbd5e1' })
        .setOrigin(0.5);
      root.add(t);
      return t;
    });

    const renderGauges = () => {
      gaugeGfx.clear();
      statsText.setText(`MOVES LEFT: ${movesLeft}   |   VALVE ENERGY: ${energyLeft} / ${puzzle.energyBudget}   |   LIMIT: ${puzzle.limit} F-Bar`);

      const barW = 46;
      const barH = 120;
      const baseY = cy + 24;

      for (let i = 0; i < 3; i++) {
        const gx = cx - 180 + i * 180;
        const val = pressures[i];
        const target = puzzle.target[i];
        const ratio = Math.max(0, Math.min(1, val / (puzzle.limit + 10)));
        const targetRatio = target / (puzzle.limit + 10);
        const limitRatio = puzzle.limit / (puzzle.limit + 10);

        // Tank background
        gaugeGfx.fillStyle(0x020617, 1);
        gaugeGfx.fillRect(gx - barW / 2, baseY - barH, barW, barH);
        gaugeGfx.lineStyle(2, 0x475569);
        gaugeGfx.strokeRect(gx - barW / 2, baseY - barH, barW, barH);

        // Fill
        const fillColor = val > puzzle.limit ? 0xef4444 : val === target ? 0x22c55e : 0xf97316;
        gaugeGfx.fillStyle(fillColor, 0.9);
        gaugeGfx.fillRect(gx - barW / 2 + 3, baseY - ratio * barH, barW - 6, ratio * barH);

        // Target line (cyan)
        const ty = baseY - targetRatio * barH;
        gaugeGfx.lineStyle(2, 0x38bdf8);
        gaugeGfx.lineBetween(gx - barW / 2 - 8, ty, gx + barW / 2 + 8, ty);

        // Limit redline
        const ly = baseY - limitRatio * barH;
        gaugeGfx.lineStyle(2, 0xef4444);
        gaugeGfx.lineBetween(gx - barW / 2 - 6, ly, gx + barW / 2 + 6, ly);

        valTexts[i].setText(`${val} / ${target} F-Bar`);
        valTexts[i].setColor(val === target ? '#4ade80' : val > puzzle.limit ? '#f87171' : '#e2e8f0');
      }
    };

    const resetState = () => {
      pressures = [...puzzle.initial];
      movesLeft = puzzle.maxMoves;
      energyLeft = puzzle.energyBudget;
      locked = false;
      statusText.setText('CHAMBERS RESET. APPLY VALVES CAREFULLY.').setColor('#fbbf24');
      renderGauges();
    };

    // Valve buttons
    puzzle.valves.forEach((v, idx) => {
      const bx = cx - 250 + idx * 125;
      const by = cy + 115;
      const dStr = v.deltas
        .map((d, i) => (d !== 0 ? `${d > 0 ? '+' : ''}${d}${'ABC'[i]}` : ''))
        .filter(Boolean)
        .join(' ');
      const btn = this.makeButton(bx, by, `${v.id}: ${v.name}\n${dStr} (${v.energy}E)`, 0x1e293b, () => {
        if (locked) return;
        if (movesLeft <= 0 || energyLeft < v.energy) {
          soundEngine.playError();
          statusText.setText('OUT OF MOVES OR ENERGY! CLICK RESET.').setColor('#f87171');
          return;
        }
        movesLeft--;
        energyLeft -= v.energy;
        pressures = pressures.map((p, i) => Math.max(0, p + v.deltas[i]));
        soundEngine.playSteam();
        renderGauges();

        if (pressures.some((p) => p > puzzle.limit)) {
          locked = true;
          soundEngine.playError();
          statusText.setText('OVERPRESSURE BLOWOUT! CLICK RESET TO RETRY.').setColor('#ef4444');
          if (onOverflow) onOverflow();
          return;
        }

        if (pressures.every((p, i) => p === puzzle.target[i])) {
          locked = true;
          statusText.setText('EQUILIBRIUM ACHIEVED! CHAMBERS STABILIZED!').setColor('#4ade80');
          soundEngine.playSuccess();
          this.scene.time.delayedCall(700, () => {
            this.close();
            onSolve();
          });
        } else if (movesLeft === 0) {
          locked = true;
          soundEngine.playError();
          statusText.setText('NO MOVES LEFT! CLICK RESET TO RETRY.').setColor('#f87171');
        }
      }, 116, 56, '11px');
      root.add(btn);
    });

    const resetBtn = this.makeButton(cx, cy + 175, 'RESET CHAMBERS', 0xb45309, () => {
      soundEngine.playClick();
      resetState();
    }, 180, 34);
    root.add(resetBtn);

    renderGauges();
  }

  showCipherModal(puzzle, onSolve, onFailAttempt) {
    const { root, cx, cy } = this.createBase(puzzle.title, puzzle.subtitle, 660, 480);

    const selectedOrder = [null, null, null, null];
    let pin = '';
    let attemptsLeft = puzzle.maxAttempts || 3;

    const statusText = this.scene.add
      .text(cx, cy + 195, `ATTEMPTS REMAINING: ${attemptsLeft}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5);
    root.add(statusText);

    // 4 Order Slots
    const slotTexts = [];
    for (let i = 0; i < 4; i++) {
      const sx = cx - 150 + i * 100;
      const sy = cy - 95;
      const box = this.scene.add
        .rectangle(sx, sy, 74, 74, 0x020617)
        .setStrokeStyle(2, 0x38bdf8)
        .setInteractive({ useHandCursor: true });
      root.add(box);
      root.add(
        this.scene.add
          .text(sx, sy - 48, `POS ${i + 1}`, { fontFamily: 'Courier New', fontSize: '12px', color: '#94a3b8' })
          .setOrigin(0.5)
      );
      const st = this.scene.add
        .text(sx, sy, '?', { fontFamily: 'Courier New', fontSize: '30px', color: '#475569' })
        .setOrigin(0.5);
      root.add(st);
      slotTexts.push(st);

      box.on('pointerdown', () => {
        soundEngine.playClick();
        selectedOrder[i] = null;
        st.setText('?').setColor('#475569');
      });
    }

    // Symbol Palette
    puzzle.symbols.forEach((sym, i) => {
      const bx = cx - 150 + i * 100;
      const by = cy - 10;
      const btn = this.makeButton(bx, by, sym, 0x312e81, () => {
        if (selectedOrder.includes(sym)) return;
        const emptyIdx = selectedOrder.indexOf(null);
        if (emptyIdx === -1) return;
        selectedOrder[emptyIdx] = sym;
        slotTexts[emptyIdx].setText(sym).setColor('#38bdf8');
      }, 74, 46, '24px');
      root.add(btn);
    });

    // 2-Digit PIN
    root.add(
      this.scene.add
        .text(cx - 120, cy + 68, 'VAULT PIN:', { fontFamily: 'Courier New', fontSize: '16px', fontStyle: 'bold', color: '#e2e8f0' })
        .setOrigin(0.5)
    );
    const pinText = this.scene.add
      .text(cx + 20, cy + 68, '_ _', {
        fontFamily: 'Courier New, monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: '#020617',
        padding: { x: 18, y: 6 }
      })
      .setOrigin(0.5);
    root.add(pinText);

    const refreshPin = () => {
      pinText.setText(pin.padEnd(2, '_').split('').join(' '));
    };

    // Mini digit row 0-9
    for (let d = 0; d <= 9; d++) {
      const bx = cx - 225 + d * 50;
      const by = cy + 120;
      const btn = this.makeButton(bx, by, String(d), 0x334155, () => {
        if (pin.length < 2) {
          pin += String(d);
          refreshPin();
        }
      }, 42, 36);
      root.add(btn);
    }

    const clearBtn = this.makeButton(cx - 120, cy + 162, 'CLEAR', 0x991b1b, () => {
      selectedOrder.fill(null);
      slotTexts.forEach((t) => t.setText('?').setColor('#475569'));
      pin = '';
      refreshPin();
    }, 120, 34);
    root.add(clearBtn);

    const unlockBtn = this.makeButton(cx + 80, cy + 162, 'UNLOCK VAULT', 0x16a34a, () => {
      if (selectedOrder.includes(null) || pin.length < 2) {
        soundEngine.playError();
        statusText.setText('FILL ALL 4 SYMBOL SLOTS & 2-DIGIT PIN!').setColor('#fbbf24');
        return;
      }
      const orderOk = selectedOrder.every((s, i) => s === puzzle.correctOrder[i]);
      const pinOk = pin === puzzle.correctPin;
      if (orderOk && pinOk) {
        soundEngine.playSuccess();
        statusText.setText('CIPHER ACCEPTED! VAULT UNLOCKED!').setColor('#4ade80');
        this.scene.time.delayedCall(600, () => {
          this.close();
          onSolve();
        });
      } else {
        attemptsLeft--;
        soundEngine.playError();
        if (onFailAttempt) onFailAttempt();
        if (attemptsLeft <= 0) {
          statusText.setText('CIPHER LOCKOUT! RESETTING...').setColor('#ef4444');
          this.scene.time.delayedCall(800, () => this.close());
        } else {
          statusText.setText(`INCORRECT SEQUENCE OR PIN! ATTEMPTS LEFT: ${attemptsLeft}`).setColor('#f87171');
        }
      }
    }, 180, 34);
    root.add(unlockBtn);
  }

  makeButton(x, y, label, bgColor, onClick, w = 200, h = 40, fontSize = '14px') {
    const container = this.scene.add.container(x, y);
    const rect = this.scene.add
      .rectangle(0, 0, w, h, bgColor)
      .setStrokeStyle(2, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const txt = this.scene.add
      .text(0, 0, label, {
        fontFamily: 'Courier New, monospace',
        fontSize,
        fontStyle: 'bold',
        color: '#f8fafc',
        align: 'center'
      })
      .setOrigin(0.5);

    rect.on('pointerover', () => rect.setStrokeStyle(2, 0x38bdf8));
    rect.on('pointerout', () => rect.setStrokeStyle(2, 0x64748b));
    rect.on('pointerdown', () => {
      soundEngine.playClick();
      onClick();
    });

    container.add([rect, txt]);
    return container;
  }
}
