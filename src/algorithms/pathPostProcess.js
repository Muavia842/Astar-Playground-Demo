// ═══════════════════════ PATH POST-PROCESSING ══════════════════════════════
// Two complementary smoothings applied to A*'s raw cell sequence:
//   collapseColinear  — drops cells that lie on a straight run (only corners stay)
//   stringPull        — drops corners that have line-of-sight to a later cell

import { isBlocked } from './astar.js';

export function collapseColinear(cells) {
  if (cells.length <= 2) return cells.slice();
  const out = [cells[0]];
  for (let i = 1; i < cells.length - 1; i++) {
    const a = cells[i - 1], b = cells[i], c = cells[i + 1];
    if ((b.cx - a.cx) * (c.cy - a.cy) - (b.cy - a.cy) * (c.cx - a.cx) !== 0) out.push(b);
  }
  out.push(cells[cells.length - 1]);
  return out;
}

export function lineOfSight(state, ax, ay, bx, by) {
  let x0 = ax, y0 = ay, x1 = bx, y1 = by;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  while (true) {
    if (isBlocked(state, x0, y0)) return false;
    if (x0 === x1 && y0 === y1) return true;
    const e2 = err * 2;
    let mx = false, my = false;
    if (e2 > -dy) { err -= dy; x0 += sx; mx = true; }
    if (e2 <  dx) { err += dx; y0 += sy; my = true; }
    if (mx && my && state.cornerCut === 0) {
      if (isBlocked(state, x0 - sx, y0)) return false;
      if (isBlocked(state, x0, y0 - sy)) return false;
    }
  }
}

export function stringPull(state, cells) {
  if (cells.length <= 2) return cells.slice();
  const out = [cells[0]];
  let anchor = 0;
  for (let i = 2; i < cells.length; i++) {
    if (!lineOfSight(state, cells[anchor].cx, cells[anchor].cy, cells[i].cx, cells[i].cy)) {
      out.push(cells[i - 1]);
      anchor = i - 1;
    }
  }
  out.push(cells[cells.length - 1]);
  return out;
}
