// ═══════════════════════ CONTEXTUAL TIP STRIP ══════════════════════════════
// A single-line hint above the grid. The current mode sets a default tip;
// renderers may override it transiently (e.g. on hover).

export function setTip(text) {
  const el = document.getElementById('tip-text');
  if (el) el.textContent = text;
}
