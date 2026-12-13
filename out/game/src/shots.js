// Deterministic demo states for screenshots: ?shot=cover|tools|win|start
// Each one is the real game, posed mid-run so the maze, map, tools and
// timer all show at a glance.

import { newGame, revealAround } from './state.js';
import { findPath, keyOf } from './maze.js';

function walkRoute(state, upto) {
  const route = state.maze.route;
  const end = Math.max(0, Math.min(route.length - 1, upto));
  for (let i = 0; i <= end; i += 2) {
    state.frog.x = route[i].x; state.frog.y = route[i].y;
    state.frog.fx = route[i].x; state.frog.fy = route[i].y;
    revealAround(state);
  }
  const at = route[end];
  state.frog.x = at.x; state.frog.y = at.y;
  state.frog.fx = at.x; state.frog.fy = at.y;
  revealAround(state);
  return end;
}

export function shotState(name) {
  if (name === 'start') {
    const s = newGame(1, 7);
    s.phase = 'title';
    return s;
  }
  if (name === 'tools') {
    const s = newGame(3, 11);
    s.phase = 'play';
    const gateAt = s.maze.route.findIndex((p) => s.maze.gates.some((g) => g.x === p.x && g.y === p.y));
    walkRoute(s, Math.max(6, gateAt - 3));
    s.keysHeld = 1; s.chalk = 4; s.thread = 2;
    s.oil = 46; s.time = 151; s.steps = 132; s.score = 640;
    s.message = 'A brass gate ahead — and a key in your pocket.';
    s.chalkMarks.add(keyOf(s.maze.route[8].x, s.maze.route[8].y));
    return s;
  }
  if (name === 'win') {
    const s = newGame(2, 5);
    walkRoute(s, s.maze.route.length - 1);
    s.phase = 'won';
    s.oil = 57; s.time = 118; s.steps = 96; s.score = 1240;
    s.keysHeld = 1; s.chalk = 4; s.thread = 2;
    return s;
  }
  // cover: late in level 2, thread glowing, golden door in sight
  const s = newGame(2, 5);
  s.phase = 'play';
  const end = walkRoute(s, s.maze.route.length - 6);
  s.keysHeld = 1; s.chalk = 4; s.thread = 2;
  s.oil = 68; s.time = 94; s.steps = 87; s.score = 830;
  s.message = 'The thread glows toward the golden door.';
  s.threadPath = findPath(s.maze.grid, s.frog, s.maze.door, true);
  s.threadUntil = s.time + 999;
  const mark = s.maze.route[Math.max(0, end - 4)];
  s.chalkMarks.add(keyOf(mark.x, mark.y));
  return s;
}
