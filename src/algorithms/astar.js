// ═══════════════════════ A* CORE ════════════════════════════════════════════
// Pure functions over a `state` object that describes the current scenario.
// Returns the path (or null), open/closed sets, scores, and a frame-by-frame
// trace so the simulation mode can replay each expansion.

import { heuristic, neighborsList } from './heuristics.js';
import { MinHeap } from './minHeap.js';

export function isBlocked(state, cx, cy) {
  if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return true;
  return state.blocked[cy * state.cols + cx] === 1;
}

// Full A* — returns path + per-cell scores + simulation frames.
export function runAStar(state) {
  const cols = state.cols, rows = state.rows, total = cols * rows;
  const gScore   = new Float64Array(total); gScore.fill(Infinity);
  const fScore   = new Float64Array(total); fScore.fill(Infinity);
  const hScore   = new Float64Array(total); hScore.fill(Infinity);
  const cameFrom = new Int32Array(total);   cameFrom.fill(-1);
  const closed   = new Uint8Array(total);
  const inOpen   = new Uint8Array(total);
  const simFrames = [];

  const startIdx = state.start.cy * cols + state.start.cx;
  const goalIdx  = state.goal.cy  * cols + state.goal.cx;

  if (isBlocked(state, state.start.cx, state.start.cy) ||
      isBlocked(state, state.goal.cx,  state.goal.cy)) {
    return { path: null, closedSet: closed, openSet: inOpen, expanded: 0, gScore, fScore, hScore, simFrames };
  }
  if (startIdx === goalIdx) {
    return {
      path: [{ cx: state.start.cx, cy: state.start.cy }],
      closedSet: closed, openSet: inOpen, expanded: 0, gScore, fScore, hScore, simFrames,
    };
  }

  gScore[startIdx] = 0;
  const h0 = heuristic(state.heuristic, state.start.cx, state.start.cy, state.goal.cx, state.goal.cy, state.hWeight);
  fScore[startIdx] = h0;
  hScore[startIdx] = h0;
  const open = new MinHeap();
  open.push({ idx: startIdx, f: h0, h: h0 });
  inOpen[startIdx] = 1;

  const neighbors = neighborsList(state.connectivity);
  let expanded = 0;

  while (open.size()) {
    const cur = open.pop();
    if (closed[cur.idx]) continue;
    closed[cur.idx] = 1;
    inOpen[cur.idx] = 0;
    expanded++;

    const closedSnap = closed.slice();
    const openSnap   = inOpen.slice();
    const gSnap      = gScore.slice();
    const fSnap      = fScore.slice();
    const hSnap      = hScore.slice();

    if (cur.idx === goalIdx) {
      const cells = [];
      let i = cur.idx;
      while (i !== -1) {
        const cx = i % cols, cy = (i - cx) / cols;
        cells.push({ cx, cy, g: gScore[i], f: fScore[i], h: hScore[i] });
        i = cameFrom[i];
      }
      cells.reverse();
      simFrames.push({
        curIdx: cur.idx, curF: cur.f, curG: gScore[cur.idx], curH: hScore[cur.idx],
        closed: closedSnap, open: openSnap, g: gSnap, f: fSnap, h: hSnap,
        openSize: open.size(), expanded, done: true, path: cells,
      });
      return { path: cells, closedSet: closed, openSet: inOpen, expanded, gScore, fScore, hScore, simFrames };
    }

    const cx = cur.idx % cols, cy = (cur.idx - cx) / cols;
    const gCur = gScore[cur.idx];
    const newlyAdded = [];

    for (const [dx, dy, cost] of neighbors) {
      const ncx = cx + dx, ncy = cy + dy;
      if (ncx < 0 || ncy < 0 || ncx >= cols || ncy >= rows) continue;
      const nIdx = ncy * cols + ncx;
      if (closed[nIdx] || state.blocked[nIdx]) continue;
      if (dx !== 0 && dy !== 0 && state.cornerCut === 0) {
        if (state.blocked[cy * cols + ncx]) continue;
        if (state.blocked[ncy * cols + cx]) continue;
      }
      // Per-cell terrain multiplies the step cost. Lets users paint
      // "expensive" terrain that A* prefers to avoid (but can pass through).
      const terrainMul = (state.terrain && state.terrain[nIdx]) ? 3 : 1;
      const tentative = gCur + cost * terrainMul;
      if (tentative < gScore[nIdx]) {
        gScore[nIdx] = tentative;
        cameFrom[nIdx] = cur.idx;
        const h = heuristic(state.heuristic, ncx, ncy, state.goal.cx, state.goal.cy, state.hWeight);
        fScore[nIdx] = tentative + h;
        hScore[nIdx] = h;
        open.push({ idx: nIdx, f: tentative + h, h });
        inOpen[nIdx] = 1;
        newlyAdded.push(nIdx);
      }
    }

    simFrames.push({
      curIdx: cur.idx, curF: cur.f, curG: gScore[cur.idx], curH: hScore[cur.idx],
      closed: closedSnap, open: openSnap, g: gSnap, f: fSnap, h: hSnap,
      openSize: open.size(), expanded, newlyAdded, done: false,
    });
  }

  return { path: null, closedSet: closed, openSet: inOpen, expanded, gScore, fScore, hScore, simFrames };
}

// Chained A* across waypoints: start → wp[0] → … → goal.
// closedSet / openSet / simFrames are merged so downstream UI works unchanged.
export function runAStarChained(state, waypoints) {
  const anchors = [state.start, ...waypoints, state.goal];
  if (anchors.length === 2) return runAStar(state); // fast path

  const savedStart = state.start;
  const savedGoal  = state.goal;

  let mergedPath     = null;
  let mergedClosed   = new Uint8Array(state.cols * state.rows);
  let mergedOpen     = new Uint8Array(state.cols * state.rows);
  let mergedExpanded = 0;
  let mergedFrames   = [];
  let failed         = false;

  for (let i = 0; i < anchors.length - 1; i++) {
    state.start = anchors[i];
    state.goal  = anchors[i + 1];
    const seg = runAStar(state);
    mergedExpanded += seg.expanded;
    for (let k = 0; k < mergedClosed.length; k++) {
      if (seg.closedSet[k]) mergedClosed[k] = 1;
      if (seg.openSet[k])   mergedOpen[k]   = 1;
    }
    mergedFrames = mergedFrames.concat(seg.simFrames || []);
    if (!seg.path) { failed = true; break; }
    const segPath = i === 0 ? seg.path : seg.path.slice(1);
    mergedPath = mergedPath ? mergedPath.concat(segPath) : segPath;
  }

  state.start = savedStart;
  state.goal  = savedGoal;

  // Per-cell score arrays from chained segments can't be reconciled into a
  // single array (a cell may be touched by multiple segments). Return arrays
  // pre-filled with Infinity so any "show f-scores" overlay treats them as
  // unavailable rather than printing "0".
  const noScores = () => {
    const a = new Float64Array(state.cols * state.rows);
    a.fill(Infinity);
    return a;
  };
  return {
    path:      failed ? null : mergedPath,
    closedSet: mergedClosed,
    openSet:   mergedOpen,
    expanded:  mergedExpanded,
    gScore:    noScores(),
    fScore:    noScores(),
    hScore:    noScores(),
    simFrames: mergedFrames,
  };
}
