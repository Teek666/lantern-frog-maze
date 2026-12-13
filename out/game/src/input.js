// Keyboard and mouse: WASD/arrows to hop, click a corridor to walk there,
// F for the thread, Space for chalk, R to restart, Enter to continue.

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function bindInput(handlers) {
  const held = [];
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      handlers.onDirection(KEY_DIRS[event.code]);
    } else if (event.code === 'Space') { event.preventDefault(); handlers.onChalk(); }
    else if (event.code === 'KeyF') handlers.onThread();
    else if (event.code === 'KeyR') handlers.onRestart();
    else if (event.code === 'Enter') handlers.onConfirm();
  });
  window.addEventListener('keyup', (event) => {
    const i = held.indexOf(event.code);
    if (i >= 0) held.splice(i, 1);
  });
  return {
    heldDirection() {
      const code = held[held.length - 1];
      return code ? KEY_DIRS[code] : null;
    },
  };
}

export function bindCanvasClick(canvas, onTile) {
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    onTile(px, py);
  });
}
