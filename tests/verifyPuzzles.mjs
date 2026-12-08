import assert from 'node:assert/strict';
import { LEVELS, PIPE_DIRS, evaluatePipeFlow, rotateConnections } from '../src/puzzles/puzzleData.js';

function cloneGrid(grid) {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

function solvePressure(puzzle) {
  const queue = [{ state: [...puzzle.initial], moves: [], energy: 0 }];
  const visited = new Set([puzzle.initial.join(',') + '|0']);

  while (queue.length > 0) {
    const { state, moves, energy } = queue.shift();
    if (
      state[0] === puzzle.target[0] &&
      state[1] === puzzle.target[1] &&
      state[2] === puzzle.target[2]
    ) {
      return { solved: true, moves, energy };
    }
    if (moves.length >= puzzle.maxMoves) continue;

    for (const v of puzzle.valves) {
      const nextEnergy = energy + v.energy;
      if (nextEnergy > puzzle.energyBudget) continue;
      const next = [
        state[0] + v.deltas[0],
        state[1] + v.deltas[1],
        state[2] + v.deltas[2]
      ];
      if (next.some((val) => val < 0 || val > puzzle.limit)) continue;
      const key = `${next.join(',')}|${moves.length + 1}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ state: next, moves: [...moves, v.id], energy: nextEnergy });
      }
    }
  }
  return { solved: false };
}

// 1. Level 1 Pipes
{
  const g = cloneGrid(LEVELS[1].puzzles.l1_pipes.grid);
  assert.equal(evaluatePipeFlow(g).solved, false, 'L1 pipes should not start solved');
  g[0][1].rot = 2; // Bottom+Left
  g[1][1].rot = 0; // Vertical
  g[2][1].rot = 0; // Tee Top+Right+Bottom
  g[2][2].rot = 2; // Corner Bottom+Left
  g[3][2].rot = 0; // Corner Top+Right
  const res = evaluatePipeFlow(g);
  assert.equal(res.solved, true, 'L1 pipes should be solvable');
  console.log('✓ Level 1 Pipes verified');
}

// 2. Level 1 Code & Switches
{
  assert.deepEqual(LEVELS[1].switchGroups.l1_switches.order, ['BETA', 'ALPHA', 'GAMMA']);
  assert.equal(LEVELS[1].puzzles.l1_door_code.answer, '274');
  console.log('✓ Level 1 Switches & Door Code verified');
}

// 3. Level 2 Math Lock & Pressure
{
  assert.equal(LEVELS[2].puzzles.l2_math_lock.answer, '684');
  const p2 = solvePressure(LEVELS[2].puzzles.l2_pressure);
  assert.equal(p2.solved, true, 'L2 pressure must be solvable');
  console.log('✓ Level 2 Pressure verified:', p2.moves.join(' -> '), `(${p2.energy}E)`);
}

// 4. Level 3 Cipher
{
  assert.deepEqual(LEVELS[3].puzzles.l3_cipher.correctOrder, ['◈', '△', '◎', '⌘']);
  assert.equal(LEVELS[3].puzzles.l3_cipher.correctPin, '28');
  console.log('✓ Level 3 Cipher verified');
}

// 5. Level 4 Pipes
{
  const g = cloneGrid(LEVELS[4].puzzles.l4_pipes.grid);
  assert.equal(evaluatePipeFlow(g).solved, false, 'L4 pipes should not start solved');
  g[0][1].rot = 1; // Horizontal
  g[0][2].rot = 2; // Bottom+Left
  g[1][2].rot = 0; // Tee Top+Right+Bottom
  g[1][3].rot = 1; // Horizontal -> Sink (1,4)
  g[2][2].rot = 0; // Vertical (required sensor)
  g[3][2].rot = 0; // Top+Right
  g[3][3].rot = 1; // Horizontal
  g[3][4].rot = 2; // Bottom+Left -> Sink (4,4)
  const res = evaluatePipeFlow(g);
  assert.equal(res.solved, true, 'L4 dual-sink pipes should be solvable');
  console.log('✓ Level 4 Dual-Sink Pipes verified');
}

// 6. Level 4 Pressure, Cipher & Switches
{
  const p4 = solvePressure(LEVELS[4].puzzles.l4_pressure);
  assert.equal(p4.solved, true, 'L4 pressure must be solvable');
  console.log('✓ Level 4 Pressure verified:', p4.moves.join(' -> '), `(${p4.energy}E)`);
  assert.deepEqual(LEVELS[4].puzzles.l4_cipher.correctOrder, ['⌘', '◈', '◎', '△']);
  assert.equal(LEVELS[4].puzzles.l4_cipher.correctPin, '26');
  assert.deepEqual(LEVELS[4].switchGroups.l4_switches.order, ['S3', 'S1', 'S4', 'S2']);
  console.log('✓ Level 4 Cipher & Switches verified');
}

// 7. Pipe rotation helper edge cases
{
  assert.equal(PIPE_DIRS.length, 4);
  assert.deepEqual(rotateConnections([1, 0, 0, 0], 1), [0, 1, 0, 0]);
  assert.deepEqual(rotateConnections([1, 0, 0, 0], 4), [1, 0, 0, 0]);
  assert.deepEqual(rotateConnections([1, 1, 0, 0], -1), [1, 0, 0, 1]);
  console.log('✓ Pipe rotation helper verified');
}

console.log('\nALL PUZZLES VERIFIED SUCCESSFULLY!');
