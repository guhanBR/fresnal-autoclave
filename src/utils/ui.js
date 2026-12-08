import { soundEngine } from './audio.js';

export function createIndustrialButton(scene, x, y, label, onClick, opts = {}) {
  const w = opts.width || 280;
  const h = opts.height || 46;
  const bg = opts.bgColor ?? 0x1e293b;
  const hoverBg = opts.hoverColor ?? 0x0c4a6e;
  const border = opts.borderColor ?? 0x0ea5e9;
  const fontSize = opts.fontSize || '17px';
  const textColor = opts.textColor || '#f8fafc';

  const container = scene.add.container(x, y);
  const rect = scene.add
    .rectangle(0, 0, w, h, bg)
    .setStrokeStyle(2, border)
    .setInteractive({ useHandCursor: true });

  const txt = scene.add
    .text(0, 0, label, {
      fontFamily: 'Courier New, monospace',
      fontSize,
      fontStyle: 'bold',
      color: textColor,
      align: 'center'
    })
    .setOrigin(0.5);

  rect.on('pointerover', () => {
    rect.setFillStyle(hoverBg);
    rect.setStrokeStyle(2, 0x38bdf8);
    container.setScale(1.02);
  });
  rect.on('pointerout', () => {
    rect.setFillStyle(bg);
    rect.setStrokeStyle(2, border);
    container.setScale(1);
  });
  rect.on('pointerdown', () => {
    soundEngine.playClick();
    onClick();
  });

  container.add([rect, txt]);
  return { container, rect, txt };
}

export function drawTechGrid(scene, accentColor = 0x0ea5e9) {
  const g = scene.add.graphics();
  g.lineStyle(1, 0x1e293b, 0.65);
  for (let x = 0; x <= 960; x += 32) {
    g.lineBetween(x, 0, x, 640);
  }
  for (let y = 0; y <= 640; y += 32) {
    g.lineBetween(0, y, 960, y);
  }
  g.lineStyle(2, accentColor, 0.25);
  g.strokeRect(14, 14, 932, 612);
  return g;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
