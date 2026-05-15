// ═══════════════════════ ANATOMY MODE RENDER ═══════════════════════════════

import { el, cellCenter, pointsToPath } from './svg.js';
import { setupSVGSize, buildCellLayer, appendStartGoal } from './grid.js';
import { runAStarChained } from '../algorithms/astar.js';
import { collapseColinear } from '../algorithms/pathPostProcess.js';
import { findAltPaths } from '../algorithms/altPaths.js';
import { appendWaypointLayer } from '../interactions/waypoints.js';
import { updateStats } from '../ui/stats.js';
import { updateAnatomy } from '../ui/anatomyPanel.js';

export function renderAnatomyMode(svg, state, waypoints, simRef, render) {
  setupSVGSize(svg, state);
  const result = runAStarChained(state, waypoints);
  simRef.lastResult = result;
  simRef.frames = result.simFrames || [];

  svg.appendChild(buildCellLayer(state, result, null));
  appendStartGoal(svg, state);

  let alt = null;
  if (result.path && result.path.length > 1) {
    const raw = result.path;
    alt = findAltPaths(state, raw);
    simRef.lastAlt = alt;

    if (state.showAltPaths) {
      if (alt.above) {
        svg.appendChild(el('path', { class: 'path-alt-above', d: pointsToPath(state, alt.above.cells) }));
        for (const p of alt.above.cells) {
          const c = cellCenter(state, p.cx, p.cy);
          svg.appendChild(el('circle', { class: 'marker-dot marker-alt-above', cx: c.x, cy: c.y, r: 3 }));
        }
      }
      if (alt.below) {
        svg.appendChild(el('path', { class: 'path-alt-below', d: pointsToPath(state, alt.below.cells) }));
        for (const p of alt.below.cells) {
          const c = cellCenter(state, p.cx, p.cy);
          svg.appendChild(el('circle', { class: 'marker-dot marker-alt-below', cx: c.x, cy: c.y, r: 3 }));
        }
      }
    }

    const hover = state.hoverStep;
    if (state.showSegments && hover >= 0) {
      if (hover > 0) {
        svg.appendChild(el('path', { class: 'seg-before', d: pointsToPath(state, raw.slice(0, hover + 1)) }));
      }
      if (hover < raw.length - 1) {
        svg.appendChild(el('path', { class: 'seg-current', d: pointsToPath(state, raw.slice(hover, hover + 2)) }));
        svg.appendChild(el('path', { class: 'seg-after',   d: pointsToPath(state, [raw[hover], ...raw.slice(hover + 1)]) }));
      }
    } else {
      const collapsed = collapseColinear(raw);
      svg.appendChild(el('path', { class: 'path-chosen', d: pointsToPath(state, collapsed) }));
      for (const p of collapsed) {
        const c = cellCenter(state, p.cx, p.cy);
        svg.appendChild(el('circle', { class: 'marker-dot chosen', cx: c.x, cy: c.y, r: 3.5 }));
      }
    }

    if (hover >= 0 && hover < raw.length) {
      const p  = raw[hover];
      const cc = cellCenter(state, p.cx, p.cy);
      svg.appendChild(el('circle', { cx: cc.x, cy: cc.y, r: 5.5, fill: 'var(--color-brand)', stroke: 'var(--color-surface)', 'stroke-width': 1.5 }));
    }
    // Anatomy mode enables hover; the callback re-renders the anatomy view only.
    appendWaypointLayer(svg, state, waypoints, raw, true, render, () => renderAnatomyMode(svg, state, waypoints, simRef, render));
  } else {
    simRef.lastAlt = null;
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
  updateStatusAnatomy(state, result);
  updateAnatomy(state, result, simRef.lastAlt);
}

function updateStatusAnatomy(state, result) {
  const s = document.getElementById('status');
  if (!result.path) { s.textContent = '⚠ No path found.'; return; }
  const hover = state.hoverStep;
  if (hover >= 0) {
    const p = result.path[hover];
    const total = result.path.length - 1;
    s.textContent = `Step ${hover}/${total} — cell (${p.cx},${p.cy}) — hover the path for anatomy`;
  } else {
    s.textContent = `Path found: ${result.path.length - 1} steps — hover path to inspect`;
  }
}
