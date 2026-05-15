// ═══════════════════════ MODE SWITCHING ════════════════════════════════════
// Maps each mode to the sidebar sections it should expose, and resets any
// per-mode UI state when crossing boundaries.

import { simStop } from '../render/simulationMode.js';
import { renderLegend } from './legend.js';
import { setTip } from './tip.js';
import { renderPseudocode, resetPseudocode } from './pseudocode.js';
import { clearOpenSet } from './openSetInspector.js';

export const MODE_SECTIONS = {
  playground: ['sec-playground-show'],
  anatomy:    ['sec-anatomy-show', 'sec-anatomy-panel'],
  simulation: [
    'sec-simulation-show',
    'sec-simulation-controls',
    'sec-simulation-pseudocode',
    'sec-simulation-openset',
  ],
  compare: ['sec-compare-a', 'sec-compare-b', 'sec-compare-delta'],
};

export const MODE_TITLES = {
  playground: 'A* Playground',
  anatomy:    'A* Path Anatomy',
  simulation: 'A* Step-by-Step',
  compare:    'A* Side-by-Side',
};

const MODE_TIPS = {
  playground: 'Left-drag to paint walls • right-drag to paint high-cost terrain • drag start/goal to move.',
  anatomy:    'Hover the chosen path to inspect each step\'s g, h, f — and compare with the rejected alternatives.',
  simulation: 'Press Play (or Step) and watch A* expand cells in order — each frame explains why that cell was picked.',
  compare:    'Same map, two configurations. Edit walls in either grid to update both — the Δ panel shows the gap.',
};

export function switchMode(newMode, state, waypoints, simRef, render) {
  if (newMode === state.mode) return;

  simStop(simRef);
  if (state.mode === 'simulation') {
    simRef.active = false;
    simRef.frameIdx = 0;
  }
  if (state.mode === 'anatomy') {
    state.hoverStep = -1;
  }
  waypoints.length = 0;

  state.mode = newMode;

  // Toggle the single-grid SVG vs the compare-stage row.
  // Use inline `display` (rather than the `hidden` attribute) because the
  // base CSS for #grid / #compare-stage sets `display: block|flex`, which
  // wins the specificity tie against attribute selectors. Inline style is
  // higher priority than any non-!important stylesheet rule.
  const singleGrid    = document.getElementById('grid');
  const compareStage  = document.getElementById('compare-stage');
  if (singleGrid && compareStage) {
    if (newMode === 'compare') {
      singleGrid.style.display = 'none';
      compareStage.style.display = '';   // restore default (= 'flex' from CSS)
      compareStage.removeAttribute('hidden');
    } else {
      singleGrid.style.display = '';     // restore default (= 'block' from CSS)
      singleGrid.removeAttribute('hidden');
      compareStage.style.display = 'none';
    }
  }

  document.querySelectorAll('.mode-btn').forEach(btn => {
    const isActive = btn.getAttribute('data-mode') === newMode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  document.getElementById('side-title').textContent = MODE_TITLES[newMode];

  document.querySelectorAll('.side-section').forEach(sec => sec.classList.remove('visible'));
  (MODE_SECTIONS[newMode] || []).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('visible');
  });

  renderLegend(newMode);
  setTip(MODE_TIPS[newMode]);

  if (newMode === 'simulation') {
    document.getElementById('sim-explain').textContent = 'Press Play or Step to start the simulation.';
    document.getElementById('sim-progress').textContent = 'Frame 0 / 0';
    document.getElementById('sim-scrubber').value = 0;
    renderPseudocode();
    resetPseudocode();
    clearOpenSet();
  }

  render();
}

export function wireModeButtons(state, waypoints, simRef, render) {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchMode(btn.getAttribute('data-mode'), state, waypoints, simRef, render);
    });
  });
}
