// ═══════════════════════ STATE ══════════════════════════════════════════════
// Central, mutable singletons used across the app. Modules accept `state`,
// `waypoints`, and `simRef` as arguments so they remain easy to test.

export const state = {
  cellSize: 26,
  cols: 40,
  rows: 30,
  blocked: null,
  // Per-cell terrain flag (0 = normal, 1 = high-cost). Same shape as blocked.
  terrain: null,
  start: { cx: 5, cy: 15 },
  goal:  { cx: 34, cy: 15 },
  connectivity: 8,
  cornerCut: 0,
  heuristic: 'octile',
  hWeight: 1.0,
  // Playground flags
  showClosed: true,
  showOpen: true,
  showRaw: false,
  showCollapsed: true,
  showSimplified: false,
  showScores: false,
  // Anatomy flags
  showAltPaths: true,
  showSegments: true,
  // Anatomy hover
  hoverStep: -1,
  // Current mode: 'playground' | 'anatomy' | 'simulation' | 'compare'
  mode: 'playground',
};

// Waypoints array — A* is chained as start → wp[0] → … → goal.
// Cleared when switching modes.
export const waypoints = [];

// Simulation engine state — mutated by simulationMode.js and simControls.js.
export const simRef = {
  active: false,
  frames: [],
  frameIdx: 0,
  timer: null,
  speed: 5,
  lastResult: null,
  lastAlt: null,
};
