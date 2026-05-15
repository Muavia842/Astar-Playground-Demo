// ═══════════════════════ SIMULATION MODE RENDER ════════════════════════════
// Frame-by-frame replay of A*'s expansion order. Frames are produced by the
// core A* run (see astar.js) and stored on simRef.

import { el, cellCenter, pointsToPath } from './svg.js';
import { setupSVGSize, buildCellLayer, appendStartGoal } from './grid.js';
import { runAStarChained } from '../algorithms/astar.js';
import { collapseColinear } from '../algorithms/pathPostProcess.js';
import { appendWaypointLayer } from '../interactions/waypoints.js';
import { updateStats } from '../ui/stats.js';
import { highlightFrame, resetPseudocode } from '../ui/pseudocode.js';
import { renderOpenSet, clearOpenSet } from '../ui/openSetInspector.js';
import { maybeShowWhyItMatteredToast } from '../ui/toast.js';

export function rebuildSim(state, waypoints, simRef) {
  simStop(simRef);
  const result = runAStarChained(state, waypoints);
  simRef.lastResult = result;
  simRef.frames = result.simFrames || [];
  simRef.frameIdx = 0;
  return result;
}

export function simSpeedMs(simRef) {
  return Math.round(600 / Math.pow(simRef.speed, 1.3));
}

export function simStop(simRef) {
  if (simRef.timer) { clearInterval(simRef.timer); simRef.timer = null; }
  const play  = document.getElementById('sim-play');
  const pause = document.getElementById('sim-pause');
  if (play)  play.disabled  = false;
  if (pause) pause.disabled = true;
}

export function simStart(state, waypoints, simRef) {
  simStop(simRef);
  if (simRef.frameIdx >= simRef.frames.length - 1) simRef.frameIdx = 0;
  simRef.timer = setInterval(() => {
    if (simRef.frameIdx >= simRef.frames.length - 1) {
      simStop(simRef);
      renderSimFrame(state, waypoints, simRef);
      return;
    }
    simRef.frameIdx++;
    renderSimFrame(state, waypoints, simRef);
  }, simSpeedMs(simRef));
  document.getElementById('sim-play').disabled  = true;
  document.getElementById('sim-pause').disabled = false;
}

export function renderSimMode(svg, state, waypoints, simRef, render) {
  // First entry into the mode (no frames yet): build them.
  if (!simRef.active || simRef.frames.length === 0) {
    const result = rebuildSim(state, waypoints, simRef);
    if (simRef.frames.length === 0) {
      // No path — show plain grid + an explanation.
      setupSVGSize(svg, state);
      svg.appendChild(buildCellLayer(state, result, null));
      appendStartGoal(svg, state);
      updateStats(state, result);
      document.getElementById('status').textContent = '⚠ No path found.';
      const expl = document.getElementById('sim-explain');
      if (expl) expl.textContent = 'No path found — start or goal may be blocked or walled off.';
      return;
    }
    renderSimFrame(state, waypoints, simRef);
    updateStats(state, result);
    return;
  }
  renderSimFrame(state, waypoints, simRef);
}

export function renderSimFrame(state, waypoints, simRef) {
  const svg = document.getElementById('grid');
  const frame = simRef.frames[simRef.frameIdx];
  if (!frame) return;

  const cols = state.cols, rows = state.rows;
  setupSVGSize(svg, state);

  const curCx = frame.curIdx % cols;
  const curCy = Math.floor(frame.curIdx / cols);

  svg.appendChild(buildCellLayer(state, null, frame));

  // f-score labels on cells
  if (state.showScores && state.cellSize >= 18) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (!frame.closed[idx] && !frame.open[idx] && idx !== frame.curIdx) continue;
        if (state.blocked[idx]) continue;
        const fv = frame.f[idx];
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

  appendStartGoal(svg, state);

  if (frame.done && frame.path) {
    const collapsed = collapseColinear(frame.path);
    svg.appendChild(el('path', { class: 'path-chosen', d: pointsToPath(state, collapsed) }));
    for (const p of collapsed) {
      const cc = cellCenter(state, p.cx, p.cy);
      svg.appendChild(el('circle', { class: 'marker-dot chosen', cx: cc.x, cy: cc.y, r: 3.5 }));
    }
    appendWaypointLayer(svg, state, waypoints, frame.path, false, () => {});
  }

  const scrubber = document.getElementById('sim-scrubber');
  scrubber.max   = simRef.frames.length - 1;
  scrubber.value = simRef.frameIdx;
  document.getElementById('sim-progress').textContent =
    `Frame ${simRef.frameIdx + 1} / ${simRef.frames.length}  —  Expanded: ${frame.expanded}  Open: ${frame.openSize}`;

  const gv  = frame.curG.toFixed(2);
  const hv  = frame.curH.toFixed(2);
  const fv2 = frame.curF.toFixed(2);
  let explain;
  if (frame.done) {
    explain = `<b>Goal reached!</b> Cell <b>(${curCx},${curCy})</b> is the goal.<br>
      Final path cost g&nbsp;=&nbsp;<b>${gv}</b>. A* stops here — the path with lowest f reached the goal.`;
  } else {
    const added = (frame.newlyAdded || []).length;
    explain = `<b>Expanding</b> cell <b>(${curCx},${curCy})</b> — it had the lowest
      <span class="sim-badge cur">f&nbsp;=&nbsp;${fv2}</span> in the frontier.<br>
      g&nbsp;=&nbsp;${gv} (cost so far) &nbsp;+&nbsp; h&nbsp;=&nbsp;${hv} (heuristic to goal) &nbsp;=&nbsp; f&nbsp;=&nbsp;${fv2}.<br>
      <span class="sim-badge closed">${frame.expanded} evaluated</span> &nbsp;
      <span class="sim-badge open">${frame.openSize} in frontier</span> &nbsp;
      ${added > 0 ? `→ added <b>${added}</b> neighbour${added > 1 ? 's' : ''} to frontier.` : '→ no new neighbours added.'}`;
  }
  document.getElementById('sim-explain').innerHTML = explain;

  document.getElementById('status').textContent =
    frame.done ? '✓ Simulation complete — goal found.' :
    `Simulating… expanding (${curCx},${curCy})  f=${fv2}`;

  // Phase 3 — education layer:
  //  - pseudocode highlight tracks the current frame
  //  - open-set inspector shows the next-to-be-popped candidates
  //  - "why it mattered" toast fires once when the goal is reached
  highlightFrame(frame);
  renderOpenSet(state, frame);
  if (frame.done) maybeShowWhyItMatteredToast(state, simRef);
}
