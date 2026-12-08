/**
 * FRESNAL AUTOCLAVE – LOGIC & HARD
 * Complete level layouts, puzzles, clues, progressive hints, and pure validation helpers.
 */

// Pipe connection directions: [Top, Right, Bottom, Left]
export const PIPE_DIRS = ['TOP', 'RIGHT', 'BOTTOM', 'LEFT'];

const BASE_PIPES = {
  straight: [1, 0, 1, 0],
  corner: [1, 1, 0, 0],
  tee: [1, 1, 1, 0],
  cross: [1, 1, 1, 1],
  source: [0, 1, 0, 0],
  sink: [0, 0, 0, 1],
  blocked: [0, 0, 0, 0]
};

export function rotateConnections(base, rot) {
  const r = ((rot % 4) + 4) % 4;
  if (r === 0) return [...base];
  const out = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    out[(i + r) % 4] = base[i];
  }
  return out;
}

export function getPipeConnections(cell) {
  if (!cell) return [0, 0, 0, 0];
  if (cell.customConn) return rotateConnections(cell.customConn, cell.rot || 0);
  const base = BASE_PIPES[cell.type] || [0, 0, 0, 0];
  return rotateConnections(base, cell.rot || 0);
}

/**
 * Evaluates pipe network using BFS from all source cells.
 * Returns { powered: Set<"r,c">, sinksReached: number, totalSinks: number, solved: boolean }
 */
export function evaluatePipeFlow(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const powered = new Set();
  const queue = [];
  let totalSinks = 0;
  let sinksReached = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].type === 'source') {
        powered.add(`${r},${c}`);
        queue.push([r, c]);
      } else if (grid[r][c].type === 'sink') {
        totalSinks++;
      }
    }
  }

  const dirs = [
    [-1, 0, 0, 2], // Top -> neighbor's Bottom
    [0, 1, 1, 3],  // Right -> neighbor's Left
    [1, 0, 2, 0],  // Bottom -> neighbor's Top
    [0, -1, 3, 1]  // Left -> neighbor's Right
  ];

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    const conn = getPipeConnections(grid[r][c]);
    for (const [dr, dc, mySide, theirSide] of dirs) {
      if (!conn[mySide]) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const key = `${nr},${nc}`;
      if (powered.has(key)) continue;
      const neighborConn = getPipeConnections(grid[nr][nc]);
      if (neighborConn[theirSide]) {
        powered.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  // Check required waypoints (e.g. sensor nodes)
  let allRequiredHit = true;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (cell.type === 'sink' && powered.has(`${r},${c}`)) {
        sinksReached++;
      }
      if (cell.required && !powered.has(`${r},${c}`)) {
        allRequiredHit = false;
      }
    }
  }

  return {
    powered,
    sinksReached,
    totalSinks,
    solved: sinksReached === totalSinks && totalSinks > 0 && allRequiredHit
  };
}

