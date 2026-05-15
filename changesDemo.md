# A* Playground — Proposed Changes & Improvement Plan

> Audience: developers learning A*. Goal: a polished, demo-ready interactive playground that doubles as a teaching tool. Deliverable: a LinkedIn demo video + a public GitHub repo.

---

## 1. Snapshot of the Current State

**File:** `index.html` — single-file, ~1650 LOC (HTML + inline CSS + inline JS).

### What it already does well
- Three modes via top-right switcher: **Playground**, **Path Anatomy**, **Step-by-Step**.
- Solid A* core with 4/8-way connectivity, corner-cut toggle, five heuristics (Manhattan, Octile, Euclidean, Chebyshev, Zero/Dijkstra), and a heuristic weight slider.
- Post-processing: raw path, collinear collapse, line-of-sight string-pulling.
- Waypoints: drag the path to insert intermediate anchors; right-click to delete; chained A* across segments.
- Simulation engine: frame-by-frame playback with play / pause / step / reset / scrubber / speed.
- Anatomy view: alternative paths (left/right of axis), per-step hover with g/h/f breakdown, cost comparison.
- Stats panel: expanded count, raw/collapsed/string-pulled lengths.
- Presets: Clear, Straight, Diagonal, One Wall, U-Trap, Maze.
- Clean SVG rendering with a sensible blue/red/green palette.

### Honest weaknesses (the things that hold back a demo)
1. **Visual polish is plain.** Flat colors, no depth, no animation on path discovery, no logo/header — looks like a prototype, not a product.
2. **No tutorial / first-run guidance.** A newcomer lands on the grid with no idea what "octile" or "f = g + h" means.
3. **The three modes are siloed.** Switching modes wipes waypoints and resets state — feels jarring.
4. **Simulation explanation is dense text in a small box.** Hard to read during a video demo; no visual emphasis on the cell being explained.
5. **Heuristic learning is opaque.** Users can swap heuristics but the *effect* (frontier shape, expansion count, optimality trade-off) isn't shown side-by-side.
6. **No way to compare two configurations.** A core teaching moment — "Manhattan vs Euclidean on the same map" — is impossible.
7. **No save / share.** Users can't export a map, link to a scenario, or replay a friend's puzzle.
8. **No keyboard shortcuts.** Every interaction requires the mouse.
9. **No mobile / responsive layout.** Sidebar is a fixed 340px; on narrow screens it eats the grid.
10. **No accessibility passes** — no ARIA, no focus styles, no high-contrast option, color-only legends.
11. **Maze preset is just random noise** — not a real maze, doesn't showcase A* well.
12. **f-score overlay** only shows the heuristic value in playground mode (not actual f). Misleading label.
13. **Architecture:** one giant file. Fine for a prototype, painful for contributors. Hard to ship as a "real" GitHub repo.
14. **No README, no LICENSE, no screenshots, no GIFs** in the repo — required for a credible GitHub release.

---

## 2. Vision

A teaching-first, embeddable A* playground that:
- Looks **modern** (rounded corners, soft shadows, a real dark mode, smooth transitions on every state change).
- **Teaches in layers** — a first-time visitor sees a coach-marked tour; an expert can hide everything and play.
- Makes the **math visible** — every cell can show g, h, f, parent direction; the open-set heap can be inspected.
- Lets users **compare two A* configurations side-by-side** on the same map.
- Is **shareable**: every map + start + goal + settings encodes to a URL.
- Is **structured**: split into modules so anyone can fork and extend.

---

## 3. Proposed File Structure (Restructure)

Move from a single `index.html` to a small, dependency-free project. No build step required — still pure HTML/CSS/JS so users can clone-and-open.

