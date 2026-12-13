// Drawing the world: stone maze under lantern light, the frog in his flat
// cap, the golden door, brass gates, pickups, and the filling map.

import { TILE, VIEW } from './config.js';
import { keyOf } from './maze.js';

const CELL = 60;

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function cameraFor(state) {
  const { maze, frog } = state;
  const viewW = VIEW.width / CELL, viewH = VIEW.height / CELL;
  const clamp = (v, max) => Math.max(0, Math.min(Math.max(0, max), v));
  return {
    x: clamp(frog.fx + 0.5 - viewW / 2, maze.cols - viewW),
    y: clamp(frog.fy + 0.5 - viewH / 2, maze.rows - viewH),
  };
}

export function screenToTile(state, px, py) {
  const cam = cameraFor(state);
  return { x: Math.floor(cam.x + px / CELL), y: Math.floor(cam.y + py / CELL) };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTile(ctx, state, x, y, sx, sy, now) {
  const { maze } = state;
  const tile = maze.grid[y][x];
  const explored = state.explored.has(keyOf(x, y));
  const dist = Math.hypot(x - state.frog.fx, y - state.frog.fy);
  const lit = Math.max(0, 1 - dist / (maze.cfg.lanternRadius + 1.2));
  const v = hash(x, y);

  if (tile === TILE.WALL) {
    const base = explored ? [38, 74, 62] : [16, 30, 26];
    const glow = lit * 46;
    ctx.fillStyle = `rgb(${base[0] + glow + v * 14},${base[1] + glow + v * 18},${base[2] + glow * 0.7 + v * 12})`;
    ctx.fillRect(sx, sy, CELL, CELL);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(sx, sy + CELL - 9, CELL, 9);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 3, sy + 3, CELL - 6, CELL - 6);
    if (v > 0.72 && explored) { // moss flecks
      ctx.fillStyle = 'rgba(126,196,110,0.5)';
      ctx.beginPath(); ctx.arc(sx + 12 + v * 34, sy + 14 + v * 26, 4.5, 0, 7); ctx.fill();
    }
    return;
  }

  const base = explored ? [232, 216, 178] : [52, 58, 50];
  const dim = explored ? 0.58 + lit * 0.42 : 1;
  ctx.fillStyle = `rgb(${base[0] * dim},${base[1] * dim},${base[2] * dim})`;
  ctx.fillRect(sx, sy, CELL, CELL);
  ctx.strokeStyle = 'rgba(120,96,58,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, CELL - 1, CELL - 1);
  if (v > 0.8 && explored) {
    ctx.fillStyle = 'rgba(150,124,80,0.35)';
    ctx.beginPath(); ctx.arc(sx + 16 + v * 28, sy + 18 + v * 24, 3, 0, 7); ctx.fill();
  }

  if (x === maze.start.x && y === maze.start.y) {
    ctx.strokeStyle = '#7a9a5b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx + 30, sy + 30, 19, 0, 7); ctx.stroke();
    ctx.fillStyle = '#5d7d43'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('START', sx + 30, sy + 55);
  }
  if (state.chalkMarks.has(keyOf(x, y))) {
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + 18, sy + 18); ctx.lineTo(sx + 42, sy + 42);
    ctx.moveTo(sx + 42, sy + 18); ctx.lineTo(sx + 18, sy + 42);
    ctx.stroke();
  }
  if (tile === TILE.GATE) drawGate(ctx, sx, sy);
  if (x === maze.door.x && y === maze.door.y) drawDoor(ctx, sx, sy, now);
}

