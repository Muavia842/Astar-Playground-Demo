// ═══════════════════════ COMPARE MODE RENDER ════════════════════════════════
// Two side-by-side grids sharing the live obstacles/start/goal, each running
// A* with its own heuristic + weight. The compare-mode cell size is computed
// from the available stage width so both grids always fit — the user's
// `state.cellSize` controls single-grid modes only.

import { el, SVG_NS } from './svg.js';
import { runAStar } from '../algorithms/astar.js';
import { collapseColinear } from '../algorithms/pathPostProcess.js';

export const compareConfig = {
  a: { heuristic: 'manhattan', hWeight: 1.0 },
  b: { heuristic: 'octile',    hWeight: 1.0 },
};

// Gap between the two grids — must match the `gap` declared on #compare-stage.
const PANE_GAP_PX = 14;
// Min cell size before we let the grids scroll instead of compress further.
const MIN_CELL_SIZE = 6;
// Cap so on huge monitors the grids don't balloon past readability.
const MAX_CELL_SIZE = 32;

function computeFittedCellSize(state) {
  const stageInner = document.getElementById('stage-inner');
  if (!stageInner) return state.cellSize;
  // Take the visible width of the host. Reserve a little padding so the SVGs
  // don't kiss the scrollbar / border.
  const hostW = Math.max(120, stageInner.clientWidth  - 32);
  const hostH = Math.max(120, stageInner.clientHeight - 64); // titles + breathing
  // Each pane gets half the width minus half the gap.
  const perPaneW = (hostW - PANE_GAP_PX) / 2;
  const byWidth  = Math.floor(perPaneW / state.cols);
  const byHeight = Math.floor(hostH    / state.rows);
  const fitted   = Math.min(byWidth, byHeight);
  return Math.max(MIN_CELL_SIZE, Math.min(MAX_CELL_SIZE, fitted));
}

function buildOneSide(state, sideSvg, configKey, cellSize) {
  const cfg = compareConfig[configKey];
  const savedH = state.heuristic;
  const savedW = state.hWeight;
  state.heuristic = cfg.heuristic;
  state.hWeight   = cfg.hWeight;
  const result = runAStar(state);
  state.heuristic = savedH;
  state.hWeight   = savedW;
  drawSide(sideSvg, state, result, cellSize);
  return { result };
}

function pointsToPathInline(cellSize, pts) {
  return pts.map((p, i) => {
    const x = (p.cx + 0.5) * cellSize;
    const y = (p.cy + 0.5) * cellSize;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
}

function drawSide(svg, state, result, cellSize) {
  const cols = state.cols, rows = state.rows;
  const w = cols * cellSize, h = rows * cellSize;
  svg.setAttribute('width',  w);
  svg.setAttribute('height', h);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = '';

  // Cell layer
  const g = document.createElementNS(SVG_NS, 'g');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      let cls = 'cell-bg';
      if (state.blocked[idx]) cls = 'cell-bg cell-blocked';
      else if (result.closedSet[idx]) cls = 'cell-bg cell-closed';
      else if (result.openSet[idx])   cls = 'cell-bg cell-open';
      else if (state.terrain && state.terrain[idx]) cls = 'cell-bg cell-terrain';
      g.appendChild(el('rect', {
        x: c * cellSize, y: r * cellSize,
        width: cellSize, height: cellSize,
        class: cls,
      }));
    }
  }
  svg.appendChild(g);

  // Start / goal — data-role lets the paint interaction recognize these as
  // drag-to-move handles instead of paint targets.
  svg.appendChild(el('rect', {
    x: state.start.cx * cellSize, y: state.start.cy * cellSize,
    width: cellSize, height: cellSize,
    class: 'cell-bg cell-start',
    'data-role': 'start',
  }));
  svg.appendChild(el('rect', {
    x: state.goal.cx * cellSize, y: state.goal.cy * cellSize,
    width: cellSize, height: cellSize,
    class: 'cell-bg cell-goal',
    'data-role': 'goal',
  }));

  // Path
  if (result.path && result.path.length > 1) {
    const collapsed = collapseColinear(result.path);
    svg.appendChild(el('path', { class: 'path-collapsed', d: pointsToPathInline(cellSize, collapsed) }));
    // Skip per-corner dots when cells are tiny — they become visual noise.
    if (cellSize >= 10) {
      for (const p of collapsed) {
        svg.appendChild(el('circle', {
          class: 'marker-dot collapsed',
          cx: (p.cx + 0.5) * cellSize,
          cy: (p.cy + 0.5) * cellSize,
          r: 3.5,
        }));
      }
    }
  }
}

