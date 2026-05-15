// ═══════════════════════ PAINT / DRAG INTERACTIONS ═════════════════════════
// Owns the shared `drag` object that tracks the current mouse-drag intent.
// Waypoint and grid interactions both manipulate it.
//
// Phase 4 update: supports multiple SVG surfaces (the singleton #grid plus
// the two compare-mode SVGs). The mousedown listener is attached per-SVG;
// the mousemove handler resolves which SVG is under the cursor each frame
// so a drag started in compare-a can continue into compare-b.

let drag = null;

function syncDragClass() {
  document.body.classList.toggle('is-dragging', drag !== null);
}

export function getDrag() { return drag; }
export function setDrag(d) { drag = d; syncDragClass(); }
export function clearDrag() { drag = null; syncDragClass(); }

function cellFromEvent(svg, state, e) {
  const rect = svg.getBoundingClientRect();
  // Derive cell size from the actual rendered SVG so compare-mode (which uses
  // a fitted cell size independent of state.cellSize) computes correct cells.
  const effectiveCellSize = rect.width > 0 ? rect.width / state.cols : state.cellSize;
  const cx = Math.floor((e.clientX - rect.left) / effectiveCellSize);
  const cy = Math.floor((e.clientY - rect.top)  / effectiveCellSize);
  if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return null;
  return { cx, cy };
}

// Track every SVG surface that's wired for painting, so the global mousemove
// can pick the one under the cursor.
const SURFACES = new Set();

function svgUnderCursor(e) {
  for (const svg of SURFACES) {
    if (!svg.isConnected) continue;
    if (svg.hidden) continue;
    const r = svg.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top  && e.clientY <= r.bottom) {
      return svg;
    }
  }
  return null;
}

let globalListenersAttached = false;

export function wireGridInteractions(svg, state, waypoints, simRef, render, onPaintInSim) {
  SURFACES.add(svg);

  svg.addEventListener('mousedown', e => {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-path-overlay')) return;
    if (drag && drag.mode === 'waypoint') return;
    if (state.mode === 'simulation' && simRef.timer) return;

    // Right-click → terrain paint/erase. Suppress the context menu later.
    if (e.button === 2) {
      const cell = cellFromEvent(svg, state, e);
      if (!cell) return;
      // Don't terrain-paint start/goal or obstacles.
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) return;
      if (cell.cx === state.goal.cx  && cell.cy === state.goal.cy) return;
      const idx = cell.cy * state.cols + cell.cx;
      if (state.blocked[idx]) return;
      if (!state.terrain) state.terrain = new Uint8Array(state.cols * state.rows);
      const tMode = state.terrain[idx] ? 'terrain-erase' : 'terrain-paint';
      setDrag({ mode: tMode });
      state.terrain[idx] = tMode === 'terrain-paint' ? 1 : 0;
      if (state.mode === 'simulation') onPaintInSim();
      render();
      e.preventDefault();
      return;
    }

    if (e.button !== 0) return;
    const cell = cellFromEvent(svg, state, e);
    if (!cell) return;
    const role = e.target.getAttribute && e.target.getAttribute('data-role');
    if (role === 'start') { setDrag({ mode: 'start' }); }
    else if (role === 'goal') { setDrag({ mode: 'goal' }); }
    else {
      const idx = cell.cy * state.cols + cell.cx;
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) { setDrag({ mode: 'start' }); }
      else if (cell.cx === state.goal.cx && cell.cy === state.goal.cy) { setDrag({ mode: 'goal' }); }
      else {
        const mode = state.blocked[idx] ? 'erase' : 'paint';
        setDrag({ mode });
        state.blocked[idx] = mode === 'paint' ? 1 : 0;
        if (state.mode === 'simulation') onPaintInSim();
        render();
      }
    }
    e.preventDefault();
  });

  // Suppress the native right-click menu so terrain painting feels native.
  svg.addEventListener('contextmenu', e => {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-path-overlay')) return;
    e.preventDefault();
  });

  // Global listeners are attached only once even if this function is called
  // multiple times (e.g. for compare-a and compare-b).
  if (globalListenersAttached) return;
  globalListenersAttached = true;

  window.addEventListener('mousemove', e => {
    if (!drag) return;
    const active = svgUnderCursor(e);
    if (!active) return;
    const cell = cellFromEvent(active, state, e);
    if (!cell) return;
    const idx = cell.cy * state.cols + cell.cx;

    if (drag.mode === 'waypoint') {
      const wp = waypoints[drag.wpIdx];
      if (!wp) return;
      if (state.blocked[idx]) return;
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) return;
      if (cell.cx === state.goal.cx  && cell.cy === state.goal.cy) return;
      for (let i = 0; i < waypoints.length; i++) {
        if (i === drag.wpIdx) continue;
        if (waypoints[i].cx === cell.cx && waypoints[i].cy === cell.cy) return;
      }
      if (wp.cx !== cell.cx || wp.cy !== cell.cy) {
        waypoints[drag.wpIdx] = { cx: cell.cx, cy: cell.cy };
        if (state.mode === 'simulation') onPaintInSim();
        render();
      }
    } else if (drag.mode === 'start') {
      if (cell.cx === state.goal.cx && cell.cy === state.goal.cy) return;
      if (state.blocked[idx]) return;
      state.start = cell;
      if (state.mode === 'simulation') onPaintInSim();
      render();
    } else if (drag.mode === 'goal') {
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) return;
      if (state.blocked[idx]) return;
      state.goal = cell;
      if (state.mode === 'simulation') onPaintInSim();
      render();
    } else if (drag.mode === 'paint') {
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) return;
      if (cell.cx === state.goal.cx  && cell.cy === state.goal.cy) return;
      if (!state.blocked[idx]) {
        state.blocked[idx] = 1;
        // Painting a wall clears any terrain on that cell.
        if (state.terrain) state.terrain[idx] = 0;
        render();
      }
    } else if (drag.mode === 'erase') {
      if (state.blocked[idx]) { state.blocked[idx] = 0; render(); }
    } else if (drag.mode === 'terrain-paint') {
      if (cell.cx === state.start.cx && cell.cy === state.start.cy) return;
      if (cell.cx === state.goal.cx  && cell.cy === state.goal.cy) return;
      if (state.blocked[idx]) return;
      if (!state.terrain) state.terrain = new Uint8Array(state.cols * state.rows);
      if (!state.terrain[idx]) {
        state.terrain[idx] = 1;
        if (state.mode === 'simulation') onPaintInSim();
        render();
      }
    } else if (drag.mode === 'terrain-erase') {
      if (state.terrain && state.terrain[idx]) {
        state.terrain[idx] = 0;
        if (state.mode === 'simulation') onPaintInSim();
        render();
      }
    }
  });

  window.addEventListener('mouseup', () => { clearDrag(); });
}
