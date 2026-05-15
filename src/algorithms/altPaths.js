// ═══════════════════════ ALTERNATIVE PATHS ══════════════════════════════════
// For the Anatomy view we want to show "the route A* rejected". We compute two
// extra A* runs that are forbidden from using interior cells on one side of the
// start→goal axis, surfacing the next-best route on each side.

import { heuristic, neighborsList } from './heuristics.js';
import { MinHeap } from './minHeap.js';
import { isBlocked } from './astar.js';
import { collapseColinear } from './pathPostProcess.js';

export function findAltPaths(state, chosenPath) {
  if (!chosenPath || chosenPath.length < 4) {
    return { above: null, below: null, chosenCost: 0 };
  }

  const chosenCost = chosenPath[chosenPath.length - 1].g || 0;
  const sx = state.start.cx, sy = state.start.cy;
  const gx = state.goal.cx,  gy = state.goal.cy;
  const lineX = gx - sx, lineY = gy - sy;

  function side(cx, cy) {
    return lineX * (cy - sy) - lineY * (cx - sx);
  }

  const interior = chosenPath.slice(1, -1);
  const interiorLeft  = new Set();
  const interiorRight = new Set();
  for (const p of interior) {
    const s = side(p.cx, p.cy);
    const idx = p.cy * state.cols + p.cx;
    if (s > 0) interiorLeft.add(idx);
    if (s < 0) interiorRight.add(idx);
  }

  function astarWithExtra(extraBlocked) {
    const cols = state.cols, rows = state.rows, total = cols * rows;
    const gScore   = new Float64Array(total); gScore.fill(Infinity);
    const cameFrom = new Int32Array(total);   cameFrom.fill(-1);
    const closed   = new Uint8Array(total);
    const inOpen   = new Uint8Array(total);
    const startIdx = state.start.cy * cols + state.start.cx;
    const goalIdx  = state.goal.cy  * cols + state.goal.cx;
    if (isBlocked(state, state.start.cx, state.start.cy) ||
        isBlocked(state, state.goal.cx,  state.goal.cy)) return null;
    gScore[startIdx] = 0;
    const h0 = heuristic(state.heuristic, sx, sy, gx, gy, state.hWeight);
    const open = new MinHeap();
    open.push({ idx: startIdx, f: h0, h: h0 });
    inOpen[startIdx] = 1;
    const neighbors = neighborsList(state.connectivity);
    while (open.size()) {
      const cur = open.pop();
      if (closed[cur.idx]) continue;
      closed[cur.idx] = 1;
      inOpen[cur.idx] = 0;
      if (cur.idx === goalIdx) {
        const cells = [];
        let i = cur.idx;
        while (i !== -1) {
          const cx = i % cols, cy = (i - cx) / cols;
          cells.push({ cx, cy, g: gScore[i] });
          i = cameFrom[i];
        }
        cells.reverse();
        return { path: cells, cost: gScore[goalIdx] };
      }
      const cx = cur.idx % cols, cy = (cur.idx - cx) / cols;
      const gCur = gScore[cur.idx];
      for (const [dx, dy, cost] of neighbors) {
        const ncx = cx + dx, ncy = cy + dy;
        if (ncx < 0 || ncy < 0 || ncx >= cols || ncy >= rows) continue;
        const nIdx = ncy * cols + ncx;
        if (closed[nIdx] || state.blocked[nIdx] || extraBlocked.has(nIdx)) continue;
        if (dx !== 0 && dy !== 0 && state.cornerCut === 0) {
          if (state.blocked[cy * cols + ncx]) continue;
          if (state.blocked[ncy * cols + cx]) continue;
        }
        const terrainMul = (state.terrain && state.terrain[nIdx]) ? 3 : 1;
        const tentative = gCur + cost * terrainMul;
        if (tentative < gScore[nIdx]) {
          gScore[nIdx] = tentative;
          cameFrom[nIdx] = cur.idx;
          const h = heuristic(state.heuristic, ncx, ncy, gx, gy, state.hWeight);
          open.push({ idx: nIdx, f: tentative + h, h });
          inOpen[nIdx] = 1;
        }
      }
    }
    return null;
  }

  function dominantSide(pathCells) {
    let pos = 0, neg = 0;
    for (const p of pathCells.slice(1, -1)) {
      const s = side(p.cx, p.cy);
      if (s > 0) pos++; else if (s < 0) neg++;
    }
    return pos >= neg ? 'above' : 'below';
  }

  function isGenuineAlt(pathCells) {
    if (!pathCells || pathCells.length < 2) return false;
    for (const p of pathCells.slice(1, -1)) {
      if (Math.abs(side(p.cx, p.cy)) > 0) return true;
    }
    return false;
  }

  const aboveResult = astarWithExtra(interiorRight);
  const belowResult = astarWithExtra(interiorLeft);

  const above = (aboveResult && aboveResult.path && isGenuineAlt(aboveResult.path))
    ? { cells: collapseColinear(aboveResult.path), cost: aboveResult.cost,
        actualSide: dominantSide(aboveResult.path) }
    : null;

  const below = (belowResult && belowResult.path && isGenuineAlt(belowResult.path))
    ? { cells: collapseColinear(belowResult.path), cost: belowResult.cost,
        actualSide: dominantSide(belowResult.path) }
    : null;

  if (above && below && above.actualSide === below.actualSide) {
    if (above.cost <= below.cost) return { above, below: null, chosenCost };
    else                          return { above: null, below, chosenCost };
  }

  return { above, below, chosenCost };
}
