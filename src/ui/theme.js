// ═══════════════════════ THEME (light / dark) ══════════════════════════════
// Persists the user's choice to localStorage. Default follows system pref.

const STORAGE_KEY = 'astar-playground-theme';

export function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  // The button contains both moon + sun SVGs; CSS hides the one that doesn't
  // match the current theme via the [data-theme] attribute on <html>.
}

export function initTheme() {
  let theme = null;
  try { theme = localStorage.getItem(STORAGE_KEY); } catch (_) { /* ignore */ }
  if (!theme) {
    theme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
      ? 'dark' : 'light';
  }
  applyTheme(theme);
}

export function wireThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) { /* ignore */ }
  });
}
