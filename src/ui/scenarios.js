// ═══════════════════════ SCENARIO LIBRARY ══════════════════════════════════
// Each entry is a small, deterministic builder that mutates `state.blocked`
// and sets start/goal/heuristic to demonstrate one specific A* behavior.
// The `tip` field is shown in the contextual tip strip when the scenario is
// loaded — that's the "what to look for" prompt the doc described.

import { setTip } from './tip.js';
import { syncControlsFromState } from './controls.js';

function clearBlocked(state) {
  state.blocked.fill(0);
  if (state.terrain) state.terrain.fill(0);
}

function setCell(state, cx, cy, v = 1) {
  if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return;
  state.blocked[cy * state.cols + cx] = v;
}

function vline(state, cx, y0, y1) {
  for (let y = y0; y <= y1; y++) setCell(state, cx, y);
}

function hline(state, cy, x0, x1) {
  for (let x = x0; x <= x1; x++) setCell(state, x, cy);
}

function rectFrame(state, x0, y0, x1, y1) {
  hline(state, y0, x0, x1);
  hline(state, y1, x0, x1);
  vline(state, x0, y0, y1);
  vline(state, x1, y0, y1);
}

export const SCENARIOS = [
  {
    id: 'greedy-trap',
    label: 'Greedy trap',
    tip: 'Watch how Manhattan-with-weight=1.5 charges toward the goal and gets snared by the funnel.',
    build(state) {
      clearBlocked(state);
      const cx = Math.floor(state.cols / 2);
      const cy = Math.floor(state.rows / 2);
      // A long funnel narrowing toward the goal
      for (let i = 0; i < 7; i++) {
        setCell(state, cx + i, cy - 3 - i);
        setCell(state, cx + i, cy + 3 + i);
      }
      // Two more walls a bit further to force a detour
      vline(state, cx + 7, cy - 9, cy - 4);
      vline(state, cx + 7, cy + 4, cy + 9);
      state.start = { cx: Math.max(3, cx - 8), cy };
      state.goal  = { cx: Math.min(state.cols - 4, cx + 9), cy };
      state.heuristic = 'manhattan';
      state.hWeight = 1.5;
      state.connectivity = 8;
    },
  },
  {
    id: 'heuristic-mismatch',
    label: 'Heuristic mismatch',
    tip: 'Manhattan over-estimates on an 8-way grid. Switch to Octile to see the cost drop.',
    build(state) {
      clearBlocked(state);
      const cy = Math.floor(state.rows / 2);
      state.start = { cx: 3, cy };
      state.goal  = { cx: state.cols - 4, cy: 3 };
      // Empty grid — the lesson is purely about which heuristic to pick.
      state.heuristic = 'manhattan';
      state.hWeight = 1.0;
      state.connectivity = 8;
    },
  },
  {
    id: 'corner-cutting',
    label: 'Corner cutting',
    tip: 'Toggle "Allow corner cutting" to see the diagonal path slice past obstacle corners.',
    build(state) {
      clearBlocked(state);
      const cx = Math.floor(state.cols / 2);
      const cy = Math.floor(state.rows / 2);
      // A diagonal line of dots — corner cutting can or cannot slip through.
      for (let i = -4; i <= 4; i++) setCell(state, cx + i, cy + i);
      state.start = { cx: Math.max(2, cx - 8), cy: Math.max(2, cy - 6) };
      state.goal  = { cx: Math.min(state.cols - 3, cx + 8), cy: Math.min(state.rows - 3, cy + 6) };
      state.heuristic = 'octile';
      state.hWeight = 1.0;
      state.connectivity = 8;
      state.cornerCut = 0;
    },
  },
  {
    id: 'diagonal-cost',
    label: 'Diagonal vs orthogonal',
    tip: 'Switch Connectivity to 4-way and notice the path lengthens — diagonals cost √2 but save a lot.',
    build(state) {
      clearBlocked(state);
      state.start = { cx: 3, cy: state.rows - 4 };
      state.goal  = { cx: state.cols - 4, cy: 3 };
      state.heuristic = 'octile';
      state.hWeight = 1.0;
      state.connectivity = 8;
    },
  },
  {
    id: 'u-trap',
    label: 'U-trap',
    tip: 'A* still finds the way out — but watch how many cells it has to explore inside the trap first.',
    build(state) {
      clearBlocked(state);
      const cx = Math.floor(state.cols / 2);
      const cy = Math.floor(state.rows / 2);
      const x0 = cx - 5, x1 = cx + 1, y0 = cy - 4, y1 = cy + 4;
      vline(state, x0, y0, y1);
      hline(state, y0, x0, x1);
      hline(state, y1, x0, x1);
      state.start = { cx: cx - 2, cy };
      state.goal  = { cx: state.cols - 4, cy };
      state.heuristic = 'octile';
      state.hWeight = 1.0;
      state.connectivity = 8;
    },
  },
  {
    id: 'spiral',
    label: 'Spiral',
    tip: 'The heuristic mostly doesn\'t help here — A* must follow the spiral cell by cell.',
    build(state) {
      clearBlocked(state);
      const cx = Math.floor(state.cols / 2);
      const cy = Math.floor(state.rows / 2);
      // Inward square spiral with one opening on each arm.
      const maxR = Math.min(cx, cy, 10);
      for (let r = 2; r <= maxR; r += 2) {
        // Top edge with a gap on the left
        for (let x = cx - r;     x <= cx + r;     x++) setCell(state, x, cy - r);
        // Right edge with a gap at the top
        for (let y = cy - r + 1; y <= cy + r;     y++) setCell(state, cx + r, y);
        // Bottom edge with a gap on the right
        for (let x = cx + r - 1; x >= cx - r;     x--) setCell(state, x, cy + r);
        // Left edge — leave one cell open near the top to enter the next ring
        for (let y = cy + r - 1; y >= cy - r + 1; y--) setCell(state, cx - r, y);
        setCell(state, cx - r, cy - r + 1, 0); // re-open the entry
      }
      state.start = { cx, cy };
      state.goal  = { cx: 1, cy: 1 };
      state.heuristic = 'octile';
      state.hWeight = 1.0;
      state.connectivity = 8;
    },
  },
];

export function wireScenarioLibrary(state, waypoints, simRef, render, simStop) {
  const host = document.getElementById('scenario-list');
  if (!host) return;
  host.innerHTML = SCENARIOS.map(s =>
    `<button data-scenario="${s.id}" title="${escapeAttr(s.tip)}">${s.label}</button>`
  ).join('');
  host.addEventListener('click', e => {
    const btn = e.target.closest('button[data-scenario]');
    if (!btn) return;
    const sc = SCENARIOS.find(s => s.id === btn.getAttribute('data-scenario'));
    if (!sc) return;
    sc.build(state);
    state.hoverStep = -1;
    waypoints.length = 0;
    if (state.mode === 'simulation') { simStop(simRef); simRef.active = false; }
    syncControlsFromState(state);
    setTip(sc.tip);
    render();
  });
}

function escapeAttr(s) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
