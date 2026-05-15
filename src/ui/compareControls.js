// ═══════════════════════ COMPARE MODE CONTROLS ════════════════════════════
// Wires the per-side heuristic + weight selectors into compareConfig and
// triggers a re-render via the supplied callback.

import { compareConfig } from '../render/compareMode.js';

export function wireCompareControls(render) {
  const wireSide = (sideKey, heuristicId, weightId, weightValId) => {
    const hSel = document.getElementById(heuristicId);
    const wIn  = document.getElementById(weightId);
    const wVal = document.getElementById(weightValId);
    if (!hSel || !wIn) return;

    // Initialize from current compareConfig so the UI reflects defaults.
    hSel.value = compareConfig[sideKey].heuristic;
    wIn.value  = Math.round(compareConfig[sideKey].hWeight * 10);
    if (wVal) wVal.textContent = compareConfig[sideKey].hWeight.toFixed(1);

    hSel.addEventListener('change', e => {
      compareConfig[sideKey].heuristic = e.target.value;
      render();
    });
    wIn.addEventListener('input', e => {
      compareConfig[sideKey].hWeight = +e.target.value / 10;
      if (wVal) wVal.textContent = compareConfig[sideKey].hWeight.toFixed(1);
      render();
    });
  };

  wireSide('a', 'cmp-a-heuristic', 'cmp-a-weight', 'cmp-a-weight-val');
  wireSide('b', 'cmp-b-heuristic', 'cmp-b-weight', 'cmp-b-weight-val');
}
