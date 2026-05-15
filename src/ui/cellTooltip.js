// ═══════════════════════ PER-CELL HOVER TOOLTIP ════════════════════════════
// Listens for mousemove over the grid SVG and shows a small floating panel
// with the hovered cell's g, h, f scores. Source of truth depends on mode:
//   - simulation: the current frame's score arrays
//   - playground / anatomy: the lastResult's score arrays (Infinity = unset)
// The tooltip is hidden when no scored data is available for the cell.

let tooltipEl = null;

function ensureTooltip() {
  if (tooltipEl) return tooltipEl;
  tooltipEl = document.createElement('div');
  tooltipEl.id = 'cell-tooltip';
  tooltipEl.setAttribute('role', 'tooltip');
  document.body.appendChild(tooltipEl);
  return tooltipEl;
}

function hide() {
  if (tooltipEl) tooltipEl.classList.remove('visible');
}

function show(html, x, y) {
  const tt = ensureTooltip();
  tt.innerHTML = html;
  // Position near the cursor; keep inside viewport.
  const pad = 12;
  const ttRect = { w: 160, h: 80 };
  let left = x + pad;
  let top  = y + pad;
  if (left + ttRect.w > window.innerWidth)  left = x - ttRect.w - pad;
  if (top  + ttRect.h > window.innerHeight) top  = y - ttRect.h - pad;
  tt.style.left = `${left}px`;
  tt.style.top  = `${top}px`;
  tt.classList.add('visible');
}

function fmt(n) {
  return isFinite(n) ? n.toFixed(2) : '—';
}

/**
 * Returns score data for cell (cx,cy) at the current state.
 * Prefers the current sim frame, falls back to the static last result.
 */
function pickScores(state, simRef, idx) {
  // Simulation: use the current frame if available.
  if (state.mode === 'simulation') {
    const frame = simRef.frames[simRef.frameIdx];
    if (frame) {
      return {
        g: frame.g[idx],
        h: frame.h[idx],
        f: frame.f[idx],
        inClosed: !!frame.closed[idx],
        inOpen:   !!frame.open[idx],
        isCurrent: idx === frame.curIdx,
      };
    }
  }
  const r = simRef.lastResult;
  if (r) {
    return {
      g: r.gScore ? r.gScore[idx] : Infinity,
      h: r.hScore ? r.hScore[idx] : Infinity,
      f: r.fScore ? r.fScore[idx] : Infinity,
      inClosed: !!(r.closedSet && r.closedSet[idx]),
      inOpen:   !!(r.openSet   && r.openSet[idx]),
      isCurrent: false,
    };
  }
  return null;
}

export function wireCellTooltip(svg, state, simRef) {
  svg.addEventListener('mousemove', e => {
    // Don't shadow legitimate drags (paint, waypoint, start/goal).
    if (document.body.classList.contains('is-dragging')) { hide(); return; }
    const rect = svg.getBoundingClientRect();
    const effective = rect.width > 0 ? rect.width / state.cols : state.cellSize;
    const cx = Math.floor((e.clientX - rect.left) / effective);
    const cy = Math.floor((e.clientY - rect.top)  / effective);
    if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) { hide(); return; }
    if (state.blocked[cy * state.cols + cx]) { hide(); return; }
    const idx = cy * state.cols + cx;
    const data = pickScores(state, simRef, idx);
    if (!data) { hide(); return; }

    const hasAny = isFinite(data.g) || isFinite(data.f);
    if (!hasAny && !data.isCurrent) { hide(); return; }

    let stateLabel = 'unvisited';
    if (data.isCurrent) stateLabel = 'expanding';
    else if (data.inClosed) stateLabel = 'evaluated';
    else if (data.inOpen)   stateLabel = 'in open set';

    const html = `
      <div class="tt-coord">(${cx}, ${cy}) — ${stateLabel}</div>
      <div class="tt-row"><span class="k">g (cost so far)</span><span class="v">${fmt(data.g)}</span></div>
      <div class="tt-row"><span class="k">h (to goal)</span><span class="v">${fmt(data.h)}</span></div>
      <div class="tt-row"><span class="k">f = g + h</span><span class="v">${fmt(data.f)}</span></div>
    `;
    show(html, e.clientX, e.clientY);
  });

  svg.addEventListener('mouseleave', hide);
  // Any mousedown likely begins a drag (paint/erase/move-start/move-goal/
  // waypoint) — hide eagerly so the tooltip doesn't linger over the action.
  svg.addEventListener('mousedown', hide);
}

// Expose so external code (e.g. drag start) can force-hide.
export function hideCellTooltip() { hide(); }
