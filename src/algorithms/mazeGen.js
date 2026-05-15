// ═══════════════════════ MAZE GENERATOR ════════════════════════════════════
// Recursive backtracker (iterative DFS) over a coarse cell-grid. Produces a
// "perfect" maze: every open cell is reachable from every other and there's
// exactly one path between any two open cells. Makes for dramatic A* demos.
//
// Implementation: the visible grid is `cols × rows`. We carve a sub-grid of
// rooms at every (2i+1, 2j+1) coordinate, with walls on the even coordinates
// between rooms. Bordering cells remain walls. The "knock-down" step opens
// the wall between two adjacent rooms.

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Fills `state.blocked` with a recursive-backtracker maze. Leaves start/goal
 * cells open. If start/goal don't sit on a room cell, the surrounding 3×3
 * area is cleared so they remain reachable.
 */
export function generateRecursiveBacktrackerMaze(state) {
  const cols = state.cols, rows = state.rows;
  const cells = cols * rows;
  state.blocked = new Uint8Array(cells);
  // Start: everything is a wall.
  state.blocked.fill(1);

  // Room grid: rooms live on (2i+1, 2j+1).
  const roomCols = Math.max(1, Math.floor((cols - 1) / 2));
  const roomRows = Math.max(1, Math.floor((rows - 1) / 2));
  if (roomCols < 2 || roomRows < 2) {
    // Too small for a real maze — just clear everything.
    state.blocked.fill(0);
    return;
  }

  const visited = new Uint8Array(roomCols * roomRows);
  const open = (cx, cy) => { state.blocked[cy * cols + cx] = 0; };

  // Open the starting room (top-left).
  const stack = [[0, 0]];
  visited[0] = 1;
  open(1, 1);

  const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];

  while (stack.length) {
    const [rx, ry] = stack[stack.length - 1];
    const order = shuffle([0, 1, 2, 3]);
    let advanced = false;
    for (const d of order) {
      const [dx, dy] = DIRS[d];
      const nx = rx + dx, ny = ry + dy;
      if (nx < 0 || ny < 0 || nx >= roomCols || ny >= roomRows) continue;
      if (visited[ny * roomCols + nx]) continue;
      // Carve room nx,ny
      visited[ny * roomCols + nx] = 1;
      open(2 * nx + 1, 2 * ny + 1);
      // Knock down the wall between (rx,ry) and (nx,ny)
      open(2 * rx + 1 + dx, 2 * ry + 1 + dy);
      stack.push([nx, ny]);
      advanced = true;
      break;
    }
    if (!advanced) stack.pop();
  }

  // Force start/goal to be reachable by carving a 3×3 area around each.
  carveAround(state, state.start.cx, state.start.cy);
  carveAround(state, state.goal.cx,  state.goal.cy);
}

function carveAround(state, cx, cy) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) continue;
      state.blocked[y * state.cols + x] = 0;
    }
  }
}
