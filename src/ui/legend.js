// ═══════════════════════ ADAPTIVE LEGEND ═══════════════════════════════════
// One legend panel, content rebuilt when the mode changes. Replaces the three
// duplicate legend sections from Phase 1.

const SHARED_ITEMS = [
  { type: 'row', swatch: 'var(--color-start)',    label: 'Start' },
  { type: 'row', swatch: 'var(--color-goal)',     label: 'Goal' },
  { type: 'row', swatch: 'var(--color-obstacle)', label: 'Obstacle' },
  { type: 'row', swatch: 'var(--color-terrain)',  label: 'High-cost terrain (right-click to paint)' },
];

const MODE_ITEMS = {
  playground: [
    { type: 'section', label: 'Search' },
    { type: 'row', swatch: 'var(--color-cell-closed)', label: 'Closed (already evaluated)' },
    { type: 'row', swatch: 'var(--color-cell-open)',   label: 'Open (frontier)' },
    { type: 'section', label: 'Paths' },
    { type: 'line', stroke: 'var(--color-path-raw)',        label: 'Raw A* path (every cell)' },
    { type: 'line', stroke: 'var(--color-path-collapsed)',  label: 'Collapsed (corners only)' },
    { type: 'line-dashed', stroke: 'var(--color-path-simplified)', label: 'String-pulled' },
  ],
  anatomy: [
    { type: 'section', label: 'Search' },
    { type: 'row', swatch: 'var(--color-cell-closed)', label: 'Evaluated / Closed' },
    { type: 'row', swatch: 'var(--color-cell-open)',   label: 'Frontier / Open' },
    { type: 'section', label: 'Chosen path (hover to inspect)' },
    { type: 'line', stroke: 'var(--color-segment-before)', label: 'Steps before cursor' },
    { type: 'line', stroke: 'var(--color-brand)',          label: 'Current step' },
    { type: 'line-dashed', stroke: 'var(--color-segment-after)', label: 'Remaining to goal' },
    { type: 'section', label: 'Alternatives A* rejected' },
    { type: 'line', stroke: 'var(--color-alt-above)', label: 'Left of axis (costlier)' },
    { type: 'line', stroke: 'var(--color-alt-below)', label: 'Right of axis (costlier)' },
  ],
  simulation: [
    { type: 'section', label: 'Frame-by-frame' },
    { type: 'row',
      swatch: 'var(--color-sim-current)',
      border: 'var(--color-sim-current-stroke)',
      label: 'Currently expanding — lowest f in frontier' },
    { type: 'row', swatch: 'var(--color-sim-closed)', label: 'Evaluated — fully processed' },
    { type: 'row', swatch: 'var(--color-sim-open)',   label: 'Frontier — discovered, queued' },
    { type: 'line', stroke: 'var(--color-brand)', label: 'Final path (on goal reached)' },
  ],
  compare: [
    { type: 'section', label: 'Same on both grids' },
    { type: 'row', swatch: 'var(--color-cell-closed)', label: 'Closed (evaluated)' },
    { type: 'row', swatch: 'var(--color-cell-open)',   label: 'Open (frontier)' },
    { type: 'line', stroke: 'var(--color-brand)',      label: 'Found path' },
    { type: 'section', label: 'Why this teaches' },
  ],
};

function rowHTML(item) {
  switch (item.type) {
    case 'section':
      return `<div class="legend-row section">${item.label}</div>`;
    case 'row': {
      const border = item.border ? `border-color:${item.border};` : '';
      return `<div class="legend-row"><span class="sw" style="background:${item.swatch};${border}"></span>${item.label}</div>`;
    }
    case 'line':
      return `<div class="legend-row"><span class="sw line" style="background:${item.stroke};"></span>${item.label}</div>`;
    case 'line-dashed':
      return `<div class="legend-row"><span class="sw line-dashed" style="color:${item.stroke};"></span>${item.label}</div>`;
    default:
      return '';
  }
}

export function renderLegend(mode) {
  const container = document.getElementById('legend-content');
  if (!container) return;
  const title = document.getElementById('legend-title');
  if (title) {
    title.textContent =
      mode === 'anatomy'    ? 'What the colours mean' :
      mode === 'simulation' ? 'Simulation colours'    : 'Legend';
  }
  const items = [...SHARED_ITEMS, ...(MODE_ITEMS[mode] || [])];
  container.innerHTML = items.map(rowHTML).join('');
}
