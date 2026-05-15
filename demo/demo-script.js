// ═══════════════════════ A* PLAYGROUND DEMO DRIVER ═════════════════════════
// Paste this entire file into the browser DevTools console while the app is
// loaded at http://localhost:8000 (or wherever you've served it).
//
//   demo.run()       — plays scenes 1..6 with timings that match captions.srt
//   demo.step(n)     — plays just scene n (1..6)
//   demo.reset()     — back to a clean Playground state
//   demo.stop()      — abort whatever is currently running
//
// The driver only fires UI events on real DOM nodes; it does not poke
// internal state. That makes the demo robust against refactors.

(() => {
  const $  = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const wait = (ms) => new Promise((res) => {
    const t = setTimeout(res, ms);
    aborters.push(() => clearTimeout(t));
  });
  const aborters = [];
  function abortAll() {
    while (aborters.length) { try { aborters.pop()(); } catch {} }
  }

  // ───── primitives ─────
  const clickMode = (mode) => $(`#mode-bar button[data-mode="${mode}"]`)?.click();
  const clickPreset = (name) => $(`#presets button[data-preset="${name}"]`)?.click();
  const clickScenario = (id) => $(`#scenario-list button[data-scenario="${id}"]`)?.click();

  function setRange(sel, value) {
    const el = $(sel);
    if (!el) return;
    el.value = String(value);
    el.dispatchEvent(new Event('input',  { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function setSelect(sel, value) {
    const el = $(sel);
    if (!el) return;
    el.value = String(value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Synthesize a pointermove + click on the grid SVG at a given cell.
  // Uses bounding box of #grid so it survives cellSize changes.
  function gridPointer(svgSel, cx, cy, type = 'pointermove') {
    const svg = $(svgSel);
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    // Derive cell size from app state if exposed, else from the SVG width.
    const cols = window.__appState?.cols ?? 40;
    const rows = window.__appState?.rows ?? 30;
    const cw = r.width / cols;
    const ch = r.height / rows;
    const x = r.left + (cx + 0.5) * cw;
    const y = r.top  + (cy + 0.5) * ch;
    const ev = new PointerEvent(type, {
      bubbles: true, cancelable: true,
      clientX: x, clientY: y, pointerType: 'mouse', button: 0,
    });
    svg.dispatchEvent(ev);
    // Mirror as mouse event for handlers that listen on those.
    const me = new MouseEvent(type.replace('pointer', 'mouse'), {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
    });
    svg.dispatchEvent(me);
  }

  // Simulate dragging an SVG element (start/goal handle) to a cell.
  function dragHandle(handleSel, toCx, toCy) {
    const handle = $(handleSel);
    const svg = $('#grid');
    if (!handle || !svg) return;
    const r = svg.getBoundingClientRect();
    const cols = window.__appState?.cols ?? 40;
    const rows = window.__appState?.rows ?? 30;
    const cw = r.width / cols, ch = r.height / rows;
    const tx = r.left + (toCx + 0.5) * cw;
    const ty = r.top  + (toCy + 0.5) * ch;
    const hr = handle.getBoundingClientRect();
    const sx = hr.left + hr.width / 2;
    const sy = hr.top  + hr.height / 2;
    handle.dispatchEvent(new PointerEvent('pointerdown',
      { bubbles: true, cancelable: true, clientX: sx, clientY: sy, button: 0, pointerType: 'mouse' }));
    // step the move so reactive handlers get intermediate frames
    for (let i = 1; i <= 8; i++) {
      const x = sx + (tx - sx) * (i / 8);
      const y = sy + (ty - sy) * (i / 8);
      window.dispatchEvent(new PointerEvent('pointermove',
        { bubbles: true, clientX: x, clientY: y, pointerType: 'mouse' }));
    }
    window.dispatchEvent(new PointerEvent('pointerup',
      { bubbles: true, clientX: tx, clientY: ty, button: 0, pointerType: 'mouse' }));
  }

  // ───── scenes ─────
  const SCENES = {
    async 1() {
      // Playground basics: scatter map, drag start
      clickMode('playground');
      await wait(400);
      clickPreset('clear');
      await wait(600);
      clickPreset('scatter');
      await wait(2200);
      // Drag start handle up-left for visual movement
      dragHandle('#grid .handle-start, #grid [data-role="start"], #grid .start, #grid g.start',
        2, 4);
      await wait(2200);
      dragHandle('#grid .handle-goal, #grid [data-role="goal"], #grid .goal, #grid g.goal',
        37, 25);
      await wait(2400);
    },

    async 2() {
      // Step-by-Step simulation
      clickMode('simulation');
      await wait(600);
      // Slow it down so pseudocode highlight is readable
      setRange('#sim-speed', 3);
      await wait(200);
      $('#sim-reset')?.click();
      await wait(300);
      $('#sim-play')?.click();
      await wait(10500);
      $('#sim-pause')?.click();
    },

    async 3() {
      // Path Anatomy — hover through steps
      clickMode('anatomy');
      await wait(800);
      // Hover sequence along an approximate path from start (5,15) → goal (34,15)
      const path = [];
      for (let i = 0; i <= 28; i++) path.push([5 + i, 15]);
      for (const [cx, cy] of path) {
        gridPointer('#grid', cx, cy, 'pointermove');
        await wait(380);
      }
    },

    async 4() {
      // Compare mode: Manhattan vs Zero (Dijkstra)
      clickMode('compare');
      await wait(700);
      setSelect('#cmp-a-heuristic', 'manhattan');
      setSelect('#cmp-b-heuristic', 'zero');
      await wait(1200);
      // Walk the user's eye via cursor pulse near the delta strip
      const delta = $('#compare-delta');
      if (delta) {
        const r = delta.getBoundingClientRect();
        delta.dispatchEvent(new MouseEvent('mousemove',
          { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + 10 }));
      }
      await wait(11000);
    },

    async 5() {
      // Montage: scenario + weight slider + connectivity + theme + export
      clickMode('playground');
      await wait(300);
      clickScenario('greedy-trap');
      await wait(2200);
      setRange('#hWeight', 25); // = 2.5×
      await wait(1800);
      setRange('#hWeight', 10);
      await wait(800);
      setSelect('#connectivity', '4');
      await wait(1600);
      setSelect('#connectivity', '8');
      await wait(800);
      $('#theme-toggle')?.click();
      await wait(1500);
      $('#theme-toggle')?.click();
      await wait(800);
      $('#export-png-btn')?.click(); // triggers download — let it happen
      await wait(1500);
    },
  };

  async function step(n) {
    abortAll();
    const fn = SCENES[n];
    if (!fn) { console.warn('[demo] no scene', n); return; }
    console.log(`[demo] scene ${n} ▶`);
    await fn();
    console.log(`[demo] scene ${n} ✓`);
  }

  async function run() {
    abortAll();
    reset();
    await wait(600); // breathing room after reset
    for (const n of [1, 2, 3, 4, 5]) {
      await step(n);
      await wait(400);
    }
    console.log('[demo] all scenes done');
  }

  function reset() {
    abortAll();
    clickMode('playground');
    clickPreset('clear');
  }

  function stop() {
    abortAll();
    console.log('[demo] stopped');
  }

  window.demo = { run, step, reset, stop };
  console.log('[demo] ready — call demo.run() to play, demo.step(n) for one scene.');
})();