function drawGate(ctx, sx, sy) {
  ctx.fillStyle = '#4a3418'; ctx.fillRect(sx + 4, sy + 2, CELL - 8, CELL - 4);
  ctx.fillStyle = '#c9973f';
  for (let i = 0; i < 4; i++) ctx.fillRect(sx + 10 + i * 12, sy + 5, 6, CELL - 10);
  ctx.fillRect(sx + 6, sy + 14, CELL - 12, 6);
  ctx.fillRect(sx + 6, sy + CELL - 20, CELL - 12, 6);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(sx + 30, sy + 30, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3418';
  ctx.beginPath(); ctx.arc(sx + 30, sy + 28, 3.4, 0, 7); ctx.fill();
  ctx.fillRect(sx + 28.4, sy + 28, 3.2, 8);
}

function drawDoor(ctx, sx, sy, now) {
  const pulse = 0.75 + Math.sin(now / 320) * 0.25;
  const glow = ctx.createRadialGradient(sx + 30, sy + 30, 4, sx + 30, sy + 30, 62);
  glow.addColorStop(0, `rgba(255,205,64,${0.65 * pulse})`);
  glow.addColorStop(1, 'rgba(255,205,64,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 34, sy - 34, CELL + 68, CELL + 68);
  ctx.fillStyle = '#8a5d14';
  roundRect(ctx, sx + 7, sy + 2, 46, 58, 12); ctx.fill();
  ctx.fillStyle = '#f2b63c';
  roundRect(ctx, sx + 12, sy + 7, 36, 53, 9); ctx.fill();
  ctx.strokeStyle = '#8a5d14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx + 30, sy + 22); ctx.lineTo(sx + 30, sy + 58); ctx.stroke();
  ctx.fillStyle = '#7a5205';
  roundRect(ctx, sx + 13, sy + 9, 34, 15, 4); ctx.fill();
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('★ EXIT', sx + 30, sy + 20);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sx + 24, sy + 40, 3.6, 0, 7); ctx.arc(sx + 36, sy + 40, 3.6, 0, 7); ctx.fill();
}

function drawKey(ctx, sx, sy, now) {
  const bob = Math.sin(now / 380 + sx) * 3;
  ctx.save(); ctx.translate(sx + 30, sy + 30 + bob); ctx.rotate(-0.6);
  ctx.strokeStyle = '#d99a1f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-9, 0, 9, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 0); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, 9); ctx.moveTo(20, 0); ctx.lineTo(20, 11); ctx.stroke();
  ctx.restore();
}

function drawFlask(ctx, sx, sy, now) {
  const bob = Math.sin(now / 420 + sy) * 3;
  ctx.save(); ctx.translate(sx + 30, sy + 32 + bob);
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(-4, -20, 8, 7);
  ctx.fillStyle = 'rgba(255,157,46,0.92)';
  roundRect(ctx, -12, -13, 24, 28, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,190,0.9)';
  ctx.beginPath(); ctx.ellipse(-4, -3, 4, 8, 0.3, 0, 7); ctx.fill();
  ctx.restore();
}

function drawFrog(ctx, state, sx, sy, now) {
  const hop = state.target ? Math.sin(state.frog.hop * Math.PI) * 9 : Math.sin(now / 600) * 1.6;
  const cx = sx + 30, cy = sy + 34 - hop;
  const face = state.frog.facing;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(sx + 30, sy + 54, 19, 6, 0, 0, 7); ctx.fill();
  // long coat
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 20); ctx.lineTo(cx - 10, cy - 4); ctx.lineTo(cx + 10, cy - 4); ctx.lineTo(cx + 15, cy + 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8b8f94'; ctx.fillRect(cx - 7, cy - 4, 14, 17);      // waistcoat
  ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 3.5, cy - 4, 7, 13);     // shirt
  // yellow head, green round eyes
  ctx.fillStyle = '#ffd83d';
  ctx.beginPath(); ctx.ellipse(cx, cy - 16, 18, 15, 0, 0, 7); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ffd83d';
    ctx.beginPath(); ctx.arc(cx + s * 10, cy - 28, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f9d4d';
    ctx.beginPath(); ctx.arc(cx + s * 10 + face * 1.6, cy - 28, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#10231a';
    ctx.beginPath(); ctx.arc(cx + s * 10 + face * 2.2, cy - 28, 2.3, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#8a6d1a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx + face * 2, cy - 12, 8.5, 0.25, Math.PI - 0.7); ctx.stroke();
  // brown flat cap, worn between the eyes
  ctx.fillStyle = '#5d3f24';
  ctx.beginPath(); ctx.ellipse(cx, cy - 33, 15, 6.5, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 15, cy - 34, 30, 4);
  ctx.fillRect(cx + (face > 0 ? 10 : -26), cy - 32, 16, 4);
  // lantern in hand
  const lx = cx + face * 22, ly = cy + 9 + Math.sin(now / 300) * 1.5;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
  glow.addColorStop(0, 'rgba(255,190,70,0.8)'); glow.addColorStop(1, 'rgba(255,190,70,0)');
  ctx.fillStyle = glow; ctx.fillRect(lx - 48, ly - 48, 96, 96);
  ctx.fillStyle = '#3a2a16'; ctx.fillRect(lx - 6, ly - 10, 12, 19);
  ctx.fillStyle = '#ffcf5e'; ctx.fillRect(lx - 4, ly - 7, 8, 13);
  ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(lx, ly - 13, 5, Math.PI, 0); ctx.stroke();
}

export function drawWorld(ctx, state, now) {
  const { maze } = state;
  const cam = cameraFor(state);
  ctx.fillStyle = '#0a120d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x0 = Math.max(0, Math.floor(cam.x)), x1 = Math.min(maze.cols - 1, Math.ceil(cam.x + VIEW.width / CELL));
  const y0 = Math.max(0, Math.floor(cam.y)), y1 = Math.min(maze.rows - 1, Math.ceil(cam.y + VIEW.height / CELL));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      drawTile(ctx, state, x, y, (x - cam.x) * CELL, (y - cam.y) * CELL, now);
    }
  }
  const toScreen = (x, y) => [(x - cam.x) * CELL, (y - cam.y) * CELL];

  if (state.threadPath && state.time <= state.threadUntil) {
    ctx.strokeStyle = 'rgba(255,90,90,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.setLineDash([2, 13]);
    ctx.beginPath();
    state.threadPath.forEach((p, i) => {
      const [sx, sy] = toScreen(p.x, p.y);
      if (i === 0) ctx.moveTo(sx + 30, sy + 30); else ctx.lineTo(sx + 30, sy + 30);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const item of maze.keys) {
    if (item.taken || !state.explored.has(keyOf(item.x, item.y))) continue;
    const [sx, sy] = toScreen(item.x, item.y); drawKey(ctx, sx, sy, now);
  }
  for (const item of maze.flasks) {
    if (item.taken || !state.explored.has(keyOf(item.x, item.y))) continue;
    const [sx, sy] = toScreen(item.x, item.y); drawFlask(ctx, sx, sy, now);
  }

  const [fx, fy] = toScreen(state.frog.fx, state.frog.fy);
  drawFrog(ctx, state, fx, fy, now);

  // Lantern darkness: explored memory stays dim, the unknown stays dark.
  const radius = maze.cfg.lanternRadius * CELL * (0.55 + state.oil / 220);
  const dark = ctx.createRadialGradient(fx + 30, fy + 30, radius * 0.35, fx + 30, fy + 30, radius * 1.55);
  dark.addColorStop(0, 'rgba(4,10,8,0)');
  dark.addColorStop(0.62, 'rgba(4,10,8,0.18)');
  dark.addColorStop(1, 'rgba(4,10,8,0.5)');
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Compass needle toward the golden door.
  const angle = Math.atan2(maze.door.y - state.frog.fy, maze.door.x - state.frog.fx);
  ctx.save();
  ctx.translate(fx + 30 + Math.cos(angle) * 44, fy + 26 + Math.sin(angle) * 44);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(20,32,24,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,64,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,205,64,0.95)';
  ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawMinimap(ctx, state) {
  const { maze } = state;
  const W = 336, H = 216;
  ctx.fillStyle = '#0a120d'; ctx.fillRect(0, 0, W, H);
  const s = Math.min(W / maze.cols, H / maze.rows);
  const ox = (W - maze.cols * s) / 2, oy = (H - maze.rows * s) / 2;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!state.explored.has(keyOf(x, y))) continue;
      const tile = maze.grid[y][x];
      ctx.fillStyle = tile === TILE.WALL ? '#26503f' : tile === TILE.GATE ? '#e08a1e' : '#e8d8b2';
      ctx.fillRect(ox + x * s, oy + y * s, Math.ceil(s), Math.ceil(s));
    }
  }
  const dot = (x, y, color, r = 4) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * s, oy + (y + 0.5) * s, r, 0, 7); ctx.fill();
  };
  for (const item of maze.flasks) if (!item.taken && state.explored.has(keyOf(item.x, item.y))) dot(item.x, item.y, '#ff9d2e', 3.4);
  for (const item of maze.keys) if (!item.taken && state.explored.has(keyOf(item.x, item.y))) dot(item.x, item.y, '#d99a1f', 3.8);
  if (state.explored.has(keyOf(maze.door.x, maze.door.y))) {
    dot(maze.door.x, maze.door.y, '#ffcd40', 7);
    ctx.fillStyle = '#7a5205'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('★', ox + (maze.door.x + 0.5) * s, oy + (maze.door.y + 0.5) * s + 4);
  }
  dot(state.frog.x, state.frog.y, '#ffd83d', 5.5);
  ctx.strokeStyle = '#21312a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(ox + (state.frog.x + 0.5) * s, oy + (state.frog.y + 0.5) * s, 5.5, 0, 7); ctx.stroke();
}
