// Maze generation: recursive backtracker, braided loops, then the golden
// door, brass gates, keys and oil flasks are placed along and off the route.

import { TILE, levelConfig } from './config.js';
import { makeRng, shuffle } from './random.js';

export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const keyOf = (x, y) => x + ',' + y;

export function generateMaze(level, seed) {
  const cfg = levelConfig(level);
  const rng = makeRng(seed * 7919 + level * 104729);
  const { cols, rows } = cfg;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(TILE.WALL));

  // Carve passages between odd cells.
  const stack = [[1, 1]];
  grid[1][1] = TILE.FLOOR;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = shuffle(rng, DIRS)
      .map(([dx, dy]) => [cx + dx * 2, cy + dy * 2, dx, dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === TILE.WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = options[0];
    grid[cy + dy][cx + dx] = TILE.FLOOR;
    grid[ny][nx] = TILE.FLOOR;
    stack.push([nx, ny]);
  }

  // Braid: knock through some walls so the maze has loops and real choices.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== TILE.WALL) continue;
      const horizontal = grid[y][x - 1] === TILE.FLOOR && grid[y][x + 1] === TILE.FLOOR;
      const vertical = grid[y - 1][x] === TILE.FLOOR && grid[y + 1][x] === TILE.FLOOR;
      if ((horizontal || vertical) && rng() < cfg.braid) grid[y][x] = TILE.FLOOR;
    }
  }

  const start = { x: 1, y: 1 };
  const dist = distances(grid, start, true);
  // The door goes to the reachable cell farthest from the start.
  let door = { x: cols - 2, y: rows - 2 };
  let best = -1;
  for (let y = 1; y < rows - 1; y += 2) {
    for (let x = 1; x < cols - 1; x += 2) {
      const d = dist.get(keyOf(x, y)) ?? -1;
      if (d > best) { best = d; door = { x, y }; }
    }
  }
  const route = findPath(grid, start, door, true) || [];

  // Brass gates sit on the route; keys wait in dead ends off it, so a gate
  // always sends you exploring instead of walking a straight line.
  const gates = [];
  for (let i = 0; i < cfg.gates; i++) {
    const at = route[Math.floor(route.length * (0.45 + 0.18 * i))];
    if (at && !(at.x === door.x && at.y === door.y) && grid[at.y][at.x] === TILE.FLOOR) {
      grid[at.y][at.x] = TILE.GATE;
      gates.push({ x: at.x, y: at.y, open: false });
    }
  }

  const deadEnds = [];
  const openCells = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== TILE.FLOOR) continue;
      if ((x === start.x && y === start.y) || (x === door.x && y === door.y)) continue;
      openCells.push({ x, y });
      const neighbours = DIRS.filter(([dx, dy]) => grid[y + dy][x + dx] !== TILE.WALL).length;
      if (neighbours === 1) deadEnds.push({ x, y });
    }
  }
  const shuffledEnds = shuffle(rng, deadEnds);
  const shuffledOpen = shuffle(rng, openCells);
  const taken = new Set();
  const place = (pool) => {
    for (const cell of pool) {
      const k = keyOf(cell.x, cell.y);
      if (!taken.has(k)) { taken.add(k); return { x: cell.x, y: cell.y, taken: false }; }
    }
    return null;
  };
  const keys = [];
  for (let i = 0; i < cfg.keys; i++) {
    const item = place(shuffledEnds) || place(shuffledOpen);
    if (item) keys.push(item);
  }
  const flasks = [];
  for (let i = 0; i < cfg.oilFlasks; i++) {
    const item = place(shuffledOpen);
    if (item) flasks.push(item);
  }

  return { cfg, grid, cols, rows, start, door, route, gates, keys, flasks };
}

export function walkable(grid, x, y, throughGates = false) {
  if (y < 0 || x < 0 || y >= grid.length || x >= grid[0].length) return false;
  const t = grid[y][x];
  return t === TILE.FLOOR || (throughGates && t === TILE.GATE);
}

export function distances(grid, from, throughGates = false) {
  const dist = new Map([[keyOf(from.x, from.y), 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist.get(keyOf(cur.x, cur.y));
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!walkable(grid, nx, ny, throughGates) || dist.has(keyOf(nx, ny))) continue;
      dist.set(keyOf(nx, ny), d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPath(grid, from, to, throughGates = false) {
  const prev = new Map([[keyOf(from.x, from.y), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      let node = cur;
      while (node) { path.push(node); node = prev.get(keyOf(node.x, node.y)); }
      return path.reverse();
    }
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!walkable(grid, nx, ny, throughGates) || prev.has(keyOf(nx, ny))) continue;
      prev.set(keyOf(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
