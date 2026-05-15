// ═══════════════════════ SIDEBAR TOGGLE ═══════════════════════════════════
// Collapses the sidebar. Persists the choice to localStorage.
// `onChange` is called after the layout settles so the caller can re-fit
// the grid + re-render.

const STORAGE_KEY = 'astar-playground-sidebar';

export function wireSidebarToggle(onChange) {
  const btn  = document.getElementById('sidebar-toggle');
  const side = document.getElementById('side');
  if (!btn || !side) return;

  let collapsed = false;
  try { collapsed = localStorage.getItem(STORAGE_KEY) === 'collapsed'; } catch (_) { /* ignore */ }
  if (collapsed) side.classList.add('collapsed');

  btn.addEventListener('click', () => {
    side.classList.toggle('collapsed');
    const nowCollapsed = side.classList.contains('collapsed');
    try { localStorage.setItem(STORAGE_KEY, nowCollapsed ? 'collapsed' : 'open'); } catch (_) { /* ignore */ }
    // Wait for the slide-out transition before re-fitting.
    setTimeout(() => { if (onChange) onChange(); }, 220);
  });
}
