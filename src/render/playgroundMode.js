// ═══════════════════════ PLAYGROUND MODE RENDER ════════════════════════════

import { el, cellCenter, pointsToPath } from './svg.js';
import { setupSVGSize, buildCellLayer, appendStartGoal } from './grid.js';
import { runAStarChained } from '../algorithms/astar.js';
import { collapseColinear, stringPull } from '../algorithms/pathPostProcess.js';
import { appendWaypointLayer } from '../interactions/waypoints.js';
import { updateStats } from '../ui/stats.js';

export function renderPlaygroundMode(svg, state, waypoints, simRef, render) {
  setupSVGSize(svg, state);
  const result = runAStarChained(state, waypoints);
  simRef.lastResult = result;
  simRef.frames = result.simFrames || [];

  svg.appendChild(buildCellLayer(state, result, null));
  appendStartGoal(svg, state);

  if (result.path) {
    const raw = result.path;
    const collapsed  = collapseColinear(raw);
    const simplified = stringPull(state, raw);

    if (state.showRaw) {
      svg.appendChild(el('path', { class: 'path-raw', d: pointsToPath(state, raw) }));
    }
    if (state.showCollapsed) {
      svg.appendChild(el('path', { class: 'path-collapsed', d: pointsToPath(state, collapsed) }));
      for (const p of collapsed) {
        const c = cellCenter(state, p.cx, p.cy);
        svg.appendChild(el('circle', { class: 'marker-dot collapsed', cx: c.x, cy: c.y, r: 3.5 }));
      }
    }
    if (state.showSimplified) {
      svg.appendChild(el('path', { class: 'path-simplified', d: pointsToPath(state, simplified) }));
      for (const p of simplified) {
        const c = cellCenter(state, p.cx, p.cy);
        svg.appendChild(el('circle', { class: 'marker-dot simplified', cx: c.x, cy: c.y, r: 4 }));
      }
    }
    appendWaypointLayer(svg, state, waypoints, raw, false, render);
  }

  if (state.showScores && state.cellSize >= 18) {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const idx = r * state.cols + c;
        if (!result.closedSet[idx] && !result.openSet[idx]) continue;
        if (state.blocked[idx]) continue;
        const fv = result.fScore ? result.fScore[idx] : Infinity;
        if (!isFinite(fv)) continue;
        const t = el('text', {
          class: 'cell-num', 'text-anchor': 'middle',
          x: c * state.cellSize + state.cellSize / 2,
          y: r * state.cellSize + state.cellSize / 2 + 2,
        });
        t.textContent = fv.toFixed(1);
        svg.appendChild(t);
      }
    }
  }

  updateStats(state, result);
  updateStatusPlayground(state, result);
}

function updateStatusPlayground(state, result) {
  const s = document.getElementById('status');
  if (!result.path) {
    s.textContent = '⚠ No path found — start or goal might be blocked, or fully walled off.';
    return;
  }
  const collapsed   = collapseColinear(result.path);
  const simplified  = stringPull(state, result.path);
  const corners     = Math.max(0, collapsed.length - 2);
  const realCorners = Math.max(0, simplified.length - 2);
  if (corners === 0) {
    s.textContent = '✓ Straight shot — start and goal are perfectly grid-aligned with a clear path.';
  } else if (realCorners === 0) {
    s.textContent = `⚠ ${corners} "corners" in raw output, but string-pulling shows 0 real corners — these are staircase artifacts from grid quantization, not obstacles.`;
  } else {
    s.textContent = `Path has ${realCorners} real corner${realCorners > 1 ? 's' : ''} (bends caused by obstacles), plus ${corners - realCorners} staircase artifact${corners - realCorners !== 1 ? 's' : ''}.`;
  }
}
