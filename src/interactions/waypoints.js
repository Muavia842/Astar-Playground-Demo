// ═══════════════════════ WAYPOINTS ═════════════════════════════════════════
// Renders the invisible overlay along the path that intercepts drags to add
// waypoints, plus the visible draggable waypoint dots. Right-click on a dot
// removes it.

import { el, cellCenter, pointsToPath } from '../render/svg.js';
import { runAStar } from '../algorithms/astar.js';
import { getDrag, setDrag } from './paint.js';

export function appendWaypointLayer(svg, state, waypoints, fullPath, enableHover, render, onAnatomyHover) {
  if (!fullPath || fullPath.length < 2) return;

  const overlay = el('path', {
    d: pointsToPath(state, fullPath),
    class: 'path-drag-zone',
    'data-path-overlay': '1',
  });
  svg.appendChild(overlay);

  // ── Waypoint insertion on mousedown ────────────────────────────────────
  overlay.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();

    const rect = svg.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let bestIdx = 0, bestD = Infinity;
    for (let i = 0; i < fullPath.length; i++) {
      const cc = cellCenter(state, fullPath[i].cx, fullPath[i].cy);
      const d = (cc.x - mx) ** 2 + (cc.y - my) ** 2;
      if (d < bestD) { bestD = d; bestIdx = i; }
    }

    const clickedCell = fullPath[bestIdx];
    if (clickedCell.cx === state.start.cx && clickedCell.cy === state.start.cy) return;
    if (clickedCell.cx === state.goal.cx  && clickedCell.cy === state.goal.cy) return;

    const existingWpIdx = waypoints.findIndex(w => w.cx === clickedCell.cx && w.cy === clickedCell.cy);
    if (existingWpIdx !== -1) {
      setDrag({ mode: 'waypoint', wpIdx: existingWpIdx });
      return;
    }

    // Find which segment of the anchor chain was clicked by summing
    // per-segment path lengths until we pass bestIdx.
    const anchors = [state.start, ...waypoints, state.goal];
    let insertAfter = anchors.length - 1;
    {
      const savedStart = state.start, savedGoal = state.goal;
      let pathOffset = 0;
      for (let seg = 0; seg < anchors.length - 1; seg++) {
        state.start = anchors[seg];
        state.goal  = anchors[seg + 1];
        const segResult = runAStar(state);
        state.start = savedStart;
        state.goal  = savedGoal;
        const segLen = segResult.path
          ? (seg === 0 ? segResult.path.length : segResult.path.length - 1)
          : 1;
        pathOffset += segLen;
        if (bestIdx < pathOffset) { insertAfter = seg + 1; break; }
      }
    }

    waypoints.splice(insertAfter - 1, 0, { cx: clickedCell.cx, cy: clickedCell.cy });
    setDrag({ mode: 'waypoint', wpIdx: insertAfter - 1 });
    render();
  });

  // ── Anatomy hover (only wired in anatomy mode) ─────────────────────────
  if (enableHover) {
    overlay.addEventListener('mousemove', e => {
      const drag = getDrag();
      if (drag && drag.mode === 'waypoint') return;
      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      let best = -1, bestD = Infinity;
      for (let i = 0; i < fullPath.length; i++) {
        const cc = cellCenter(state, fullPath[i].cx, fullPath[i].cy);
        const d = (cc.x - mx) ** 2 + (cc.y - my) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
      if (best !== state.hoverStep) {
        state.hoverStep = best;
        if (onAnatomyHover) onAnatomyHover();
      }
    });

    overlay.addEventListener('mouseleave', () => {
      const drag = getDrag();
      if (drag && drag.mode === 'waypoint') return;
      if (state.hoverStep !== -1) {
        state.hoverStep = -1;
        if (onAnatomyHover) onAnatomyHover();
      }
    });
  }

  // ── Waypoint dots ──────────────────────────────────────────────────────
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    const cc = cellCenter(state, wp.cx, wp.cy);
    const dot = el('circle', {
      cx: cc.x, cy: cc.y, r: 7,
      class: 'waypoint-dot',
      'data-wp': i,
      'data-path-overlay': '1',
    });

    dot.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      waypoints.splice(i, 1);
      render();
    });

    dot.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      setDrag({ mode: 'waypoint', wpIdx: i });
    });

    svg.appendChild(dot);
  }
}
