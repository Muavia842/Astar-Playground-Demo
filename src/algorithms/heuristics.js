// ═══════════════════════ HEURISTICS ═════════════════════════════════════════
// All distance heuristics used by A*. Each takes grid coordinates and a weight.

const SQRT2 = Math.SQRT2;

export function heuristic(name, ax, ay, bx, by, weight) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  let h;
  switch (name) {
    case 'manhattan': h = dx + dy; break;
    case 'octile':    h = (dx + dy) + (SQRT2 - 2) * Math.min(dx, dy); break;
    case 'euclidean': h = Math.sqrt(dx * dx + dy * dy); break;
    case 'chebyshev': h = Math.max(dx, dy); break;
    case 'zero':      h = 0; break;
    default:          h = dx + dy;
  }
  return h * weight;
}

export function neighborsList(conn) {
  const ortho = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]];
  const diag  = [[1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2]];
  return conn === 8 ? ortho.concat(diag) : ortho;
}
