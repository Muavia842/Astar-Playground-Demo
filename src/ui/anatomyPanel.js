// ═══════════════════════ ANATOMY PANEL ═════════════════════════════════════
// Renders the per-step g/h/f breakdown and the alternative-paths cost table.
// Colour values come from CSS custom properties so dark mode + palette swaps
// flow through automatically.

export function updateAnatomy(state, result, alt) {
  const panel = document.getElementById('anatomy-content');
  if (!result.path) {
    panel.innerHTML = '<span class="no-path">No path found.</span>';
    return;
  }

  const raw   = result.path;
  const total = raw.length - 1;
  const hover = state.hoverStep;
  const stepsBefore = hover >= 0 ? hover : 0;
  const stepsAfter  = hover >= 0 ? total - hover : total;

  const hCell = hover >= 0 ? raw[hover] : raw[raw.length - 1];
  const gVal  = hCell.g !== undefined ? hCell.g.toFixed(2) : '—';
  const hVal  = hCell.h !== undefined ? hCell.h.toFixed(2) : '—';
  const fVal  = hCell.f !== undefined ? hCell.f.toFixed(2) : '—';

  const chosenCost = alt ? alt.chosenCost : 0;
  const aboveData  = alt ? alt.above : null;
  const belowData  = alt ? alt.below : null;

  function excessPct(altCost) {
    if (!chosenCost || chosenCost === 0) return '—';
    return ((altCost - chosenCost) / chosenCost * 100).toFixed(1) + '% costlier';
  }

  const altWhy = (aboveData || belowData) ? `
    <div class="cost-box" style="margin-top:6px;">
      <div class="cost-title">Why chosen path won</div>
      <div class="cost-line"><span class="ck">Chosen path total cost (g)</span><span class="cv winner">${chosenCost.toFixed(2)}</span></div>
      ${aboveData ? `<div class="cost-line"><span class="ck" style="color:var(--color-alt-above);">↑ Above alternative (g)</span><span class="cv loser">${aboveData.cost.toFixed(2)} &nbsp;+${excessPct(aboveData.cost)}</span></div>` : ''}
      ${belowData ? `<div class="cost-line"><span class="ck" style="color:var(--color-alt-below);">↓ Below alternative (g)</span><span class="cv loser">${belowData.cost.toFixed(2)} &nbsp;+${excessPct(belowData.cost)}</span></div>` : ''}
      <div style="margin-top:5px;font-size:10px;color:var(--color-text-muted);">g = total actual movement cost. A* chose the indigo path because it has the lowest g score at the goal.</div>
    </div>` : '';

  panel.innerHTML = `
    <div class="anatomy-header" style="color:var(--color-brand);">Chosen Path</div>
    <div class="anatomy-row">
      <div class="anat-swatch" style="background:var(--color-brand)"></div>
      <div class="anat-label">Total steps in chosen path</div>
      <div class="anat-val">${total}</div>
    </div>
    <div class="anatomy-row">
      <div class="anat-swatch" style="background:var(--color-segment-before)"></div>
      <div class="anat-label">Steps above cursor (before)</div>
      <div class="anat-val">${stepsBefore}</div>
    </div>
    <div class="anatomy-row">
      <div class="anat-swatch" style="background:var(--color-segment-after)"></div>
      <div class="anat-label">Steps below cursor (remaining)</div>
      <div class="anat-val">${stepsAfter}</div>
    </div>
    ${hover >= 0 ? `<div class="anatomy-row">
      <div class="anat-swatch" style="background:var(--color-surface);border-color:var(--color-brand)"></div>
      <div class="anat-label">Current step index</div>
      <div class="anat-val"><span class="step-badge">${hover}</span></div>
    </div>` : '<div class="hint" style="margin:4px 0;">Hover over the path to see step-by-step breakdown.</div>'}
    ${hover >= 0 ? `
    <div class="anatomy-header" style="color:var(--color-text-heading);margin-top:8px;">Cost at Step ${hover}</div>
    <div class="cost-box">
      <div class="cost-line"><span class="ck">g (actual cost from start)</span><span class="cv">${gVal}</span></div>
      <div class="cost-line"><span class="ck">h (heuristic to goal)</span><span class="cv">${hVal}</span></div>
      <div class="cost-line"><span class="ck">f = g + h (total estimate)</span><span class="cv winner">${fVal}</span></div>
      <div style="margin-top:5px;font-size:10px;color:var(--color-text-muted);">A* always expands the node with the lowest f. This step was picked because its f was the minimum in the open set.</div>
    </div>` : ''}
    <div class="anatomy-header" style="color:var(--color-alt-above);margin-top:8px;">↑ Alternative — Left of axis${aboveData ? ` (${aboveData.actualSide})` : ''}</div>
    <div class="hint" style="margin-bottom:3px;">Cells to the LEFT of the start→goal line. A* rejected this because its total cost is higher.</div>
    ${aboveData
      ? `<div class="anatomy-row">
           <div class="anat-swatch" style="background:var(--color-alt-above)"></div>
           <div class="anat-label">Path steps</div>
           <div class="anat-val">${aboveData.cells.length - 1}</div>
         </div>
         <div class="anatomy-row">
           <div class="anat-swatch" style="background:var(--color-alt-above);opacity:0.5"></div>
           <div class="anat-label">Total cost (g at goal)</div>
           <div class="anat-val" style="color:var(--color-goal);">${aboveData.cost.toFixed(2)}</div>
         </div>`
      : '<div class="hint">No valid alternative on this side (obstacles block all routes).</div>'}
    <div class="anatomy-header" style="color:var(--color-alt-below);margin-top:8px;">↓ Alternative — Right of axis${belowData ? ` (${belowData.actualSide})` : ''}</div>
    <div class="hint" style="margin-bottom:3px;">Cells to the RIGHT of the start→goal line. A* rejected this because its total cost is higher.</div>
    ${belowData
      ? `<div class="anatomy-row">
           <div class="anat-swatch" style="background:var(--color-alt-below)"></div>
           <div class="anat-label">Path steps</div>
           <div class="anat-val">${belowData.cells.length - 1}</div>
         </div>
         <div class="anatomy-row">
           <div class="anat-swatch" style="background:var(--color-alt-below);opacity:0.5"></div>
           <div class="anat-label">Total cost (g at goal)</div>
           <div class="anat-val" style="color:var(--color-goal);">${belowData.cost.toFixed(2)}</div>
         </div>`
      : '<div class="hint">No valid alternative on this side (obstacles block all routes).</div>'}
    ${altWhy}
  `;
}
