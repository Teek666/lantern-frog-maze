// Lantern Frog — main loop, HUD, banners, and wiring input to rules.

import { newGame, update, stepToward, walkTo, useThread, chalkMark } from './state.js';
import { drawWorld, drawMinimap, screenToTile } from './render.js';
import { bindInput, bindCanvasClick } from './input.js';
import { playCue, setSound, soundOn } from './audio.js';
import { shotState } from './shots.js';

const world = document.getElementById('world');
const minimap = document.getElementById('minimap');
const banner = document.getElementById('banner');
const el = (id) => document.getElementById(id);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? shotState(shot) : newGame(1, (Date.now() % 100000) + 1);

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m + ':' + String(s).padStart(2, '0');
}

function showBanner(html) {
  if (!html) { banner.hidden = true; banner.innerHTML = ''; return; }
  banner.hidden = false;
  banner.innerHTML = '<div class="card">' + html + '</div>';
}

function refreshBanner() {
  if (state.phase === 'title') {
    showBanner(
      '<h2>🐸 Lantern Frog</h2>' +
      '<p>The maze shifts every level. Carry your lantern to the <b>golden door</b> ' +
      'before the oil runs out — wrong turns burn it faster.</p>' +
      '<p>Keys open brass gates · chalk marks dead ends · thread shows the way</p>' +
      '<p class="big">Press Enter or click to start</p>');
  } else if (state.phase === 'won') {
    showBanner(
      '<h2>★ Level ' + state.level + ' cleared!</h2>' +
      '<p class="big">Score ' + state.score + '</p>' +
      '<p>Time ' + fmtTime(state.time) + ' · Steps ' + state.steps +
      ' · Oil left ' + Math.round(state.oil) + '%</p>' +
      '<p>Press Enter for level ' + (state.level + 1) + ' — bigger, darker, more gates.</p>');
  } else if (state.phase === 'dark') {
    showBanner(
      '<h2>The lantern went dark…</h2>' +
      '<p>Level ' + state.level + ' · ' + state.steps + ' steps · ' + fmtTime(state.time) + '</p>' +
      '<p>Grab oil flasks, chalk your dead ends, and spend the thread wisely.</p>' +
      '<p class="big">Press Enter to try again</p>');
  } else {
    showBanner(null);
  }
}

function refreshHud() {
  el('stat-level').textContent = state.level;
  el('stat-time').textContent = fmtTime(state.time);
  el('stat-steps').textContent = state.steps;
  el('stat-score').textContent = state.score;
  el('oil-pct').textContent = Math.round(state.oil) + '%';
  el('oil-fill').style.width = state.oil + '%';
  el('tool-keys').innerHTML = '🗝 Keys <strong>' + state.keysHeld + '</strong>';
  el('tool-chalk').innerHTML = '✎ Chalk <strong>' + state.chalk + '</strong>';
  el('tool-thread').innerHTML = '🧵 Thread <strong>' + state.thread + '</strong>';
  el('objective').textContent = state.message;
}

function confirm() {
  if (state.phase === 'title') state.phase = 'play';
  else if (state.phase === 'won') state = Object.assign(newGame(state.level + 1, state.seed + 1, state.score), { phase: 'play' });
  else if (state.phase === 'dark') state = Object.assign(newGame(state.level, state.seed + 17, 0), { phase: 'play' });
  refreshBanner();
}

const input = bindInput({
  onDirection: (dir) => { if (state.phase === 'play') stepToward(state, dir[0], dir[1]); },
  onChalk: () => chalkMark(state),
  onThread: () => useThread(state),
  onRestart: () => { state = Object.assign(newGame(state.level, state.seed + 31, 0), { phase: 'play' }); refreshBanner(); },
  onConfirm: confirm,
});

bindCanvasClick(world, (px, py) => {
  if (state.phase !== 'play') { confirm(); return; }
  const tile = screenToTile(state, px, py);
  walkTo(state, tile.x, tile.y);
});

el('btn-thread').addEventListener('click', () => useThread(state));
el('btn-chalk').addEventListener('click', () => chalkMark(state));
el('btn-restart').addEventListener('click', () => {
  state = Object.assign(newGame(state.level, state.seed + 31, 0), { phase: 'play' });
  refreshBanner();
});
el('btn-sound').addEventListener('click', (event) => {
  setSound(!soundOn());
  event.currentTarget.textContent = soundOn() ? '🔊 Sound on' : '🔇 Sound off';
});

refreshBanner();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(state, dt, input.heldDirection());
  for (const cue of state.events.splice(0)) {
    playCue(cue);
    if (cue === 'win' || cue === 'dark') refreshBanner();
  }
  drawWorld(world.getContext('2d'), state, now);
  drawMinimap(minimap.getContext('2d'), state);
  refreshHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
