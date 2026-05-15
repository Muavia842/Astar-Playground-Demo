// ═══════════════════════ OPEN-SET INSPECTOR ════════════════════════════════
// Shows the top-N cells currently in A*'s open set, sorted by f. The first
// row (lowest f) is what A* will pop next — highlighted so the user can
// connect the table to the visual expansion.

const TOP_N = 10;

export function renderOpenSet(state, frame) {
  const host = document.getElementById('openset-table');
  if (!host) return;
  if (!frame || !frame.open) {
    host.innerHTML = '<div class="empty">No frame yet.</div>';
    return;
  }

  const cols = state.cols;
  const total = state.cols * state.rows;
  // Collect candidates (idx, f, g, h) for every cell in open at this frame.
  const items = [];
  for (let i = 0; i < total; i++) {
    if (!frame.open[i]) continue;
    const f = frame.f[i];
    if (!isFinite(f)) continue;
    items.push({
      idx: i,
      cx: i % cols,
      cy: Math.floor(i / cols),
      g: frame.g[i],
      h: frame.h[i],
      f,
    });
  }
  items.sort((a, b) => a.f - b.f || a.h - b.h);
  const top = items.slice(0, TOP_N);

  if (top.length === 0) {
    host.innerHTML = '<div class="empty">Open set is empty.</div>';
    return;
  }

  const rows = top.map((it, i) => `
    <div class="os-row${i === 0 ? ' next' : ''}">
      <span>(${it.cx},${it.cy})</span>
      <span>${it.g.toFixed(1)}</span>
      <span>${it.h.toFixed(1)}</span>
      <span class="col-f">${it.f.toFixed(1)}</span>
    </div>
  `).join('');

  host.innerHTML = `
    <div class="os-row header">
      <span>cell</span><span>g</span><span>h</span><span>f</span>
    </div>
    ${rows}
  `;
}

export function clearOpenSet() {
  const host = document.getElementById('openset-table');
  if (host) host.innerHTML = '<div class="empty">Press Play or Step to fill the open set.</div>';
}
