// ═══════════════════════ CONTROLS WIRING ═══════════════════════════════════
// Sidebar inputs: cell size, A* settings (connectivity, corner cut, heuristic,
// weight), and the per-mode "Show" toggles.

import { fitToStage } from './layout.js';

export function wireControls(state, render) {
  document.getElementById('cellSize').addEventListener('input', e => {
    state.cellSize = +e.target.value;
    document.getElementById('cellSizeVal').textContent = state.cellSize;
    fitToStage(state);
    render();
  });

  document.getElementById('connectivity').addEventListener('change', e => {
    state.connectivity = +e.target.value;
    render();
  });

  document.getElementById('cornerCut').addEventListener('change', e => {
    state.cornerCut = +e.target.value;
    render();
  });

  document.getElementById('heuristic').addEventListener('change', e => {
    state.heuristic = e.target.value;
    render();
  });

  document.getElementById('hWeight').addEventListener('input', e => {
    state.hWeight = +e.target.value / 10;
    document.getElementById('hWeightVal').textContent = state.hWeight.toFixed(1);
    render();
  });

  document.querySelectorAll('.toggle').forEach(t => {
    const flip = () => {
      const flag = t.getAttribute('data-flag');
      state[flag] = !state[flag];
      t.classList.toggle('on', state[flag]);
      t.setAttribute('aria-checked', state[flag] ? 'true' : 'false');
      render();
    };
    t.addEventListener('click', flip);
    t.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    });
  });
}

/**
 * Mirror state values back into the form controls. Used after a scenario or
 * preset programmatically mutates state so the sidebar UI stays in sync.
 */
export function syncControlsFromState(state) {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  };
  set('connectivity', state.connectivity);
  set('cornerCut',    state.cornerCut);
  set('heuristic',    state.heuristic);
  set('hWeight',      Math.round(state.hWeight * 10));
  const hwVal = document.getElementById('hWeightVal');
  if (hwVal) hwVal.textContent = state.hWeight.toFixed(1);
}
