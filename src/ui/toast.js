// ═══════════════════════ TOASTS ════════════════════════════════════════════
// Lightweight, non-blocking messages anchored under the top bar.
// Used for the "Why it mattered" callout after a simulation finishes — runs
// a silent Dijkstra on the same scenario for comparison.

import { runAStar } from '../algorithms/astar.js';

// Track which mattered-toasts have been shown so we don't nag the user.
const shownKeys = new Set();

function ensureHost() {
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    document.body.appendChild(host);
  }
  return host;
}

export function showToast(html, { ttl = 9000 } = {}) {
  const host = ensureHost();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <div class="toast-body">${html}</div>
    <button class="toast-close" aria-label="Dismiss">×</button>
  `;
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  host.appendChild(toast);
  if (ttl) setTimeout(() => { if (toast.isConnected) toast.remove(); }, ttl);
}

/**
 * If the simulation has reached the goal, compute Dijkstra's expansion count
 * for the same scenario and surface the savings. Shows at most once per
 * unique scenario (start/goal/blocked signature) within a session.
 */
export function maybeShowWhyItMatteredToast(state, simRef) {
  if (!simRef.frames || simRef.frames.length === 0) return;
  const lastFrame = simRef.frames[simRef.frames.length - 1];
  if (!lastFrame.done) return;
  // Only show once per scenario shape per session.
  const key = scenarioKey(state);
  if (shownKeys.has(key)) return;
  shownKeys.add(key);

  const astarExpanded = lastFrame.expanded;

  // Silent Dijkstra: same scenario but with zero heuristic.
  const savedHeuristic = state.heuristic;
  const savedWeight    = state.hWeight;
  state.heuristic = 'zero';
  state.hWeight   = 1.0;
  const dijkstra = runAStar(state);
  state.heuristic = savedHeuristic;
  state.hWeight   = savedWeight;

  if (!dijkstra || !dijkstra.path) return; // shouldn't happen if A* found a path
  const dijkstraExpanded = dijkstra.expanded;

  if (dijkstraExpanded <= astarExpanded) {
    // Could happen with a weighted/inadmissible heuristic that misled the
    // search. Surface this honestly — it's an interesting teaching moment.
    showToast(`
      <b>A* expanded ${astarExpanded} cells</b> on this map.<br>
      Dijkstra would have expanded <b>${dijkstraExpanded}</b> — actually fewer
      or the same. With <b>${savedHeuristic}</b> at weight ${savedWeight.toFixed(1)}×
      the heuristic didn't help here.
    `);
    return;
  }

  const ratio = dijkstraExpanded / astarExpanded;
  const ratioText = ratio >= 2 ? `~${ratio.toFixed(1)}× the work` : `${(ratio*100 - 100).toFixed(0)}% more work`;

  showToast(`
    <b>A* expanded ${astarExpanded} cells.</b> Dijkstra (no heuristic) would have
    expanded <b>${dijkstraExpanded}</b> — the heuristic saved you <b>${ratioText}</b>.
  `);
}

function scenarioKey(state) {
  // Cheap hash of blocked cells + start/goal + connectivity. Good enough for
  // session-local dedup.
  let h = 2166136261 >>> 0;
  for (let i = 0; i < state.blocked.length; i++) {
    h ^= state.blocked[i];
    h = Math.imul(h, 16777619);
  }
  return [
    h >>> 0,
    state.start.cx, state.start.cy,
    state.goal.cx,  state.goal.cy,
    state.connectivity, state.cornerCut,
    state.heuristic, state.hWeight.toFixed(2),
  ].join(':');
}