```
astar-playground/
├── index.html                  # shell only — markup + script tags
├── README.md                   # repo front page, GIFs, what/why/how
├── LICENSE                     # MIT
├── CHANGELOG.md                # versioned history
├── .gitignore
├── assets/
│   ├── favicon.svg
│   ├── og-image.png            # social preview for LinkedIn share
│   └── demo/
│       ├── demo-playground.gif
│       ├── demo-simulation.gif
│       └── demo-anatomy.gif
├── styles/
│   ├── base.css                # reset, typography, layout
│   ├── theme.css                # CSS custom properties: --color-*, --radius-*, light/dark themes
│   ├── components.css          # buttons, toggles, panels, sliders
│   └── grid.css                # SVG cell + path styles
├── src/
│   ├── main.js                 # bootstraps everything, wires events
│   ├── state.js                # central state store + pub/sub
│   ├── algorithms/
│   │   ├── astar.js            # the core algorithm (returns path, frames, scores)
│   │   ├── heuristics.js       # h() implementations + descriptions
│   │   ├── pathPostProcess.js  # collapseColinear, stringPull, lineOfSight
│   │   └── altPaths.js         # findAltPaths
│   ├── render/
│   │   ├── svg.js              # tiny SVG helpers (el, pointsToPath, cellCenter)
│   │   ├── grid.js             # cell layer, start/goal, score labels
│   │   ├── playgroundMode.js
│   │   ├── anatomyMode.js
│   │   ├── simulationMode.js
│   │   └── compareMode.js      # NEW: two-grid side-by-side
│   ├── ui/
│   │   ├── sidebar.js          # builds mode-specific sidebar sections
│   │   ├── tour.js             # NEW: first-run guided tour
│   │   ├── shortcuts.js        # NEW: keyboard handler
│   │   ├── share.js            # NEW: encode/decode map+settings to URL hash
│   │   ├── exportImage.js      # NEW: SVG → PNG download
│   │   └── theme.js            # NEW: light/dark switcher with persistence
│   └── interactions/
│       ├── paint.js            # paint/erase drag handling
│       ├── waypoints.js        # add, drag, delete
│       └── hover.js            # anatomy hover
└── docs/
    ├── how-astar-works.md      # plain-English deep-dive
    ├── heuristics-compared.md  # when to use which
    └── extending.md            # for forkers: how to add a new mode/heuristic
```

**Migration note:** all modules are loaded via `<script type="module">` — no bundler, no npm install. The user still clones and opens `index.html`.

---

## 4. UI / Visual Overhaul

### 4.1 Design system
- **Tokens (CSS custom properties)** for colors, radii, shadows, spacing — so dark mode is one variable swap.
- **Typography:** keep the system font stack, but bump base size to 14px and use a numeric font (`tabular-nums`) consistently for stats.
- **Palette refresh** (suggested — finalize during implementation):
  - Brand: indigo `#6366f1` (replaces the current `#4a6cf7`).
  - Accent (path): teal `#14b8a6`.
  - Warning (alt path L): amber `#f59e0b`.
  - Danger (alt path R / goal): rose `#f43f5e`.
  - Success (start): emerald `#10b981`.
  - Obstacles: slate `#0f172a`.
  - Background light: `#f8fafc`. Surface: `#ffffff`. Border: `#e2e8f0`.
  - Background dark: `#0f172a`. Surface: `#1e293b`. Border: `#334155`.
- **Soft shadows** on sidebar groups and the grid container.
- **Rounded corners**: 8px on panels, 6px on buttons, 4px on small chips.

### 4.2 Layout
- **Top bar** (new) — left: logo + "A* Playground" wordmark; center: mode switcher (move from top-right of grid into this bar); right: theme toggle, GitHub link, "?" help / tour button, share button.
- **Sidebar** — keep on the right, but make it collapsible (toggle button in the top bar). On `<900px` screens it becomes a bottom sheet.
- **Grid area** — center it, add a subtle inner border, and reserve a strip at the top for a contextual hint ("Drag the green cell to move start").
- **Status bar moves to the bottom** of the grid (currently floating top-left), with three slots: scenario summary | path stats | tip-of-the-moment.

