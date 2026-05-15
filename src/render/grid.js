// ═══════════════════════ GRID LAYER + START/GOAL + SVG SIZING ══════════════

import { el } from './svg.js';

export function setupSVGSize(svg, state) {
  const w = state.cols * state.cellSize;
  const h = state.rows * state.cellSize;
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = '';
}

export function buildCellLayer(state, result, simFrame) {
  const cols = state.cols, rows = state.rows;
  const cellLayer = el('g');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      let cls = 'cell-bg';
      if (state.blocked[idx]) {
        cls = 'cell-bg cell-blocked';
      } else if (simFrame) {
        if (idx === simFrame.curIdx)     cls = 'cell-bg cell-sim-current';
        else if (simFrame.closed[idx])   cls = 'cell-bg cell-sim-closed';
        else if (simFrame.open[idx])     cls = 'cell-bg cell-sim-open';
        else if (state.terrain && state.terrain[idx]) cls = 'cell-bg cell-terrain';
      } else {
        if (state.showClosed && result.closedSet[idx]) cls = 'cell-bg cell-closed';
        else if (state.showOpen && result.openSet[idx]) cls = 'cell-bg cell-open';
        else if (state.terrain && state.terrain[idx]) cls = 'cell-bg cell-terrain';
      }
      const rc = el('rect', {
        x: c * state.cellSize,
        y: r * state.cellSize,
        width: state.cellSize,
        height: state.cellSize,
        class: cls,
        'data-cx': c, 'data-cy': r,
      });
      cellLayer.appendChild(rc);
    }
  }
  return cellLayer;
}

export function appendStartGoal(svg, state) {
  svg.appendChild(el('rect', {
    x: state.start.cx * state.cellSize,
    y: state.start.cy * state.cellSize,
    width: state.cellSize, height: state.cellSize,
    class: 'cell-bg cell-start',
    'data-role': 'start',
  }));
  svg.appendChild(el('rect', {
    x: state.goal.cx * state.cellSize,
    y: state.goal.cy * state.cellSize,
    width: state.cellSize, height: state.cellSize,
    class: 'cell-bg cell-goal',
    'data-role': 'goal',
  }));
}
