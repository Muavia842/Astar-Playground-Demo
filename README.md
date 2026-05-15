# A* Playground

> An interactive, educational A\* pathfinding visualizer. Built to help developers *feel* the algorithm — not just read about it.

Four modes. Frame-by-frame simulation with live pseudocode. Side-by-side configuration comparison. PNG export.

---

## Features

- **Four learning modes**
  - **Playground** — free-form: paint walls, drag the start/goal, watch the path adapt live.
  - **Path Anatomy** — hover any step of the chosen path to see `g`, `h`, `f`; alt-paths show what A\* rejected and why.
  - **Step-by-Step** — frame-by-frame simulation with the pseudocode line that A\* is currently executing highlighted in real time.
  - **Compare** — two grids side-by-side running A\* with different heuristics or weights on the same map.
- **Five heuristics** — Manhattan, Octile (8-way correct), Euclidean, Chebyshev, Zero (= Dijkstra).
- **Weighted A\*** — slide the heuristic weight from 0× to 3× to see the optimality/speed trade-off.
- **4-way or 8-way** connectivity with optional corner-cutting.
- **Waypoints** — drag the path itself to insert a waypoint; right-click a waypoint to remove it.
- **Open-set inspector** — top-10 cells in the frontier sorted by `f`, with the next-to-pop highlighted.
- **Per-cell tooltip** — hover any cell to see its `g`/`h`/`f` scores.
- **"Why it mattered" toast** — after a simulation, a silent Dijkstra runs in the background to surface how much work the heuristic saved.
- **Six teaching scenarios** — greedy trap, heuristic mismatch, corner cutting, diagonal vs orthogonal cost, U-trap, spiral.
- **PNG export** — download the current grid as a high-DPI image.
- **Light / dark theme** with system-preference detection.
- **Fully keyboard-driven** — `Space` plays, `←/→` steps, `R` resets, `1-4` switches modes, `?` shows the cheatsheet.

## Live demo

> Add your GitHub Pages URL here once deployed.

## Run locally

The project is dependency-free — no `npm install`, no build step. ES modules require a real HTTP origin, so serve the folder:

```bash
# any of these works
python -m http.server 8000
# or
npx serve .
# or use VS Code's "Live Server" extension
```

Then open `http://localhost:8000`.

## How A\* works (short primer)

A\* finds the cheapest path between two cells on a grid. It keeps two sets:

- **Open set** — discovered cells, sorted by an estimate `f = g + h`.
- **Closed set** — cells whose final cost is locked in.

Each iteration:

1. Pop the open-set cell with the lowest `f`.
2. If it's the goal, reconstruct the path. Done.
3. Otherwise, expand its neighbors. For each neighbor `n`, compute a tentative `g(n)` — if better than the current value, update `cameFrom[n]`, push `n` into the open set.

The **heuristic `h`** is the secret sauce. It's an estimate of remaining cost to the goal. As long as `h` never overestimates (admissible), A\* finds the optimal path. The closer `h` is to the truth, the fewer cells A\* needs to expand.

- **Manhattan** = `|dx| + |dy|` — correct for 4-way movement.
- **Octile** = correct for 8-way movement with diagonals costing √2.
- **Euclidean** = straight-line distance.
- **Chebyshev** = `max(|dx|, |dy|)` — used when diagonals cost the same as orthogonals.
- **Zero** = no heuristic → A\* degenerates into Dijkstra's algorithm.

Switch modes to **Step-by-Step** and press Play to watch the loop unfold one cell at a time, with the current pseudocode line lit up.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Play / pause simulation |
| `→` | Step simulation forward |
| `←` | Step simulation back |
| `R` | Reset simulation |
| `1` / `2` / `3` / `4` | Playground / Anatomy / Step-by-Step / Compare |
| `T` | Toggle light / dark theme |
| `B` | Toggle sidebar |
| `?` | Show the cheatsheet |
| `Esc` | Close any open dialog |

Shortcuts are ignored while typing in form controls.

## Project structure

No build, no bundler. The whole app is plain ES modules served as static files.

```
astar-playground/
├── index.html                  # shell — markup + module entry point
├── styles/
│   ├── theme.css                # CSS custom properties (palette, radii, motion)
│   ├── base.css                 # reset, layout
│   ├── components.css           # panels, buttons, modal, tour
│   └── grid.css                 # SVG cell + path styles
└── src/
    ├── main.js                  # bootstraps everything
    ├── state.js                 # central state + waypoints + sim
    ├── algorithms/
    │   ├── astar.js             # core + chained-waypoint runner
    │   ├── heuristics.js        # 5 distance functions
    │   ├── minHeap.js           # binary heap for open set
    │   ├── pathPostProcess.js   # collapseColinear, stringPull
    │   └── altPaths.js          # search for rejected alternatives
    ├── render/
    │   ├── playgroundMode.js
    │   ├── anatomyMode.js
    │   ├── simulationMode.js
    │   ├── compareMode.js
    │   ├── grid.js              # shared cell-layer + start/goal
    │   └── svg.js               # tiny SVG helpers
    ├── interactions/
    │   ├── paint.js             # mousedown/move/up — multi-SVG aware
    │   └── waypoints.js
    └── ui/
        ├── modes.js             # mode switching + section visibility
        ├── controls.js          # sidebar inputs
        ├── simControls.js       # simulation play/pause/step/scrubber
        ├── compareControls.js   # per-side heuristic/weight
        ├── presets.js           # 6 quick presets
        ├── scenarios.js         # 6 teaching scenarios
        ├── stats.js             # sidebar stats + bottom quickstats
        ├── anatomyPanel.js      # g/h/f breakdown
        ├── pseudocode.js        # algorithm panel with line highlighting
        ├── openSetInspector.js  # top-10 by f
        ├── cellTooltip.js       # hover tooltip
        ├── legend.js            # adaptive legend
        ├── tip.js               # contextual tip strip
        ├── exportImage.js       # SVG → PNG download
        ├── theme.js             # light/dark + persistence
        ├── sidebar.js           # collapse toggle + persistence
        ├── shortcuts.js         # global hotkeys + cheatsheet modal
        ├── tour.js              # first-run coach-marks
        └── toast.js             # "Why it mattered" notifications
```

## Browser support

Tested on Chrome, Firefox, and Safari. Requires native ES modules and `getBoundingClientRect` — basically anything from 2018 onwards.

## Contributing

Issues and PRs welcome. Some ideas for follow-ups:

- Cost-weighted terrain (high-cost cells, not just blocked / unblocked).
- Quiz mode ("which cell does A\* expand next?").
- Real maze generators (recursive backtracker, recursive division).
- Mobile / touch support (currently mouse-only).

If you add a new heuristic, drop it into `src/algorithms/heuristics.js` and wire its key into the `<select id="heuristic">` in `index.html`.

## License

[MIT](./LICENSE) — do what you want, just keep the copyright notice.

## Credits

Built as a teaching tool to help developers internalize how A\* actually works. The path-anatomy alt-path search, the pseudocode-linked simulation, and the "why it mattered" comparison toast are original to this implementation.
