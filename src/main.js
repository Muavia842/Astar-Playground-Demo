// ═══════════════════════ MAIN — boot + render dispatcher ═══════════════════

import { state, waypoints, simRef } from './state.js';
import { fitToStage } from './ui/layout.js';
import { renderPlaygroundMode } from './render/playgroundMode.js';
import { renderAnatomyMode } from './render/anatomyMode.js';
import { renderSimMode, simStop } from './render/simulationMode.js';
import { renderCompareMode, compareConfig } from './render/compareMode.js';
import { wireControls } from './ui/controls.js';
// (Share/URL-hash feature removed — see git history if you want it back.)
import { wireSimControls } from './ui/simControls.js';
import { wirePresets } from './ui/presets.js';
import { wireModeButtons, switchMode } from './ui/modes.js';
import { wireGridInteractions } from './interactions/paint.js';
import { initTheme, wireThemeToggle } from './ui/theme.js';
import { wireSidebarToggle } from './ui/sidebar.js';
import { wireCellTooltip, hideCellTooltip } from './ui/cellTooltip.js';
import { wireScenarioLibrary } from './ui/scenarios.js';
import { wireExportButton } from './ui/exportImage.js';
import { wireCompareControls } from './ui/compareControls.js';
import { wireShortcuts, openCheatsheet } from './ui/shortcuts.js';
import { maybeAutoStartTour, startTour } from './ui/tour.js';

const svg = document.getElementById('grid');

function render() {
  if (state.mode === 'simulation') {
    renderSimMode(svg, state, waypoints, simRef, render);
  } else if (state.mode === 'anatomy') {
    renderAnatomyMode(svg, state, waypoints, simRef, render);
  } else if (state.mode === 'compare') {
    renderCompareMode(state);
  } else {
    renderPlaygroundMode(svg, state, waypoints, simRef, render);
  }
}

// Cancel any active simulation playback when the user edits the grid while
// in simulation mode — the frames are now stale.
function onPaintInSim() {
  simStop(simRef);
  simRef.active = false;
}

// ── Boot ─────────────────────────────────────────────────────────────────────
initTheme();
wireThemeToggle();
wireSidebarToggle(() => {
  if (state.mode !== 'compare') fitToStage(state);
  render();
});

fitToStage(state);

wireControls(state, render);
wireSimControls(state, waypoints, simRef, render);
wirePresets(state, waypoints, simRef, render);
wireModeButtons(state, waypoints, simRef, render);
wireGridInteractions(svg, state, waypoints, simRef, render, onPaintInSim);
// Compare-mode SVGs also paint into the shared state; clicks on either grid
// update both. The global mousemove/mouseup listeners are attached only once.
const compareA = document.getElementById('compare-a');
const compareB = document.getElementById('compare-b');
if (compareA) wireGridInteractions(compareA, state, waypoints, simRef, render, onPaintInSim);
if (compareB) wireGridInteractions(compareB, state, waypoints, simRef, render, onPaintInSim);
wireCellTooltip(svg, state, simRef);
wireScenarioLibrary(state, waypoints, simRef, render, simStop);
wireExportButton();
wireCompareControls(render);
wireShortcuts(state, waypoints, simRef, render);
const helpBtn = document.getElementById('help-btn');
if (helpBtn) helpBtn.addEventListener('click', () => openCheatsheet());

window.addEventListener('resize', () => {
  // In compare mode, the grid dimensions are user-controlled and we just
  // re-render so the fitted cell size adapts to the new viewport.
  if (state.mode === 'compare') { render(); return; }
  fitToStage(state);
  render();
});

// Force the initial mode sections visible and render
state.mode = '';
switchMode('playground', state, waypoints, simRef, render);

// First-run tour auto-opens once; manual replay via a "?" help button later.
maybeAutoStartTour();

// Expose startTour for users who want to replay it (e.g. via a "?" link).
window.startAstarTour = startTour;
