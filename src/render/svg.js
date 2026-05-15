// ═══════════════════════ SVG HELPERS ════════════════════════════════════════
// Tiny utilities for building SVG nodes and converting grid coords → pixels.

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs) {
  const e = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

export function cellCenter(state, cx, cy) {
  return { x: (cx + 0.5) * state.cellSize, y: (cy + 0.5) * state.cellSize };
}

export function pointsToPath(state, pts) {
  return pts.map((p, i) => {
    const c = cellCenter(state, p.cx, p.cy);
    return `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }).join(' ');
}
