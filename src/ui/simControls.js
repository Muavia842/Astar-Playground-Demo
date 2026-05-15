// ═══════════════════════ SIMULATION CONTROL WIRING ═════════════════════════

import {
  rebuildSim, simStart, simStop, renderSimFrame,
} from '../render/simulationMode.js';
import { resetPseudocode } from './pseudocode.js';
import { clearOpenSet } from './openSetInspector.js';

export function wireSimControls(state, waypoints, simRef, render) {
  document.getElementById('sim-play').addEventListener('click', () => {
    if (!simRef.active) {
      simRef.active = true;
      rebuildSim(state, waypoints, simRef);
    }
    simStart(state, waypoints, simRef);
  });

  document.getElementById('sim-pause').addEventListener('click', () => {
    simStop(simRef);
  });

  document.getElementById('sim-step').addEventListener('click', () => {
    simStop(simRef);
    if (!simRef.active || simRef.frames.length === 0) {
      simRef.active = true;
      rebuildSim(state, waypoints, simRef);
    }
    if (simRef.frameIdx < simRef.frames.length - 1) simRef.frameIdx++;
    renderSimFrame(state, waypoints, simRef);
  });

  document.getElementById('sim-reset').addEventListener('click', () => {
    simStop(simRef);
    simRef.active = false;
    simRef.frameIdx = 0;
    document.getElementById('sim-explain').textContent = 'Press Play or Step to start the simulation.';
    document.getElementById('sim-progress').textContent = `Frame 0 / ${simRef.frames.length}`;
    document.getElementById('sim-scrubber').value = 0;
    resetPseudocode();
    clearOpenSet();
    render();
  });

  document.getElementById('sim-scrubber').addEventListener('input', e => {
    simStop(simRef);
    if (!simRef.active) { simRef.active = true; rebuildSim(state, waypoints, simRef); }
    simRef.frameIdx = +e.target.value;
    renderSimFrame(state, waypoints, simRef);
  });

  document.getElementById('sim-speed').addEventListener('input', e => {
    simRef.speed = +e.target.value;
    document.getElementById('sim-speed-val').textContent = simRef.speed;
    if (simRef.timer) simStart(state, waypoints, simRef);
  });
}
