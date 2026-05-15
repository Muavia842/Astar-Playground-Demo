// ═══════════════════════ EXPORT GRID AS PNG ════════════════════════════════
// Serialize the live SVG into a self-contained string with computed styles
// inlined (so var(--…) and class-based fills resolve), draw it onto a canvas,
// and trigger a download.
//
// Why inline computed styles: an <img src="data:image/svg+xml,…"> renders
// inside an isolated viewing context with no access to the page's stylesheet
// or :root custom properties. Without inlining, every styled stroke/fill
// would render as the SVG default (black on transparent).

// Which CSS properties to copy from the live element to the cloned attribute.
// We snapshot a tight set — keeping the SVG string small.
const STYLE_PROPS = [
  'fill', 'fill-opacity',
  'stroke', 'stroke-width', 'stroke-dasharray',
  'stroke-linejoin', 'stroke-linecap', 'stroke-opacity',
  'opacity',
  'font-size', 'font-family', 'font-weight',
  'text-anchor',
];

function inlineComputedStyles(srcRoot, dstRoot) {
  // Walk both trees in lockstep. They must have identical structure (we just
  // cloneNode(true) the source into the destination before calling this).
  const srcNodes = srcRoot.querySelectorAll('*');
  const dstNodes = dstRoot.querySelectorAll('*');
  for (let i = 0; i < srcNodes.length; i++) {
    const s = srcNodes[i];
    const d = dstNodes[i];
    if (!s || !d) continue;
    const computed = getComputedStyle(s);
    let inline = '';
    for (const prop of STYLE_PROPS) {
      const v = computed.getPropertyValue(prop);
      if (v && v !== 'none' && v !== 'normal') {
        inline += `${prop}:${v};`;
      }
    }
    if (inline) d.setAttribute('style', inline);
  }
}

function svgToDataUrl(svg) {
  const clone = svg.cloneNode(true);
  // Make the cloned SVG self-contained.
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  inlineComputedStyles(svg, clone);

  // Paint a background rectangle matching the page surface, otherwise the
  // canvas keeps a transparent background (looks broken on light/dark mix).
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  const bgColor = getComputedStyle(svg).getPropertyValue('background-color') ||
                  getComputedStyle(document.body).getPropertyValue('background-color') ||
                  '#ffffff';
  bg.setAttribute('width',  clone.getAttribute('width') || '100%');
  bg.setAttribute('height', clone.getAttribute('height') || '100%');
  bg.setAttribute('fill', bgColor.trim() || '#ffffff');
  clone.insertBefore(bg, clone.firstChild);

  const xml = new XMLSerializer().serializeToString(clone);
  // Use encodeURIComponent (rather than btoa) so Unicode in titles/text works.
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 0);
}

export function exportSvgAsPng({ scale = 2, filename = 'astar-playground.png' } = {}) {
  const svg = document.getElementById('grid');
  if (!svg) return Promise.reject(new Error('grid svg not found'));

  const widthAttr  = +svg.getAttribute('width');
  const heightAttr = +svg.getAttribute('height');
  if (!widthAttr || !heightAttr) return Promise.reject(new Error('grid has no dimensions'));

  const dataUrl = svgToDataUrl(svg);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = widthAttr  * scale;
      canvas.height = heightAttr * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      try {
        canvas.toBlob(blob => {
          if (!blob) { reject(new Error('toBlob returned null')); return; }
          const url = URL.createObjectURL(blob);
          downloadDataUrl(url, filename);
          // Revoke after the click has had a tick to start the download.
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          resolve(true);
        }, 'image/png');
      } catch (err) { reject(err); }
    };
    img.onerror = () => reject(new Error('SVG → image load failed'));
    img.src = dataUrl;
  });
}

export function wireExportButton() {
  const btn = document.getElementById('export-png-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = '…';
    try {
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      await exportSvgAsPng({ filename: `astar-playground-${ts}.png` });
      btn.textContent = '✓';
    } catch (err) {
      console.error('PNG export failed:', err);
      btn.textContent = '❌';
    } finally {
      setTimeout(() => { btn.textContent = original; btn.disabled = false; }, 1100);
    }
  });
}
