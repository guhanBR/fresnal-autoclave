/**
 * Procedural Pixel-Art Texture Generator for FRESNAL AUTOCLAVE
 * Generates crisp 32x32 / 48x48 / 64x64 pixel-art sprites using Canvas2D.
 */

function makeCanvas(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  tex.refresh();
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function generateAllTextures(scene) {
  // 1. Floor tiles for each level theme (32x32)
  const themes = [
    { key: 'floor_1', base: '#121a24', grid: '#1b2636', accent: '#1f3347' },
    { key: 'floor_2', base: '#1c1512', grid: '#2b201b', accent: '#3d2a1e' },
    { key: 'floor_3', base: '#101424', grid: '#192038', accent: '#232d52' },
    { key: 'floor_4', base: '#0d1117', grid: '#171f2b', accent: '#163242' }
  ];

  themes.forEach((t) => {
    makeCanvas(scene, t.key, 32, 32, (ctx) => {
      px(ctx, 0, 0, 32, 32, t.base);
      px(ctx, 0, 0, 32, 1, t.grid);
      px(ctx, 0, 0, 1, 32, t.grid);
      px(ctx, 15, 0, 1, 32, t.grid);
      px(ctx, 0, 15, 32, 1, t.grid);
      // Rivets
      px(ctx, 3, 3, 2, 2, t.accent);
      px(ctx, 27, 3, 2, 2, t.accent);
      px(ctx, 3, 27, 2, 2, t.accent);
      px(ctx, 27, 27, 2, 2, t.accent);
    });
  });

  // 2. Wall tiles (32x32)
  const wallThemes = [
    { key: 'wall_1', main: '#243040', top: '#334459', dark: '#151d26', stripe: '#f59e0b' },
    { key: 'wall_2', main: '#382721', top: '#4d352d', dark: '#1f1512', stripe: '#f97316' },
    { key: 'wall_3', main: '#222845', top: '#313a63', dark: '#131729', stripe: '#38bdf8' },
    { key: 'wall_4', main: '#1e2631', top: '#2b3747', dark: '#0d1218', stripe: '#06b6d4' }
  ];

  wallThemes.forEach((w) => {
    makeCanvas(scene, w.key, 32, 32, (ctx) => {
      px(ctx, 0, 0, 32, 32, w.dark);
      px(ctx, 1, 1, 30, 26, w.main);
      px(ctx, 1, 1, 30, 4, w.top);
      // Hazard bottom trim
      for (let i = 0; i < 32; i += 8) {
        px(ctx, i, 27, 4, 4, w.stripe);
        px(ctx, i + 4, 27, 4, 4, '#111827');
      }
      // Vent slats
      px(ctx, 8, 10, 16, 2, w.dark);
      px(ctx, 8, 14, 16, 2, w.dark);
      px(ctx, 8, 18, 16, 2, w.dark);
    });
  });

  // 3. Player sprites (32x32): down, up, left, right x 2 frames
  const dirs = ['down', 'up', 'left', 'right'];
  dirs.forEach((dir) => {
    for (let f = 0; f < 2; f++) {
      makeCanvas(scene, `player_${dir}_${f}`, 32, 32, (ctx) => {
        const legOffset = f === 0 ? 0 : 2;
        // Shadow
        px(ctx, 8, 27, 16, 4, 'rgba(0,0,0,0.45)');
        // Boots
        px(ctx, 10, 24 - legOffset, 5, 5, '#1e293b');
        px(ctx, 17, 24 + (f === 0 ? 0 : -2), 5, 5, '#1e293b');
        // Suit torso (hazmat/engineer dark teal + orange trim)
        px(ctx, 9, 13, 14, 12, '#334155');
        px(ctx, 11, 15, 10, 8, '#0f172a');
        px(ctx, 13, 16, 6, 3, '#06b6d4'); // Chest core
        // Arms
        if (dir === 'left') {
          px(ctx, 12, 14, 5, 9, '#475569');
        } else if (dir === 'right') {
          px(ctx, 15, 14, 5, 9, '#475569');
        } else {
          px(ctx, 6, 14 + (f === 0 ? 0 : 1), 3, 9, '#475569');
          px(ctx, 23, 14 + (f === 0 ? 1 : 0), 3, 9, '#475569');
        }
        // Helmet
        px(ctx, 9, 4, 14, 10, '#cbd5e1');
        px(ctx, 10, 3, 12, 2, '#94a3b8');
        // Visor
        if (dir === 'down') {
          px(ctx, 11, 7, 10, 5, '#0284c7');
          px(ctx, 12, 8, 8, 2, '#38bdf8');
        } else if (dir === 'up') {
          px(ctx, 11, 6, 10, 4, '#64748b'); // Back pack/vent
        } else if (dir === 'left') {
          px(ctx, 9, 7, 7, 5, '#0284c7');
          px(ctx, 10, 8, 4, 2, '#38bdf8');
        } else if (dir === 'right') {
          px(ctx, 16, 7, 7, 5, '#0284c7');
          px(ctx, 18, 8, 4, 2, '#38bdf8');
        }
      });
    }
  });

  // 4. Clue Terminal (32x32)
  makeCanvas(scene, 'terminal', 32, 32, (ctx) => {
    px(ctx, 5, 4, 22, 26, '#1e293b');
    px(ctx, 7, 6, 18, 12, '#0284c7');
    px(ctx, 9, 8, 14, 8, '#0ea5e9');
    px(ctx, 10, 10, 10, 2, '#e0f2fe');
    px(ctx, 10, 13, 7, 2, '#bae6fd');
    px(ctx, 23, 6, 2, 2, '#4ade80'); // Power LED
    // Keyboard
    px(ctx, 7, 20, 18, 6, '#334155');
    px(ctx, 9, 22, 14, 2, '#64748b');
  });

  // 5. Pipe Console (32x32)
  makeCanvas(scene, 'pipe_console', 32, 32, (ctx) => {
    px(ctx, 3, 4, 26, 24, '#334155');
    px(ctx, 5, 6, 22, 20, '#1e293b');
    // Pipe cross motif
    px(ctx, 13, 6, 6, 20, '#64748b');
    px(ctx, 5, 13, 22, 6, '#64748b');
    px(ctx, 12, 12, 8, 8, '#0ea5e9');
    px(ctx, 14, 14, 4, 4, '#38bdf8');
  });

  // 6. Pressure Gauge Unit (32x32)
  makeCanvas(scene, 'pressure_unit', 32, 32, (ctx) => {
    px(ctx, 4, 3, 24, 26, '#3f2e26');
    px(ctx, 6, 5, 20, 22, '#1e293b');
    // Dial
    px(ctx, 9, 7, 14, 14, '#0f172a');
    px(ctx, 11, 9, 10, 10, '#f97316');
    px(ctx, 15, 11, 2, 6, '#fef08a');
    // Valve wheel
    px(ctx, 10, 22, 12, 4, '#ef4444');
  });

  // 7. Wall/Floor Switch (Off / On)
  makeCanvas(scene, 'switch_off', 32, 32, (ctx) => {
    px(ctx, 7, 7, 18, 18, '#1e293b');
    px(ctx, 9, 9, 14, 14, '#334155');
    px(ctx, 11, 11, 10, 10, '#ea580c');
    px(ctx, 13, 13, 6, 6, '#fb923c');
  });

  makeCanvas(scene, 'switch_on', 32, 32, (ctx) => {
    px(ctx, 7, 7, 18, 18, '#1e293b');
    px(ctx, 9, 9, 14, 14, '#334155');
    px(ctx, 11, 11, 10, 10, '#16a34a');
    px(ctx, 13, 13, 6, 6, '#4ade80');
  });

  // 8. Access Keycard (24x24)
  makeCanvas(scene, 'keycard', 24, 24, (ctx) => {
    px(ctx, 3, 6, 18, 12, '#eab308');
    px(ctx, 5, 8, 14, 8, '#fef08a');
    px(ctx, 6, 10, 4, 4, '#0284c7');
    px(ctx, 12, 10, 5, 2, '#ca8a04');
    px(ctx, 12, 13, 5, 2, '#ca8a04');
  });

  // 9. Security Door (64x32) Locked & Unlocked
  makeCanvas(scene, 'door_locked', 64, 32, (ctx) => {
    px(ctx, 0, 0, 64, 32, '#1e293b');
    px(ctx, 4, 4, 56, 24, '#0f172a');
    px(ctx, 8, 12, 48, 8, '#ef4444');
    px(ctx, 8, 14, 48, 4, '#fca5a5');
    px(ctx, 28, 6, 8, 20, '#334155');
    px(ctx, 30, 12, 4, 8, '#f97316');
  });

  makeCanvas(scene, 'door_unlocked', 64, 32, (ctx) => {
    px(ctx, 0, 0, 8, 32, '#334155');
    px(ctx, 56, 0, 8, 32, '#334155');
    px(ctx, 8, 2, 48, 4, '#22c55e');
    px(ctx, 8, 26, 48, 4, '#15803d');
  });

  // 10. Symbol Pedestal (32x32)
  makeCanvas(scene, 'symbol_pedestal', 32, 32, (ctx) => {
    px(ctx, 5, 6, 22, 22, '#1e1b4b');
    px(ctx, 7, 8, 18, 18, '#312e81');
    px(ctx, 10, 11, 12, 12, '#4338ca');
    px(ctx, 13, 14, 6, 6, '#38bdf8');
  });

  // 11. Master Autoclave Core (64x64)
  makeCanvas(scene, 'autoclave_core', 64, 64, (ctx) => {
    px(ctx, 6, 6, 52, 52, '#1e293b');
    px(ctx, 10, 10, 44, 44, '#0f172a');
    // Glowing outer ring
    px(ctx, 14, 14, 36, 36, '#0369a1');
    px(ctx, 18, 18, 28, 28, '#0284c7');
    px(ctx, 22, 22, 20, 20, '#38bdf8');
    px(ctx, 26, 26, 12, 12, '#e0f2fe');
    // Corner bolts
    px(ctx, 8, 8, 4, 4, '#f59e0b');
    px(ctx, 52, 8, 4, 4, '#f59e0b');
    px(ctx, 8, 52, 4, 4, '#f59e0b');
    px(ctx, 52, 52, 4, 4, '#f59e0b');
  });

  // 12. Crate / Obstacle (32x32)
  makeCanvas(scene, 'crate', 32, 32, (ctx) => {
    px(ctx, 2, 2, 28, 28, '#334155');
    px(ctx, 4, 4, 24, 24, '#475569');
    px(ctx, 6, 6, 20, 20, '#334155');
    px(ctx, 6, 15, 20, 2, '#64748b');
    px(ctx, 15, 6, 2, 20, '#64748b');
  });

  // 13. Steam Vent (32x32)
  makeCanvas(scene, 'steam_vent', 32, 32, (ctx) => {
    px(ctx, 4, 4, 24, 24, '#1e293b');
    for (let y = 8; y <= 20; y += 6) {
      px(ctx, 7, y, 18, 3, '#0f172a');
    }
  });

  // 14. Steam particle (12x12)
  makeCanvas(scene, 'steam_puff', 12, 12, (ctx) => {
    px(ctx, 3, 2, 6, 8, 'rgba(203, 213, 225, 0.55)');
    px(ctx, 2, 4, 8, 4, 'rgba(226, 232, 240, 0.6)');
  });
}