export const LEVELS = {
  1: {
    id: 1,
    name: 'THE INITIAL CHAMBER',
    subtitle: 'Chamber 01 — Steam Intake & Switch Calibration',
    difficulty: 'Easy – Medium',
    difficultyColor: '#38bdf8',
    startEnergy: 100,
    playerStart: { x: 3, y: 12 },
    // 30 cols x 16 rows
    walls: [
      // Outer border
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 15 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 29, y: y + 1 })),
      // Inner partition separating top Core Room (y=1..4) with door at x=14..15, y=5
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 1, y: 5 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 16, y: 5 })),
      // Storage divider on bottom-right
      { x: 22, y: 10 }, { x: 22, y: 11 }, { x: 22, y: 12 }, { x: 22, y: 13 },
      // Lab pillars
      { x: 9, y: 9 }, { x: 9, y: 10 },
      { x: 18, y: 9 }, { x: 18, y: 10 }
    ],
    crates: [
      { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 26, y: 13 }, { x: 27, y: 12 }
    ],
    vents: [
      { x: 5, y: 2 }, { x: 24, y: 2 }, { x: 6, y: 13 }, { x: 14, y: 8 }
    ],
    objects: [
      {
        id: 'l1_clue_1',
        type: 'terminal',
        x: 4,
        y: 9,
        label: 'Clue Terminal A',
        title: 'LOG 01: THERMAL SWITCH ORDER',
        text: [
          'CHAMBER 01 CALIBRATION NOTE:',
          'The three wall switches must be armed in ASCENDING order of their Thermal Rating:',
          '• ALPHA = 140°F_x',
          '• BETA  = 95°F_x',
          '• GAMMA = 210°F_x',
          '',
          'Arming them out of order triggers a short circuit.'
        ]
      },
      {
        id: 'l1_clue_2',
        type: 'terminal',
        x: 15,
        y: 12,
        label: 'Clue Terminal B',
        title: 'LOG 02: SEAL CODE EQUATION',
        text: [
          'CHAMBER 01 DOOR SEAL (3 DIGITS):',
          '1. Digit 1 is exactly HALF of Digit 3.',
          '2. Digit 2 equals Digit 1 + 5.',
          '3. The sum of all three digits is 13.',
          '',
          'Enter this 3-digit code at the Chamber Door Terminal.'
        ]
      },
      {
        id: 'l1_key',
        type: 'keycard',
        x: 27,
        y: 13,
        label: 'Junction Keycard',
        itemName: 'Junction Keycard'
      },
      {
        id: 'l1_pipe_box',
        type: 'pipe_console',
        x: 6,
        y: 7,
        label: 'Steam Pipe Manifold',
        requiresKey: 'l1_key',
        puzzleId: 'l1_pipes'
      },
      {
        id: 'l1_sw_alpha',
        type: 'switch',
        x: 11,
        y: 7,
        label: 'Switch ALPHA (140°)',
        switchGroup: 'l1_switches',
        switchId: 'ALPHA'
      },
      {
        id: 'l1_sw_beta',
        type: 'switch',
        x: 15,
        y: 7,
        label: 'Switch BETA (95°)',
        switchGroup: 'l1_switches',
        switchId: 'BETA'
      },
      {
        id: 'l1_sw_gamma',
        type: 'switch',
        x: 20,
        y: 7,
        label: 'Switch GAMMA (210°)',
        switchGroup: 'l1_switches',
        switchId: 'GAMMA'
      },
      {
        id: 'l1_door',
        type: 'door',
        x: 14,
        y: 5,
        label: 'Chamber 01 Security Door',
        puzzleId: 'l1_door_code'
      },
      {
        id: 'l1_core',
        type: 'autoclave_core',
        x: 14,
        y: 2,
        label: 'Chamber 01 Autoclave Core'
      }
    ],
    switchGroups: {
      l1_switches: {
        order: ['BETA', 'ALPHA', 'GAMMA'],
        rewardFlag: 'switchesSolved'
      }
    },
    puzzles: {
      l1_pipes: {
        kind: 'pipes',
        title: 'STEAM PIPE ROUTING — CHAMBER 01',
        subtitle: 'Rotate pipes to route steam from INTAKE (left) through the SENSOR (cyan) to MANIFOLD (right).',
        grid: [
          [
            { type: 'source', rot: 0, fixed: true },
            { type: 'corner', rot: 0 },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'corner', rot: 1 }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'straight', rot: 1 },
            { type: 'corner', rot: 2 },
            { type: 'straight', rot: 1 }
          ],
          [
            { type: 'corner', rot: 1 },
            { type: 'tee', rot: 0, required: true },
            { type: 'corner', rot: 0 },
            { type: 'corner', rot: 3 }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'corner', rot: 0 },
            { type: 'sink', rot: 0, fixed: true }
          ]
        ]
      },
      l1_door_code: {
        kind: 'code',
        title: 'CHAMBER 01 DOOR SEAL',
        subtitle: 'Requires Steam Pipes & Switch Sequence active. Enter the 3-digit Seal Code.',
        requiresFlags: ['pipesSolved', 'switchesSolved'],
        codeLength: 3,
        answer: '274',
        maxAttempts: 5
      }
    },
    hints: [
      'Explore the lab first! Read Clue Terminal A and B, and grab the golden Keycard in the bottom-right storage area.',
      'For the 3 switches: 95 < 140 < 210, so activate BETA first, then ALPHA, then GAMMA.',
      'For the Pipe Manifold: connect (0,0)->(0,1)->(1,1)->(2,1) [Sensor]->(2,2)->(3,2)->(3,3).',
      'For the Door Seal Code: Digit 1 = 2, Digit 2 = 2+5 = 7, Digit 3 = 4 (sum 2+7+4 = 13). Code is 274.'
    ]
  },

  2: {
    id: 2,
    name: 'PRESSURE CONTROL CHALLENGE',
    subtitle: 'Chamber 02 — Tri-Chamber Equilibrium',
    difficulty: 'Hard',
    difficultyColor: '#f97316',
    startEnergy: 80,
    playerStart: { x: 4, y: 12 },
    walls: [
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 15 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 29, y: y + 1 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 1, y: 5 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 16, y: 5 })),
      { x: 10, y: 8 }, { x: 10, y: 9 }, { x: 10, y: 10 },
      { x: 19, y: 8 }, { x: 19, y: 9 }, { x: 19, y: 10 }
    ],
    crates: [
      { x: 2, y: 13 }, { x: 27, y: 13 }, { x: 27, y: 7 }
    ],
    vents: [
      { x: 4, y: 2 }, { x: 25, y: 2 }, { x: 15, y: 13 }, { x: 6, y: 7 }
    ],
    objects: [
      {
        id: 'l2_clue_1',
        type: 'terminal',
        x: 4,
        y: 8,
        label: 'Pressure Log A',
        title: 'BOILER SPEC: TARGET EQUILIBRIUM',
        text: [
          'FICTIONAL PRESSURE TARGETS (F-Bar):',
          '• Chamber A Target: 50 F-Bar',
          '• Chamber B Target: 45 F-Bar',
          '• Chamber C Target: 60 F-Bar',
          '• CRITICAL LIMIT: Never exceed 70 F-Bar in any chamber!',
          '• Max Moves: 7 | Energy Budget: 80'
        ]
      },
      {
        id: 'l2_clue_2',
        type: 'terminal',
        x: 25,
        y: 8,
        label: 'Math Console B',
        title: 'MULTIPLIER OVERRIDE CODE',
        text: [
          'BEFORE BALANCING CHAMBERS, UNLOCK THE VALVE PANEL:',
          'Solve the 3-number Valve Ratio:',
          '• X + Y = 14',
          '• Y - Z = 4',
          '• X * Z = 24, where Z is an even number > 2.',
          '',
          'Enter X, Y, Z as a 3-digit code (no spaces) at the Valve Lock.'
        ]
      },
      {
        id: 'l2_valve_lock',
        type: 'switch',
        x: 15,
        y: 11,
        label: 'Valve Multiplier Lock',
        puzzleId: 'l2_math_lock'
      },
      {
        id: 'l2_pressure_panel',
        type: 'pressure_unit',
        x: 15,
        y: 8,
        label: 'Tri-Chamber Pressure Console',
        requiresFlag: 'mathSolved',
        puzzleId: 'l2_pressure'
      },
      {
        id: 'l2_door',
        type: 'door',
        x: 14,
        y: 5,
        label: 'Chamber 02 Security Door',
        requiresFlag: 'pressureSolved'
      },
      {
        id: 'l2_core',
        type: 'autoclave_core',
        x: 14,
        y: 2,
        label: 'Chamber 02 Autoclave Core'
      }
    ],
    puzzles: {
      l2_math_lock: {
        kind: 'code',
        title: 'VALVE MULTIPLIER LOCK',
        subtitle: 'Enter the 3-digit ratio XYZ derived from Math Console B.',
        codeLength: 3,
        answer: '684',
        maxAttempts: 5
      },
      l2_pressure: {
        kind: 'pressure',
        title: 'TRI-CHAMBER PRESSURE BALANCING',
        subtitle: 'Reach Target (A:50, B:45, C:60) in <= 7 moves without exceeding 70 F-Bar.',
        initial: [25, 25, 20],
        target: [50, 45, 60],
        limit: 70,
        maxMoves: 7,
        energyBudget: 80,
        valves: [
          { id: 'V1', name: 'Pump A+B', deltas: [20, 15, 0], energy: 15 },
          { id: 'V2', name: 'Pump B+C', deltas: [0, 10, 25], energy: 15 },
          { id: 'V3', name: 'Shift A→C', deltas: [-15, 0, 15], energy: 10 },
          { id: 'V4', name: 'Shift C→B', deltas: [0, 15, -15], energy: 10 },
          { id: 'V5', name: 'Purge B', deltas: [0, -20, 0], energy: 5 }
        ]
      }
    },
    hints: [
      'First read Pressure Log A and Math Console B to get the multiplier code and target values.',
      'For the Valve Multiplier Lock: Z=4 (even > 2), X=24/4=6, Y=14-6=8. Code is 684.',
      'For Pressure Balancing: Start by using V1 (Pump A+B) twice to raise A to 65 and B to 55.',
      'Exact 5-move solution: V1 -> V1 -> V5 (Purge B) -> V2 (Pump B+C) -> V3 (Shift A->C).'
    ]
  },

  3: {
    id: 3,
    name: 'THE HIDDEN STERILIZATION CODE',
    subtitle: 'Chamber 03 — Cryptic Symbols & Parity Deduction',
    difficulty: 'Very Hard',
    difficultyColor: '#a855f7',
    startEnergy: 100,
    playerStart: { x: 14, y: 13 },
    walls: [
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 15 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 29, y: y + 1 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 1, y: 5 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 16, y: 5 })),
      // Corner alcoves for symbols
      { x: 6, y: 7 }, { x: 6, y: 8 }, { x: 6, y: 9 },
      { x: 23, y: 7 }, { x: 23, y: 8 }, { x: 23, y: 9 },
      { x: 11, y: 11 }, { x: 18, y: 11 }
    ],
    crates: [
      { x: 2, y: 11 }, { x: 27, y: 11 }, { x: 10, y: 7 }, { x: 19, y: 7 }
    ],
    vents: [
      { x: 4, y: 2 }, { x: 25, y: 2 }, { x: 8, y: 13 }, { x: 21, y: 13 }
    ],
    objects: [
      {
        id: 'l3_sym_1',
        type: 'symbol_pedestal',
        x: 3,
        y: 7,
        label: 'Pedestal: FLUX (◈)',
        symbol: '◈',
        symbolName: 'FLUX',
        clueText: 'SYMBOL DISCOVERED: ◈ (FLUX). Note: Terminal 4 suffers from parity corruption — do NOT trust it!'
      },
      {
        id: 'l3_sym_2',
        type: 'symbol_pedestal',
        x: 26,
        y: 7,
        label: 'Pedestal: PRISM (△)',
        symbol: '△',
        symbolName: 'PRISM',
        clueText: 'SYMBOL DISCOVERED: △ (PRISM). Verified Log: △ has Resonance Value = 7.'
      },
      {
        id: 'l3_sym_3',
        type: 'symbol_pedestal',
        x: 3,
        y: 13,
        label: 'Pedestal: CORE (◎)',
        symbol: '◎',
        symbolName: 'CORE',
        clueText: 'SYMBOL DISCOVERED: ◎ (CORE). Verified Log: ◎ is higher than △ (7), but lower than ⌘.'
      },
      {
        id: 'l3_sym_4',
        type: 'symbol_pedestal',
        x: 26,
        y: 13,
        label: 'Pedestal: HELIX (⌘)',
        symbol: '⌘',
        symbolName: 'HELIX',
        clueText: 'SYMBOL DISCOVERED: ⌘ (HELIX). Verified Log: Order symbols by ASCENDING Resonance Value.'
      },
      {
        id: 'l3_clue_seq',
        type: 'terminal',
        x: 14,
        y: 9,
        label: 'Sequence Terminal 1',
        title: 'VERIFIED LOG: RESONANCE SERIES',
        text: [
          'The 4 chambers follow a 2nd-order sequence:',
          '  4,  7,  12,  19,  [PIN]',
          '(Differences increase by +2 each step: +3, +5, +7, ...)',
          '',
          'The first 4 numbers are the Resonance Values of the 4 symbols.',
          'The 5th number [PIN] is the 2-digit Vault PIN.'
        ]
      },
      {
        id: 'l3_clue_corrupt',
        type: 'terminal',
        x: 20,
        y: 9,
        label: 'Terminal 4 (Corrupted)',
        title: 'WARNING: PARITY ERROR DETECTED',
        text: [
          'DATA CORRUPTED — UNVERIFIED:',
          '"◎ is 4 and ◈ is 19. Reverse the sequence!"',
          '',
          '(Check the Pedestal logs to verify which terminals are trustworthy.)'
        ]
      },
      {
        id: 'l3_door',
        type: 'door',
        x: 14,
        y: 5,
        label: 'Chamber 03 Vault Lock',
        puzzleId: 'l3_cipher'
      },
      {
        id: 'l3_core',
        type: 'autoclave_core',
        x: 14,
        y: 2,
        label: 'Chamber 03 Autoclave Core'
      }
    ],
    puzzles: {
      l3_cipher: {
        kind: 'cipher',
        title: 'STERILIZATION VAULT CIPHER',
        subtitle: 'Arrange the 4 Symbols in ascending Resonance order & enter the 2-digit Vault PIN.',
        symbols: ['◈', '△', '◎', '⌘'],
        correctOrder: ['◈', '△', '◎', '⌘'],
        correctPin: '28',
        maxAttempts: 3
      }
    },
    hints: [
      'Visit all 4 Symbol Pedestals in the corners of the room and read Sequence Terminal 1.',
      'Ignore Terminal 4 — the FLUX pedestal explicitly warns that Terminal 4 is corrupted!',
      'Sequence: 4 (+3)-> 7 (+5)-> 12 (+7)-> 19 (+9)-> 28. So the 2-digit Vault PIN is 28.',
      'Resonances: ◈=4, △=7, ◎=12, ⌘=19. Ascending order: ◈ -> △ -> ◎ -> ⌘ with PIN 28.'
    ]
  },

  4: {
    id: 4,
    name: 'THE MASTER AUTOCLAVE',
    subtitle: 'Chamber 04 — Master Multi-Stage Reactivation',
    difficulty: 'EXTREME – EXPERT',
    difficultyColor: '#ef4444',
    startEnergy: 120,
    playerStart: { x: 14, y: 13 },
    walls: [
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 30 }, (_, x) => ({ x, y: 15 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 14 }, (_, y) => ({ x: 29, y: y + 1 })),
      // Top Master Core chamber wall with door at x=14..15, y=5
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 1, y: 5 })),
      ...Array.from({ length: 13 }, (_, i) => ({ x: i + 16, y: 5 })),
      // Wing dividers (West Wing, Central, East Wing)
      { x: 9, y: 6 }, { x: 9, y: 7 }, { x: 9, y: 8 }, { x: 9, y: 12 }, { x: 9, y: 13 }, { x: 9, y: 14 },
      { x: 20, y: 6 }, { x: 20, y: 7 }, { x: 20, y: 8 }, { x: 20, y: 12 }, { x: 20, y: 13 }, { x: 20, y: 14 }
    ],
    crates: [
      { x: 2, y: 13 }, { x: 27, y: 13 }, { x: 12, y: 7 }, { x: 17, y: 7 }
    ],
    vents: [
      { x: 4, y: 2 }, { x: 25, y: 2 }, { x: 5, y: 10 }, { x: 24, y: 10 }
    ],
    objects: [
      {
        id: 'l4_clue_master',
        type: 'terminal',
        x: 14,
        y: 10,
        label: 'Master Blueprint Terminal',
        title: 'MASTER AUTOCLAVE REACTIVATION PROTOCOL',
        text: [
          'FOUR STAGES TO REACTIVATE THE FRESNAL AUTOCLAVE:',
          '1. WEST WING: Route Dual-Intake Steam Pipes to BOTH Core Sinks.',
          '2. EAST WING: Balance Master Pressures to (60, 50, 70) within 7 moves.',
          '3. CIPHER LOCK: Order [⌘, ◈, ◎, △] by descending Prime Index (11, 7, 5, 3) & PIN.',
          '   • Clue: △=3, ◈=7, ◎=5, ⌘=11. PIN = Sum of all four indices!',
          '4. REACTOR SWITCHES: Arm S1..S4 in order: S3 -> S1 -> S4 -> S2.'
        ]
      },
      {
        id: 'l4_pipe_box',
        type: 'pipe_console',
        x: 4,
        y: 8,
        label: 'Stage 1: Master Pipe Matrix',
        puzzleId: 'l4_pipes'
      },
      {
        id: 'l4_pressure_panel',
        type: 'pressure_unit',
        x: 25,
        y: 8,
        label: 'Stage 2: Master Pressure Core',
        requiresFlag: 'pipesSolved',
        puzzleId: 'l4_pressure'
      },
      {
        id: 'l4_cipher_console',
        type: 'symbol_pedestal',
        x: 14,
        y: 7,
        label: 'Stage 3: Master Security Cipher',
        requiresFlag: 'pressureSolved',
        puzzleId: 'l4_cipher'
      },
      // 4 Reactor Switches unlocked after Stage 3
      {
        id: 'l4_sw_1',
        type: 'switch',
        x: 3,
        y: 12,
        label: 'Reactor Switch S1',
        switchGroup: 'l4_switches',
        switchId: 'S1',
        requiresFlag: 'cipherSolved'
      },
      {
        id: 'l4_sw_2',
        type: 'switch',
        x: 6,
        y: 12,
        label: 'Reactor Switch S2',
        switchGroup: 'l4_switches',
        switchId: 'S2',
        requiresFlag: 'cipherSolved'
      },
      {
        id: 'l4_sw_3',
        type: 'switch',
        x: 23,
        y: 12,
        label: 'Reactor Switch S3',
        switchGroup: 'l4_switches',
        switchId: 'S3',
        requiresFlag: 'cipherSolved'
      },
      {
        id: 'l4_sw_4',
        type: 'switch',
        x: 26,
        y: 12,
        label: 'Reactor Switch S4',
        switchGroup: 'l4_switches',
        switchId: 'S4',
        requiresFlag: 'cipherSolved'
      },
      {
        id: 'l4_door',
        type: 'door',
        x: 14,
        y: 5,
        label: 'Master Autoclave Gate',
        requiresFlag: 'switchesSolved'
      },
      {
        id: 'l4_core',
        type: 'autoclave_core',
        x: 14,
        y: 2,
        label: 'MASTER FRESNAL AUTOCLAVE'
      }
    ],
    switchGroups: {
      l4_switches: {
        order: ['S3', 'S1', 'S4', 'S2'],
        rewardFlag: 'switchesSolved'
      }
    },
    puzzles: {
      l4_pipes: {
        kind: 'pipes',
        title: 'STAGE 1: MASTER DUAL-SINK PIPE MATRIX',
        subtitle: 'Route steam from INTAKE (0,0) to BOTH Sinks at (1,4) and (4,4) via the Sensor (2,2).',
        grid: [
          [
            { type: 'source', rot: 0, fixed: true },
            { type: 'straight', rot: 0 },
            { type: 'corner', rot: 0 },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'tee', rot: 1 },
            { type: 'straight', rot: 0 },
            { type: 'sink', rot: 0, fixed: true }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'straight', rot: 1, required: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'corner', rot: 1 },
            { type: 'straight', rot: 0 },
            { type: 'corner', rot: 0 }
          ],
          [
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'blocked', rot: 0, fixed: true },
            { type: 'sink', rot: 0, fixed: true, customConn: [1, 0, 0, 0] }
          ]
        ]
      },
      l4_pressure: {
        kind: 'pressure',
        title: 'STAGE 2: MASTER PRESSURE EQUILIBRIUM',
        subtitle: 'Reach Target (A:60, B:50, C:70) in <= 7 moves without exceeding 80 F-Bar.',
        initial: [30, 30, 25],
        target: [60, 50, 70],
        limit: 80,
        maxMoves: 7,
        energyBudget: 120,
        valves: [
          { id: 'V1', name: 'Inject A+B', deltas: [25, 15, 0], energy: 20 },
          { id: 'V2', name: 'Inject B+C', deltas: [0, 15, 25], energy: 20 },
          { id: 'V3', name: 'Transfer A→C', deltas: [-20, 0, 20], energy: 15 },
          { id: 'V4', name: 'Vent B', deltas: [0, -25, 0], energy: 10 },
          { id: 'V5', name: 'Boost A+C', deltas: [15, 0, 15], energy: 20 }
        ]
      },
      l4_cipher: {
        kind: 'cipher',
        title: 'STAGE 3: MASTER SECURITY CIPHER',
        subtitle: 'Order symbols by DESCENDING Prime Index (11, 7, 5, 3) & enter PIN (sum of indices).',
        symbols: ['◈', '△', '◎', '⌘'],
        correctOrder: ['⌘', '◈', '◎', '△'],
        correctPin: '26',
        maxAttempts: 3
      }
    },
    hints: [
      'Complete the 4 stages in order: West Pipe Matrix -> East Pressure Core -> Central Cipher -> 4 Reactor Switches.',
      'Stage 1 Pipes: Split at (1,2) T-junction: one branch goes right to (1,4), the other goes down through Sensor (2,2) to (3,2)->(3,3)->(3,4)->(4,4).',
      'Stage 2 Pressure: Start (30,30,25) -> V1 -> V1 -> V4 (Vent B) -> V2 -> V3 (Transfer A->C).',
      'Stage 3 Cipher: Descending order is ⌘ (11) -> ◈ (7) -> ◎ (5) -> △ (3), PIN = 11+7+5+3 = 26. Stage 4 Switches: S3 -> S1 -> S4 -> S2.'
    ]
  }
};