function summary(result) {
  const pathLen = result.path ? result.path.length : 0;
  const cost    = result.path ? (result.path[result.path.length - 1].g || 0) : 0;
  return { expanded: result.expanded, pathLen, cost };
}

function pct(a, b) {
  if (b === 0) return '—';
  return `${((a - b) / b * 100).toFixed(1)}%`;
}

export function renderCompareMode(state) {
  const svgA = document.getElementById('compare-a');
  const svgB = document.getElementById('compare-b');
  if (!svgA || !svgB) return;

  const cellSize = computeFittedCellSize(state);
  const a = buildOneSide(state, svgA, 'a', cellSize);
  const b = buildOneSide(state, svgB, 'b', cellSize);

  const sa = summary(a.result), sb = summary(b.result);

  const labelA = `${compareConfig.a.heuristic} × ${compareConfig.a.hWeight.toFixed(1)}`;
  const labelB = `${compareConfig.b.heuristic} × ${compareConfig.b.hWeight.toFixed(1)}`;
  const titleA = document.getElementById('compare-a-title');
  const titleB = document.getElementById('compare-b-title');
  if (titleA) titleA.textContent = labelA;
  if (titleB) titleB.textContent = labelB;

  // Delta strip
  const delta = document.getElementById('compare-delta');
  if (delta) {
    if (!a.result.path || !b.result.path) {
      delta.innerHTML = `<div class="cmp-row warn">One of the configurations could not find a path.</div>`;
    } else {
      delta.innerHTML = `
        <div class="cmp-row">
          <span class="cmp-k">Cells expanded</span>
          <span class="cmp-v">${sa.expanded}</span>
          <span class="cmp-v">${sb.expanded}</span>
          <span class="cmp-delta">${pct(sb.expanded, sa.expanded)}</span>
        </div>
        <div class="cmp-row">
          <span class="cmp-k">Path cells (raw)</span>
          <span class="cmp-v">${sa.pathLen}</span>
          <span class="cmp-v">${sb.pathLen}</span>
          <span class="cmp-delta">${pct(sb.pathLen, sa.pathLen)}</span>
        </div>
        <div class="cmp-row">
          <span class="cmp-k">Total cost (g at goal)</span>
          <span class="cmp-v">${sa.cost.toFixed(2)}</span>
          <span class="cmp-v">${sb.cost.toFixed(2)}</span>
          <span class="cmp-delta">${pct(sb.cost, sa.cost)}</span>
        </div>
        <div class="cmp-hint">Δ shows how config <b>B</b> differs from <b>A</b>.</div>
      `;
    }
  }

  const status = document.getElementById('status');
  if (status) {
    if (!a.result.path || !b.result.path) {
      status.textContent = '⚠ One side has no path — check obstacles.';
    } else {
      status.textContent = `A: ${sa.expanded} expanded · B: ${sb.expanded} expanded`;
    }
  }

  // Bottom-bar quickstats: mirror the most useful comparison numbers.
  const qs = document.getElementById('quickstats');
  if (qs) {
    if (!a.result.path || !b.result.path) {
      qs.innerHTML = `<span class="qs">No path on one side</span>`;
    } else {
      qs.innerHTML = `
        <span class="qs">A: <b>${sa.expanded}</b> exp · <b>${sa.cost.toFixed(1)}</b> cost</span>
        <span class="qs">B: <b>${sb.expanded}</b> exp · <b>${sb.cost.toFixed(1)}</b> cost</span>
        <span class="qs">${state.cols}×${state.rows}</span>
      `;
    }
  }
}
