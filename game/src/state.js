// Game state and rules: movement, lantern oil, keys and gates, chalk
// marks, the guiding thread, scoring, and winning or going dark.

import { TILE, SCORE } from './config.js';
import { generateMaze, findPath, walkable, keyOf } from './maze.js';

export function newGame(level = 1, seed = 1, carryScore = 0) {
  const maze = generateMaze(level, seed);
  const state = {
    level, seed, maze,
    phase: 'title',               // title | play | won | dark
    frog: { x: maze.start.x, y: maze.start.y, fx: maze.start.x, fy: maze.start.y, facing: 1, hop: 0 },
    target: null,                 // cell the frog is hopping toward
    pathQueue: [],
    explored: new Set(),
    chalkMarks: new Set(),
    keysHeld: 0,
    chalk: 6,
    thread: 3,
    threadPath: null,
    threadUntil: 0,
    oil: maze.cfg.startOil,
    time: 0,
    steps: 0,
    score: carryScore,
    message: 'Find the golden door. Watch your oil.',
    bump: 0,
    events: [],                   // sound cues for audio.js
  };
  revealAround(state);
  return state;
}

export function revealAround(state) {
  const { frog, maze } = state;
  const r = Math.ceil(maze.cfg.lanternRadius) + 1;
  for (let y = Math.floor(frog.y) - r; y <= Math.floor(frog.y) + r; y++) {
    for (let x = Math.floor(frog.x) - r; x <= Math.floor(frog.x) + r; x++) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.hypot(x - frog.x, y - frog.y) <= maze.cfg.lanternRadius + 0.6) {
        state.explored.add(keyOf(x, y));
      }
    }
  }
}

function tryEnter(state, x, y) {
  const { maze } = state;
  const tile = maze.grid[y]?.[x];
  if (tile === TILE.GATE) {
    const gate = maze.gates.find((g) => g.x === x && g.y === y);
    if (gate && !gate.open && state.keysHeld > 0) {
      gate.open = true;
      maze.grid[y][x] = TILE.FLOOR;
      state.keysHeld--;
      state.score += SCORE.gate;
      state.message = 'The brass gate swings open.';
      state.events.push('gate');
      return true;
    }
    state.message = 'A brass gate. It needs a key.';
    state.events.push('locked');
    return false;
  }
  return walkable(maze.grid, x, y);
}

export function stepToward(state, dx, dy) {
  if (state.phase !== 'play' || state.target) return;
  const nx = state.frog.x + dx, ny = state.frog.y + dy;
  if (dx) state.frog.facing = dx;
  if (tryEnter(state, nx, ny)) {
    state.target = { x: nx, y: ny };
    state.pathQueue = [];
  } else {
    state.bump = 1;
    state.events.push('bump');
  }
}

export function walkTo(state, x, y) {
  if (state.phase !== 'play') return;
  // Path through gates too: with a key the frog opens them on the way,
  // without one it stops at the bars and says why.
  const path = findPath(state.maze.grid, state.frog, { x, y }, true);
  if (!path || path.length < 2) return;
  state.pathQueue = path.slice(1);
  state.message = 'The frog picks its way there…';
}

export function useThread(state) {
  if (state.phase !== 'play' || state.thread <= 0) return;
  const path = findPath(state.maze.grid, state.frog, state.maze.door, true);
  if (!path) return;
  state.thread--;
  state.threadPath = path;
  state.threadUntil = state.time + 4;
  state.message = 'The thread glows toward the golden door.';
  state.events.push('thread');
}

export function chalkMark(state) {
  if (state.phase !== 'play' || state.chalk <= 0) return;
  const k = keyOf(state.frog.x, state.frog.y);
  if (state.chalkMarks.has(k)) return;
  state.chalkMarks.add(k);
  state.chalk--;
  state.score += SCORE.chalkUsed;
  state.message = 'Chalk mark left. Dead ends remember.';
  state.events.push('chalk');
}

function arrive(state) {
  const { frog, maze } = state;
  state.steps++;
  state.score += SCORE.step;
  state.oil = Math.max(0, state.oil - maze.cfg.oilPerStep);
  state.events.push('step');
  revealAround(state);

  for (const item of maze.keys) {
    if (!item.taken && item.x === frog.x && item.y === frog.y) {
      item.taken = true; state.keysHeld++; state.score += SCORE.key;
      state.message = 'Key pocketed. Brass gates fear you now.';
      state.events.push('key');
    }
  }
  for (const item of maze.flasks) {
    if (!item.taken && item.x === frog.x && item.y === frog.y) {
      item.taken = true;
      state.oil = Math.min(100, state.oil + 34);
      state.score += SCORE.flask;
      state.message = 'Oil flask! The lantern flares brighter.';
      state.events.push('flask');
    }
  }
  if (frog.x === maze.door.x && frog.y === maze.door.y) {
    state.phase = 'won';
    state.message = 'Through the golden door!';
    state.score += SCORE.door + Math.round(state.oil) * SCORE.oilLeft;
    state.events.push('win');
  } else if (state.oil <= 0) {
    state.phase = 'dark';
    state.events.push('dark');
  }
}

export function update(state, dt, heldDir) {
  if (state.phase !== 'play') return;
  state.time += dt;
  state.oil = Math.max(0, state.oil - state.maze.cfg.oilPerSecond * dt);
  if (state.oil <= 0 && !state.target) { state.phase = 'dark'; state.events.push('dark'); return; }
  if (state.bump > 0) state.bump = Math.max(0, state.bump - dt * 6);

  if (!state.target && state.pathQueue.length) {
    const next = state.pathQueue[0];
    if (tryEnter(state, next.x, next.y)) {
      state.target = next;
      state.pathQueue.shift();
      if (next.x !== state.frog.x) state.frog.facing = Math.sign(next.x - state.frog.x);
    } else {
      state.pathQueue = [];
    }
  }
  if (!state.target && heldDir) stepToward(state, heldDir[0], heldDir[1]);
  if (!state.target) { state.frog.hop = 0; return; }

  const speed = 5.6; // cells per second
  const dx = state.target.x - state.frog.fx;
  const dy = state.target.y - state.frog.fy;
  const dist = Math.hypot(dx, dy);
  const move = speed * dt;
  state.frog.hop = Math.min(1, state.frog.hop + dt * speed);
  if (move >= dist) {
    state.frog.x = state.target.x;
    state.frog.y = state.target.y;
    state.frog.fx = state.target.x;
    state.frog.fy = state.target.y;
    state.target = null;
    arrive(state);
  } else {
    state.frog.fx += (dx / dist) * move;
    state.frog.fy += (dy / dist) * move;
  }
}
