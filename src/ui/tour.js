// ═══════════════════════ FIRST-RUN GUIDED TOUR ════════════════════════════
// A custom coach-mark walkthrough. Steps target an element selector and
// render a popover next to it with a spotlight cutout. Auto-opens once per
// user (localStorage flag); manually invokable from the help cheatsheet
// later if we want.

const STORAGE_KEY = 'astar-playground-tour-dismissed';

const STEPS = [
  {
    target: '#stage-inner',
    placement: 'auto',
    title: 'Welcome to the A* Playground',
    body: 'This is a hands-on tour of the A* pathfinding algorithm. Take 30 seconds — every feature here exists to teach one specific idea.',
  },
  {
    target: '[data-role="start"]',
    placement: 'right',
    title: 'Drag the green start cell',
    body: 'Drag it anywhere on the grid. The path recomputes live as you move.',
  },
  {
    target: '[data-role="goal"]',
    placement: 'left',
    title: 'And the red goal cell',
    body: 'Same idea — drag to move. Try placing it across a wall and watch A* find the way around.',
  },
  {
    target: '#stage-inner',
    placement: 'auto',
    title: 'Left-drag empty cells to paint walls',
    body: 'Drag over an obstacle to erase it. The light-blue cells are A*\'s frontier; the lighter cells are already-evaluated.',
  },
  {
    target: '#mode-bar',
    placement: 'bottom',
    title: 'Four learning modes',
    body: '<b>Playground</b> for free exploration. <b>Path Anatomy</b> hovers each step. <b>Step-by-Step</b> replays the algorithm frame-by-frame with pseudocode. <b>Compare</b> runs two configs side-by-side.',
  },
  {
    target: '#sec-playground-show, #sec-anatomy-show, #sec-simulation-show, #sec-compare-a',
    placement: 'left',
    title: 'Tweak everything in the sidebar',
    body: 'Change heuristic, weight, connectivity, corner-cut policy — every change re-runs A* instantly so you can feel the trade-offs.',
  },
  {
    target: '#help-btn',
    placement: 'bottom',
    title: 'Help when you need it',
    body: 'Press <kbd>?</kbd> any time — or click this button — to see every keyboard shortcut and replay this tour.',
  },
  {
    target: '#stage-inner',
    placement: 'auto',
    title: 'You\'re ready to explore',
    body: 'Try a Teaching Scenario from the sidebar, or just paint walls and watch the path adapt. Have fun!',
  },
];

let hostEl = null;
let stepIdx = 0;
let active  = false;
let resizeBound = null;

function findTarget(selector) {
  // The selector list may have multiple candidates separated by commas.
  // Pick the first visible match.
  const parts = selector.split(',').map(s => s.trim());
  for (const p of parts) {
    const els = document.querySelectorAll(p);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 &&
          r.bottom > 0 && r.right > 0 &&
          r.top < window.innerHeight && r.left < window.innerWidth) {
        return el;
      }
    }
  }
  return null;
}

function ensureHost() {
  if (hostEl) return hostEl;
  hostEl = document.createElement('div');
  hostEl.id = 'tour-host';
  hostEl.innerHTML = `
    <div class="tour-mask"></div>
    <div class="tour-spotlight"></div>
    <div class="tour-popover" role="dialog" aria-modal="false" aria-labelledby="tour-title">
      <h4 class="tour-title" id="tour-title"></h4>
      <div class="tour-body"></div>
      <div class="tour-footer">
        <span class="tour-step"></span>
        <button class="tour-skip" type="button" data-action="skip">Skip tour</button>
        <button type="button" data-action="back">Back</button>
        <button class="primary" type="button" data-action="next">Next</button>
      </div>
    </div>
  `;
  document.body.appendChild(hostEl);

  hostEl.addEventListener('click', e => {
    const action = e.target.getAttribute && e.target.getAttribute('data-action');
    if (action === 'next')  { advance(+1); }
    if (action === 'back')  { advance(-1); }
    if (action === 'skip')  { end(true); }
  });
  return hostEl;
}

