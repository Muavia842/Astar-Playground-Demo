// ═══════════════════════ PRESETS ════════════════════════════════════════════

import { simStop } from '../render/simulationMode.js';
import { generateRecursiveBacktrackerMaze } from '../algorithms/mazeGen.js';

export function wirePresets(state, waypoints, simRef, render) {
  document.querySelectorAll('#presets button').forEach(b => {
    b.addEventListener('click', () => applyPreset(b.getAttribute('data-preset'), state, waypoints, simRef, render));
  });
}

function applyPreset(name, state, waypoints, simRef, render) {
  state.blocked.fill(0);
  if (state.terrain) state.terrain.fill(0);
  const cx = Math.floor(state.cols / 2);
  const cy = Math.floor(state.rows / 2);
  state.start = { cx: 4, cy };
  state.goal  = { cx: state.cols - 5, cy };

  if (name === 'diagonal') {
    state.start = { cx: 4, cy: state.rows - 4 };
    state.goal  = { cx: state.cols - 5, cy: 3 };
  } else if (name === 'wall') {
    for (let r = cy - 4; r <= cy + 4; r++) state.blocked[r * state.cols + cx] = 1;
  } else if (name === 'utrap') {
    const x0 = cx - 5, x1 = cx + 1, yTop = cy - 4, yBot = cy + 4;
    for (let r = yTop; r <= yBot; r++) state.blocked[r * state.cols + x0] = 1;
    for (let c = x0; c <= x1; c++) {
      state.blocked[yTop * state.cols + c] = 1;
      state.blocked[yBot * state.cols + c] = 1;
    }
    state.start = { cx: cx - 2, cy };
    state.goal  = { cx: state.cols - 5, cy };
  } else if (name === 'maze') {
    // Real perfect maze: every open cell is reachable, single path between any two.
    // Position start in the top-left corner area and goal in the bottom-right.
    state.start = { cx: 1, cy: 1 };
    state.goal  = { cx: state.cols - 2, cy: state.rows - 2 };
    generateRecursiveBacktrackerMaze(state);
  } else if (name === 'scatter') {
    // Old "Maze" behavior — random scatter at 18% density.
    const n = Math.floor(state.cols * state.rows * 0.18);
    for (let i = 0; i < n; i++) {
      const c = Math.floor(Math.random() * state.cols);
      const r = Math.floor(Math.random() * state.rows);
      if ((c === state.start.cx && r === state.start.cy) ||
          (c === state.goal.cx  && r === state.goal.cy)) continue;
      state.blocked[r * state.cols + c] = 1;
    }
  }

  state.hoverStep = -1;
  waypoints.length = 0;
  if (state.mode === 'simulation') {
    simStop(simRef);
    simRef.active = false;
  }
  render();
}
