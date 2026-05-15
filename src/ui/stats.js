// ═══════════════════════ STATS PANEL + QUICK STATS ═════════════════════════

import { collapseColinear, stringPull } from '../algorithms/pathPostProcess.js';

export function updateStats(state, result) {
  const stats = document.getElementById('stats');
  let rawLen = 0, corners = 0, simplifiedCorners = 0;
  if (result.path) {
    rawLen = result.path.length;
    const collapsed  = collapseColinear(result.path);
    const simplified = stringPull(state, result.path);
    corners           = Math.max(0, collapsed.length - 2);
    simplifiedCorners = Math.max(0, simplified.length - 2);
  }
  if (state.mode === 'playground') {
    stats.innerHTML = `
      <div class="stat"><span class="k">Cells expanded</span><span class="v">${result.expanded}</span></div>
      <div class="stat"><span class="k">Raw path length</span><span class="v">${rawLen}</span></div>
      <div class="stat"><span class="k">Collapsed corners</span><span class="v">${corners}</span></div>
      <div class="stat"><span class="k">String-pulled corners</span><span class="v">${simplifiedCorners}</span></div>
      <div class="stat"><span class="k">Grid</span><span class="v">${state.cols}×${state.rows}</span></div>
    `;
  } else {
    stats.innerHTML = `
      <div class="stat"><span class="k">Cells expanded</span><span class="v">${result.expanded}</span></div>
      <div class="stat"><span class="k">Path cells (raw)</span><span class="v">${rawLen}</span></div>
      <div class="stat"><span class="k">Direction changes</span><span class="v">${corners}</span></div>
      <div class="stat"><span class="k">Grid</span><span class="v">${state.cols}×${state.rows}</span></div>
    `;
  }
  updateQuickStats(state, result, { rawLen, corners });
}

function updateQuickStats(state, result, { rawLen, corners }) {
  const qs = document.getElementById('quickstats');
  if (!qs) return;
  if (!result.path) {
    qs.innerHTML = `<span class="qs">No path</span>`;
    return;
  }
  qs.innerHTML = `
    <span class="qs"><b>${result.expanded}</b> expanded</span>
    <span class="qs"><b>${rawLen}</b> steps</span>
    <span class="qs"><b>${corners}</b> corners</span>
    <span class="qs">${state.cols}×${state.rows}</span>
  `;
}