function positionFor(target, placement) {
  // Fallback when target is missing/not in the viewport: center.
  if (!target) {
    return {
      spot: { left: window.innerWidth / 2 - 60, top: window.innerHeight / 2 - 40, width: 120, height: 80 },
      pop:  { left: window.innerWidth / 2 - 170, top: window.innerHeight / 2 + 60 },
    };
  }
  const r = target.getBoundingClientRect();
  const pad = 6;
  const spot = {
    left: Math.max(8, r.left - pad),
    top:  Math.max(8, r.top  - pad),
    width: r.width  + pad * 2,
    height: r.height + pad * 2,
  };
  // Popover placement
  const POP_W = 340, POP_H = 150, GAP = 14;
  let left, top;
  const tryPlace = (where) => {
    switch (where) {
      case 'right':
        left = r.right + GAP;
        top  = Math.max(8, r.top);
        break;
      case 'left':
        left = r.left - POP_W - GAP;
        top  = Math.max(8, r.top);
        break;
      case 'top':
        left = Math.max(8, r.left);
        top  = r.top - POP_H - GAP;
        break;
      case 'bottom':
      default:
        left = Math.max(8, r.left);
        top  = r.bottom + GAP;
        break;
    }
  };
  tryPlace(placement === 'auto' ? 'bottom' : placement);
  // Auto-flip if it overflows the viewport.
  if (left + POP_W > window.innerWidth - 8)  left = window.innerWidth - POP_W - 8;
  if (top  + POP_H > window.innerHeight - 8) top  = r.top - POP_H - GAP;
  if (top  < 8) top = 8;
  if (left < 8) left = 8;
  return { spot, pop: { left, top } };
}

function renderStep() {
  const host = ensureHost();
  const step = STEPS[stepIdx];
  if (!step) return;
  const target = findTarget(step.target);
  const { spot, pop } = positionFor(target, step.placement);

  const spotEl = host.querySelector('.tour-spotlight');
  spotEl.style.left = `${spot.left}px`;
  spotEl.style.top  = `${spot.top}px`;
  spotEl.style.width  = `${spot.width}px`;
  spotEl.style.height = `${spot.height}px`;

  const popEl = host.querySelector('.tour-popover');
  popEl.style.left = `${pop.left}px`;
  popEl.style.top  = `${pop.top}px`;

  host.querySelector('.tour-title').textContent = step.title;
  host.querySelector('.tour-body').innerHTML  = step.body;
  host.querySelector('.tour-step').textContent = `${stepIdx + 1} / ${STEPS.length}`;

  const backBtn = host.querySelector('[data-action="back"]');
  backBtn.disabled = stepIdx === 0;
  const nextBtn = host.querySelector('[data-action="next"]');
  nextBtn.textContent = stepIdx === STEPS.length - 1 ? 'Finish' : 'Next';
}

function advance(delta) {
  if (delta < 0 && stepIdx === 0) return;
  if (delta > 0 && stepIdx >= STEPS.length - 1) { end(true); return; }
  stepIdx += delta;
  renderStep();
}

function end(remember) {
  if (!active) return;
  active = false;
  if (hostEl) hostEl.classList.remove('open');
  if (resizeBound) {
    window.removeEventListener('resize', resizeBound);
    resizeBound = null;
  }
  if (remember) {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) { /* ignore */ }
  }
}

export function startTour() {
  ensureHost();
  stepIdx = 0;
  active = true;
  hostEl.classList.add('open');
  // Re-position on resize so the spotlight tracks the target.
  resizeBound = () => { if (active) renderStep(); };
  window.addEventListener('resize', resizeBound);
  renderStep();
}

export function maybeAutoStartTour() {
  let dismissed = false;
  try { dismissed = localStorage.getItem(STORAGE_KEY) === '1'; } catch (_) { /* ignore */ }
  if (dismissed) return;
  // Give the rest of the boot a tick so target elements are laid out.
  setTimeout(startTour, 350);
}

// Allow Esc to close the tour (mirrors the cheatsheet behaviour).
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && active) end(false);
});