### 4.3 Motion (subtle, demo-friendly)
- Open-set cells **fade in** when discovered (150ms).
- Closed-set cells **pulse once** when expanded.
- Final path **draws on** with a stroke-dashoffset animation (500ms) when A* finishes.
- Mode switch crossfades the sidebar contents.
- All transitions respect `prefers-reduced-motion`.

### 4.4 Empty / loading states
- Friendly "Place a start and goal to begin" overlay when there's no scenario yet.
- Skeleton stats while a long search runs (>50ms).

---

## 5. Feature Additions

Ranked by educational value and demo wow-factor.

### 5.1 First-run guided tour (high priority)
- Coach-marks walk through: placing start/goal → drawing walls → switching modes → reading the stats. ~8 steps with skip / next / back. Dismissible with "Don't show again" (localStorage).
- Driven by `src/ui/tour.js` — no external library; small custom popover.

### 5.2 Side-by-side compare mode (new 4th mode) (high priority)
- Two grids share the same map but run with different heuristics / weights / connectivities.
- Lets a user *see* "Manhattan with weight 1.0" vs "Octile with weight 1.5" on the same obstacles.
- Stats row underneath highlights the deltas (expanded count, path length, optimality gap).

### 5.3 Inline f = g + h breakdown for every cell (high priority)
- Hover any expanded cell → tooltip shows `g`, `h`, `f`, and the parent direction (arrow).
- Replaces the misleading "f-scores show heuristic value" overlay with an honest `f` value.
- Optional: tiny arrows in every closed cell pointing back to the parent — visualizes the search tree.

### 5.4 Open-set inspector (medium)
- In simulation mode, a collapsible side panel lists the top-10 cells in the heap by `f`. Highlights why the next pop is what it is.
- Shows the heap as a sortable mini-table: `(cx,cy)  g  h  f`.

### 5.5 Shareable URLs (high priority — for the LinkedIn demo)
- Encode `{cols, rows, start, goal, blocked, settings, waypoints}` into a compact base64 URL hash.
- "Copy share link" button. Loading the URL restores the exact scenario.
- Makes the LinkedIn post interactive: "Try this maze: [link]".

### 5.6 Export as image / GIF (medium)
- "Save PNG" — serializes the SVG to a downloadable PNG. Good for blog posts.
- "Record GIF" (stretch) — captures simulation frames and emits a GIF. Probably out of scope for v1.

### 5.7 Real maze generators (medium)
Replace the random-noise "Maze" preset with three real ones:
- **Recursive backtracker** (perfect maze, dramatic single-solution paths).
- **Recursive division** (rooms-and-corridors look).
- **Random obstacles** (the current behavior, kept as "Scatter").

### 5.8 Scenario library (medium)
- Hard-coded list of ~6 named scenarios that demonstrate specific A* behaviors:
  - "Greedy trap" (where weighted A* takes a wrong turn).
  - "Heuristic mismatch" (Manhattan on 8-way grid → overestimates → suboptimal).
  - "Corner cutting impact".
  - "Diagonal vs orthogonal cost".
  - "U-trap" (kept).
  - "Spiral".
- Each scenario opens with a 1-2 sentence "what to look for" caption above the grid.

### 5.9 Keyboard shortcuts (low effort, high polish)
- `Space` play/pause simulation.
- `→` step forward, `←` step back.
- `R` reset.
- `1` / `2` / `3` / `4` switch modes.
- `S` / `G` then click to place start / goal.
- `?` open shortcut cheatsheet.

### 5.10 Theme switcher (low effort)
- Light / dark / system. Persists to localStorage.

### 5.11 Algorithm pseudocode panel (high priority for teaching)
- Collapsible panel showing the A* pseudocode. In simulation mode, the **current pseudocode line is highlighted** as the frame advances ("pop lowest f", "for each neighbor", "tentative g", "update path"). This is the single most powerful teaching feature.

### 5.12 Cost / weight terrain (stretch)
- Right-click a cell to mark it as "high cost" terrain (cost = 3, say). Shows A* avoiding it. Demonstrates that A* is shortest-cost, not shortest-distance.
- Adds a new cell state (color: tan) and a new paint mode (`Shift+drag`).

