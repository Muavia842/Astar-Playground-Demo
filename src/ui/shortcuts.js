// ═══════════════════════ KEYBOARD SHORTCUTS ════════════════════════════════
// Global hotkeys for the playground. All checks bail out when the user is
// typing into an input/textarea/select so the shortcuts don't fight the
// sidebar form. The "?" key opens the cheatsheet modal which lists them all.

import { switchMode } from './modes.js';
import { simStart, simStop, rebuildSim, renderSimFrame } from '../render/simulationMode.js';

const SHORTCUTS = [
  { keys: 'Space',        label: 'Play / pause simulation' },
  { keys: '→',            label: 'Step simulation forward' },
  { keys: '←',            label: 'Step simulation back' },
  { keys: 'R',            label: 'Reset simulation' },
  { keys: '1 / 2 / 3 / 4',label: 'Playground / Anatomy / Step-by-Step / Compare' },
  { keys: 'T',            label: 'Toggle theme (light / dark)' },
  { keys: 'B',            label: 'Toggle sidebar' },
  { keys: '?',            label: 'Show this cheatsheet' },
  { keys: 'Esc',          label: 'Close any open dialog' },
];

const MODE_BY_KEY = { '1': 'playground', '2': 'anatomy', '3': 'simulation', '4': 'compare' };

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

function step(state, waypoints, simRef, delta) {
  if (state.mode !== 'simulation') return;
  simStop(simRef);
  if (!simRef.active || simRef.frames.length === 0) {
    simRef.active = true;
    rebuildSim(state, waypoints, simRef);
  }
  const next = simRef.frameIdx + delta;
  if (next < 0 || next > simRef.frames.length - 1) return;
  simRef.frameIdx = next;
  renderSimFrame(state, waypoints, simRef);
}

export function wireShortcuts(state, waypoints, simRef, render) {
  window.addEventListener('keydown', e => {
    if (isTypingTarget(e.target)) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    const key = e.key;

    // Mode switches
    if (MODE_BY_KEY[key]) {
      e.preventDefault();
      switchMode(MODE_BY_KEY[key], state, waypoints, simRef, render);
      return;
    }

    // Simulation controls
    if (key === ' ' || key === 'Spacebar') {
      if (state.mode !== 'simulation') return;
      e.preventDefault();
      if (simRef.timer) {
        simStop(simRef);
      } else {
        if (!simRef.active) { simRef.active = true; rebuildSim(state, waypoints, simRef); }
        simStart(state, waypoints, simRef);
      }
      return;
    }
    if (key === 'ArrowRight') { e.preventDefault(); step(state, waypoints, simRef, +1); return; }
    if (key === 'ArrowLeft')  { e.preventDefault(); step(state, waypoints, simRef, -1); return; }
    if (key === 'r' || key === 'R') {
      if (state.mode !== 'simulation') return;
      e.preventDefault();
      const resetBtn = document.getElementById('sim-reset');
      if (resetBtn) resetBtn.click();
      return;
    }

    // Top-bar buttons
    if (key === 't' || key === 'T') {
      e.preventDefault();
      const btn = document.getElementById('theme-toggle');
      if (btn) btn.click();
      return;
    }
    if (key === 'b' || key === 'B') {
      e.preventDefault();
      const btn = document.getElementById('sidebar-toggle');
      if (btn) btn.click();
      return;
    }

    // Cheatsheet
    if (key === '?' || (e.shiftKey && key === '/')) {
      e.preventDefault();
      openCheatsheet();
      return;
    }
    if (key === 'Escape') {
      closeCheatsheet();
      // Tour close handled elsewhere.
      return;
    }
  });
}

// ── Cheatsheet modal ────────────────────────────────────────────────────────
let modalEl = null;

function ensureModal() {
  if (modalEl) return modalEl;
  modalEl = document.createElement('div');
  modalEl.id = 'cheatsheet-modal';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-labelledby', 'cheatsheet-title');
  modalEl.innerHTML = `
    <div class="modal-backdrop" data-close="1"></div>
    <div class="modal-card">
      <div class="modal-head">
        <h3 id="cheatsheet-title">Keyboard shortcuts</h3>
        <button class="icon-btn" id="cheatsheet-close" aria-label="Close shortcuts">×</button>
      </div>
      <div class="modal-body">
        <table class="kbd-table">
          <tbody>
            ${SHORTCUTS.map(s =>
              `<tr><td class="kbd">${formatKeys(s.keys)}</td><td class="kbd-label">${s.label}</td></tr>`
            ).join('')}
          </tbody>
        </table>
        <div class="modal-foot-hint">
          Shortcuts are ignored while typing in an input.
          <button type="button" class="link-btn" id="replay-tour-btn">Replay welcome tour →</button>
        </div>
      </div>
    </div>
  `;
  modalEl.addEventListener('click', async e => {
    if (e.target.getAttribute && e.target.getAttribute('data-close') === '1') closeCheatsheet();
    if (e.target.id === 'cheatsheet-close') closeCheatsheet();
    if (e.target.id === 'replay-tour-btn') {
      closeCheatsheet();
      // Lazy-load tour to keep this module decoupled from it.
      const mod = await import('./tour.js');
      mod.startTour();
    }
  });
  document.body.appendChild(modalEl);
  return modalEl;
}

function formatKeys(s) {
  return s.split(' / ').map(k => `<kbd>${k}</kbd>`).join(' <span class="kbd-sep">or</span> ');
}

export function openCheatsheet() {
  ensureModal().classList.add('open');
}
export function closeCheatsheet() {
  if (modalEl) modalEl.classList.remove('open');
}
