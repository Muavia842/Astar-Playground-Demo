// ═══════════════════════ PSEUDOCODE PANEL ═══════════════════════════════════
// Renders A*'s algorithm as line-by-line pseudocode, and highlights the line
// that corresponds to the current simulation frame.
//
// The mapping is deliberately coarse — we don't try to single-step *within* a
// frame. A frame represents a complete pop-and-expand cycle, so we highlight
// either "if current == goal" (when done) or "for each neighbor" (otherwise).

const LINES = [
  { phase: 'init',  text: 'open  ← min-heap with start' },
  { phase: 'init',  text: 'closed ← {}' },
  { phase: 'init',  text: 'g[start] ← 0,   f[start] ← h(start, goal)' },
  { phase: 'loop',  text: 'while open is not empty:' },
  { phase: 'pop',   text: '    current ← pop lowest-f node from open' },
  { phase: 'goal',  text: '    if current == goal:   return reconstruct(current)' },
  { phase: 'close', text: '    closed.add(current)' },
  { phase: 'nbrs',  text: '    for each neighbor n of current:' },
  { phase: 'nbrs',  text: '        tentative_g ← g[current] + cost(current, n)' },
  { phase: 'nbrs',  text: '        if tentative_g < g[n]:' },
  { phase: 'nbrs',  text: '            cameFrom[n] ← current' },
  { phase: 'nbrs',  text: '            g[n] ← tentative_g' },
  { phase: 'nbrs',  text: '            f[n] ← g[n] + h(n, goal)' },
  { phase: 'nbrs',  text: '            if n not in open: open.push(n)' },
  { phase: 'fail',  text: 'return null   // no path' },
];

/**
 * Phase shown when the simulation is at a given frame.
 *   - First frame (or no frame yet): highlight the pop line.
 *   - frame.done    → highlight the goal-check line.
 *   - frame.newlyAdded.length > 0 → highlight the neighbor loop.
 *   - otherwise     → highlight close (current cell has no new neighbours).
 */
function phaseForFrame(frame) {
  if (!frame) return 'pop';
  if (frame.done) return 'goal';
  if (frame.newlyAdded && frame.newlyAdded.length > 0) return 'nbrs';
  return 'close';
}

let initialRendered = false;

export function renderPseudocode() {
  const host = document.getElementById('pseudo-code');
  if (!host) return;
  host.innerHTML = LINES.map((l, i) =>
    `<div class="pseudo-line" data-phase="${l.phase}" data-i="${i}">${escape(l.text)}</div>`
  ).join('');
  initialRendered = true;
}

export function highlightFrame(frame) {
  if (!initialRendered) renderPseudocode();
  const phase = phaseForFrame(frame);
  document.querySelectorAll('#pseudo-code .pseudo-line').forEach(el => {
    el.classList.toggle('active', el.getAttribute('data-phase') === phase);
  });
}

export function resetPseudocode() {
  if (!initialRendered) renderPseudocode();
  document.querySelectorAll('#pseudo-code .pseudo-line').forEach(el => {
    el.classList.remove('active');
  });
}

function escape(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