### 5.13 Smoother path option (stretch)
- Catmull-Rom or quadratic-bezier smoothing as a 4th rendering option on top of raw/collapsed/string-pulled. Pure cosmetic — useful for game-dev framing.

---

## 6. Feature Removals / Simplifications

Trim the playground to what teaches best.

- **"Raw cell path" toggle** — keep, but **off by default** in playground mode. The collapsed path is what most users want to see; the raw path is a step in the breakdown.
- **Redundant legend sections** — the playground, anatomy, and simulation each have their own legend. Consolidate into one collapsible legend that adapts to the current mode (saves ~80 LOC of duplicate markup).
- **"Show scores" toggle in playground mode** — currently mislabeled (shows h, not f). Either fix it to show f (preferred), or remove and rely on the new per-cell hover tooltip (§5.3).
- **Cell-size slider down to 10px** — at 10px the grid becomes useless for teaching. Raise minimum to 14px and default to 26px.
- **Mode-specific "Show" toggle duplication** — every mode has its own Show panel. Unify into a single panel where each toggle is shown only if relevant to the current mode.
- **"Heuristic weight" raw input range 10–300** — relabel the displayed value clearly (it currently shows "1.0×" but the slider is 10–300). The conversion is confusing; switch the slider to a 0.0–3.0 range in steps of 0.1.

---

## 7. Educational Layer (the differentiator)

The thing that turns this from "another A* demo" into "the A* tutorial people share."

### 7.1 Pseudocode-linked simulation (§5.11 above)
Most visualizations show the *grid*. This one shows the **algorithm and the grid in lockstep**. When the user steps forward, the highlighted pseudocode line moves; the grid update is the consequence of that line.

### 7.2 "What just happened?" explainer card
- Already exists as `sim-explain`. Expand it: bold the changed values, add micro-tooltips on "g", "h", "f" terms, link out to the docs/heuristics-compared.md page.

### 7.3 Heuristic comparison page
- A non-interactive `docs/heuristics-compared.md` table linked from the heuristic dropdown ("Why does Octile differ from Manhattan? →"). Renders inline in the playground as a modal.

### 7.4 Why-it-mattered annotations
- After simulation finishes, an inline summary: "A* expanded 47 cells. Dijkstra would have expanded ~180. The heuristic saved you 4× the work."
- Show this as a toast when the user runs the simulation for the first time.

### 7.5 Mini-quiz mode (stretch)
- A toggle: "Quiz me." The grid presents a scenario; the user picks "which cell does A* expand next?" by clicking. Right/wrong feedback.

---

## 8. Accessibility & Quality Bar

- Keyboard navigation for every interactive control (already works for selects/buttons; add `tabindex` and arrow-key support to the grid for cell focus).
- ARIA labels on icon-only buttons (theme toggle, share, GitHub).
- Color is **never** the only signal — pair every cell state with an optional pattern overlay (toggle: "Pattern overlay for color-blind users").
- Respect `prefers-reduced-motion` (skip the path-draw animation).
- Minimum tap target 32×32 on touch devices.
- Console is silent in production (no `console.log`).

---

## 9. Documentation & Repo Hygiene

For the GitHub release to land well:

- **README.md** (must include):
  - Hero GIF (loop of the simulation mode).
  - One-line pitch.
  - Live demo link (GitHub Pages).
  - Features list.
  - "How A* works" 3-paragraph primer that links into `docs/`.
  - Keyboard shortcuts.
  - How to run locally (just open `index.html` — no build).
  - How to contribute (new heuristics, new modes).
  - Credits / license.
- **LICENSE** — MIT.
- **GitHub Pages** deployment from the `main` branch (or `gh-pages`) — gives a free live URL for the LinkedIn post.
- **Open Graph preview image** so when someone shares the demo link, it renders a nice card on LinkedIn.
- **CHANGELOG.md** seeded with v1.0.

