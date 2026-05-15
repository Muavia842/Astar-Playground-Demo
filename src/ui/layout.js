// ═══════════════════════ GRID FIT-TO-STAGE ═════════════════════════════════
// Re-derives cols/rows from the stage size while preserving any existing
// obstacles and terrain that still fit.

export function initGrid(state, cols, rows) {
  state.cols = cols;
  state.rows = rows;
  state.blocked = new Uint8Array(cols * rows);
  state.terrain = new Uint8Array(cols * rows);
  if (state.start.cx >= cols) state.start.cx = Math.floor(cols / 6);
  if (state.start.cy >= rows) state.start.cy = Math.floor(rows / 2);
  if (state.goal.cx  >= cols) state.goal.cx  = cols - Math.floor(cols / 6) - 1;
  if (state.goal.cy  >= rows) state.goal.cy  = Math.floor(rows / 2);
}

export function fitToStage(state) {
  // Prefer the inner grid host if present (Phase 2 layout); fall back to #stage.
  const host = document.getElementById('stage-inner') || document.getElementById('stage');
  const w = host.clientWidth  - 16;
  const h = host.clientHeight - 16;
  const cols = Math.max(8, Math.floor(w / state.cellSize));
  const rows = Math.max(8, Math.floor(h / state.cellSize));
  const old  = {
    blocked: state.blocked,
    terrain: state.terrain,
    cols: state.cols, rows: state.rows,
  };
  initGrid(state, cols, rows);
  if (old.blocked) {
    for (let r = 0; r < Math.min(old.rows, rows); r++) {
      for (let c = 0; c < Math.min(old.cols, cols); c++) {
        state.blocked[r * cols + c] = old.blocked[r * old.cols + c];
        if (old.terrain) state.terrain[r * cols + c] = old.terrain[r * old.cols + c];
      }
    }
  }
}