---

## 10. Demo Video Script (for the LinkedIn upload)

Suggested 60-90 second narration outline — drives the implementation priorities.

1. (0:00-0:08) Land on playground, the tour starts: "Let's see how A* finds paths." — *tour, hero feel*
2. (0:08-0:20) Drag start, drag goal, paint a wall. Path re-routes live. — *playground mode*
3. (0:20-0:35) Switch to step-by-step. Hit Play. The pseudocode panel highlights "pop lowest f" as cells animate. — *pseudocode-linked simulation*
4. (0:35-0:50) Switch to Path Anatomy. Hover the path — g/h/f panel updates. Show the amber alt path. — *anatomy*
5. (0:50-1:05) Switch to Compare mode. Manhattan vs Octile on the same map — Manhattan expands 2× more cells. — *compare mode*
6. (1:05-1:15) Copy share link. Open in another tab — same scenario loads. End on the GitHub URL.

If a feature isn't on screen in the script, deprioritize it for v1.

---

## 11. Phased Implementation Plan

Roughly ordered so each phase produces a shippable, demo-able state.

### Phase 1 — Foundation (refactor without changing behavior)
- Split `index.html` into the proposed file structure.
- Introduce CSS custom properties for the palette.
- Add the top bar layout and move the mode switcher into it.
- Add light/dark theme toggle.
- **Exit criteria:** app behaves identically; just better organized.

### Phase 2 — Visual polish
- Apply the new palette, rounded corners, shadows.
- Add cell-fade / path-draw motion.
- Consolidate the three legend panels into one adaptive panel.
- Move the status bar to the bottom; add the contextual tip strip on top.
- **Exit criteria:** screenshots look ship-ready.

### Phase 3 — Education layer
- Add the pseudocode panel with frame-linked highlighting.
- Add per-cell hover tooltip with g/h/f.
- Add the "why it mattered" post-simulation toast.
- Replace the "show scores" toggle with the new tooltip.
- **Exit criteria:** a first-time visitor can learn A* without external docs.

### Phase 4 — Sharing & comparison
- Implement URL-hash encoding/decoding for scenarios.
- Build Compare mode (two grids, two configurations).
- Add the scenario library with the 6 curated examples.
- Add export-as-PNG.
- **Exit criteria:** the LinkedIn demo script is fully recordable.

### Phase 5 — Tour, shortcuts, accessibility, repo polish
- Build the first-run tour.
- Implement keyboard shortcuts + cheatsheet modal.
- Accessibility pass (ARIA, focus rings, reduced motion, pattern overlay).
- Write README, screenshots, GIFs, deploy to GitHub Pages.
- **Exit criteria:** ready to post on LinkedIn.

### Phase 6 (optional, post-launch)
- Cost terrain.
- Maze generators.
- Quiz mode.
- Path smoothing.

---

## 12. Open Questions / Decisions Needed Before Implementation

These should be resolved before coding starts. Defaults are noted; let me know which to change.

1. **Color palette** — keep the current blue/red/green, or move to the proposed indigo/teal/emerald? (default: move).
2. **File structure** — full ES-module split as proposed, or keep single-file and only refactor the JS into clear sections? (default: full split).
3. **Tour library** — write our own popover (~80 LOC, no dependency) or pull in `shepherd.js` / `driver.js`? (default: write our own; keeps the repo dependency-free).
4. **Compare mode** — true side-by-side (two grids), or overlay (one grid, two paths in different colors)? (default: side-by-side; better for teaching).
5. **Terrain costs** — include in v1 or push to v2? (default: v2).
6. **Maze generators** — include in v1 or v2? (default: v1, just one — recursive backtracker — and keep "Scatter").
7. **GitHub Pages or another host** for the live demo? (default: GitHub Pages — free, in-repo).
8. **License** — MIT, or something more restrictive? (default: MIT).

---

*End of plan. Implementation has not started — this file documents the proposed direction only.*
